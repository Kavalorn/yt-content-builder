import { readdir, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { musicProject } from "../../../platform/config";
import { bfile, bwrite } from "../../../platform/bunfile";

/**
 * Каталог уже згенерованих підкладок.
 *
 * Централізованого каталогу в Ace-Step1.5 немає: в `outputs\` лежить 21 wav і сім
 * сайдкарів, причому один із них осиротів (трек перейменували в bt2.wav вручну).
 * Тому каталог будується щоразу з диска, а сайдкар — необов'язкове доповнення.
 *
 * Тривалість читається із заголовка WAV, а не через ffprobe: файлів десятки,
 * UI смикає список на кожне відкриття кроку, і піднімати процес на кожен файл
 * заради числа, яке лежить у перших ста байтах, немає сенсу.
 */

export type Track = {
  name: string;
  path: string;
  bytes: number;
  durationSec: number | null;
  sampleRate: number | null;
  channels: number | null;
  caption: string | null;
  bpm: number | null;
  keyscale: string | null;
  instrumental: boolean | null;
  /**
   * Зерно генерації.
   *
   * Те саме зерно з тим самим описом дає побітово той самий трек — але лише при
   * тій самій довжині: інша довжина міняє розмір латентного тензора, і виходить
   * інший дубль тієї ж ідеї (заміряно: кореляція 1.000 проти 0.52). Тож зерно
   * тут не про відтворення, а про схожість характеру.
   */
  seed: number | null;
  /**
   * Трек, із якого зроблено цей, — абсолютний шлях; `null` у самостійних.
   *
   * Без цього довша версія губиться: каталог відсортований за довжиною, тож
   * двадцятихвилинна опиняється вгорі, а хвилинний оригінал у хвості, і що з
   * чого зроблено — знає хіба той, хто натискав кнопку.
   */
  extendedFrom: string | null;
  /** Чи вистачає довжини під озвучку — заповнюється під конкретну задачу. */
  fits?: boolean;
};

type WavInfo = { durationSec: number; sampleRate: number; channels: number };

/**
 * Розбір заголовка RIFF. Читається лише перший кілобайт: шукаємо `fmt ` заради
 * частоти й каналів і `data` заради розміру. Порядок чанків у файлі не гарантований,
 * тому йдемо саме списком, а не фіксованими зсувами.
 */
async function readWavHeader(file: string): Promise<WavInfo | null> {
  const handle = bfile(file);
  const head = new DataView(await handle.slice(0, 4096).arrayBuffer());
  if (head.byteLength < 44) return null;

  const tag = (offset: number) =>
    String.fromCharCode(
      head.getUint8(offset),
      head.getUint8(offset + 1),
      head.getUint8(offset + 2),
      head.getUint8(offset + 3),
    );

  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;

  let cursor = 12;
  let sampleRate = 0;
  let channels = 0;
  let byteRate = 0;

  while (cursor + 8 <= head.byteLength) {
    const id = tag(cursor);
    const size = head.getUint32(cursor + 4, true);

    if (id === "fmt " && cursor + 8 + 16 <= head.byteLength) {
      channels = head.getUint16(cursor + 10, true);
      sampleRate = head.getUint32(cursor + 12, true);
      byteRate = head.getUint32(cursor + 16, true);
    }

    if (id === "data") {
      // `data` завжди останній, тож його розмір беремо з файлу: у треках, обірваних
      // на записі, поле розміру в заголовку лишається нульовим.
      const declared = size;
      const actual = handle.size - (cursor + 8);
      const bytes = declared > 0 && declared <= actual ? declared : actual;
      if (!byteRate) return null;
      return { durationSec: bytes / byteRate, sampleRate, channels };
    }

    cursor += 8 + size + (size % 2);
  }

  return null;
}

async function readSidecar(wavPath: string) {
  const sidecar = wavPath.replace(/\.wav$/i, ".meta.json");
  const file = bfile(sidecar);
  if (!(await file.exists())) return null;
  try {
    return (await file.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Один трек, як його бачить сторінка: заголовок WAV плюс сайдкар, якщо той є. */
async function describe(full: string): Promise<Track> {
  const [header, meta] = await Promise.all([
    readWavHeader(full).catch(() => null),
    readSidecar(full),
  ]);

  const caption = (meta?.caption ?? meta?.cot_caption) as string | undefined;

  return {
    name: path.basename(full).replace(/\.wav$/i, ""),
    path: full,
    bytes: bfile(full).size,
    durationSec: header ? Math.round(header.durationSec * 100) / 100 : null,
    sampleRate: header?.sampleRate ?? null,
    channels: header?.channels ?? null,
    caption: caption ?? null,
    bpm: (meta?.bpm as number) ?? (meta?.cot_bpm as number) ?? null,
    // Тональність зазвичай порожня в тому, що просили, і заповнена в тому, що
    // LM вивів сам, — беремо перше непорожнє, як це робить і сам music_run.
    keyscale: ((meta?.keyscale || meta?.cot_keyscale) as string) || null,
    instrumental: (meta?.instrumental as boolean) ?? null,
    seed: typeof meta?.seed === "number" ? meta.seed : null,
    extendedFrom: (meta?.extended_from as string) ?? null,
  };
}

export async function listTracks(): Promise<Track[]> {
  let entries: string[];
  try {
    entries = await readdir(musicProject.outputs);
  } catch {
    return [];
  }

  const wavs = entries.filter((n) => n.toLowerCase().endsWith(".wav"));

  const tracks = await Promise.all(
    wavs.map((name) => describe(path.join(musicProject.outputs, name))),
  );

  return tracks.sort((a, b) => (b.durationSec ?? 0) - (a.durationSec ?? 0));
}

/**
 * Один трек за шляхом. `null` — файлу вже немає.
 *
 * Потрібен довшій версії: вона починає з того, що читає рецепт зразка, а тягти
 * заради цього весь каталог із двадцяти заголовків — надмірно.
 */
export async function trackAt(file: string): Promise<Track | null> {
  const full = path.resolve(file);
  if (!(await bfile(full).exists())) return null;
  return describe(full);
}

/**
 * Позначає, які треки перекривають озвучку. Порогом іде сама тривалість, а не
 * «приблизно»: `BackgroundMusic` уміє loop, але шов чутно, тож коротший трек —
 * це усвідомлений компроміс, а не рівноцінний варіант.
 */
export function markFitting(tracks: Track[], neededSec: number): Track[] {
  return tracks.map((t) => ({
    ...t,
    fits: t.durationSec !== null && t.durationSec >= neededSec,
  }));
}

export function pickRandomFitting(tracks: Track[], neededSec: number): Track | null {
  const fitting = tracks.filter((t) => (t.durationSec ?? 0) >= neededSec);
  if (fitting.length === 0) return null;
  return fitting[Math.floor(Math.random() * fitting.length)]!;
}

/**
 * Вибір із наперед відібраних треків.
 *
 * Пул задають у формі створення, коли довжина озвучки ще невідома, тож
 * придатність тут перевіряється вдруге — уже під фактичний голос. Якщо жоден
 * із відібраних не перекриває начитку, повертається `null`: краще спитати
 * людину, ніж мовчки покласти під сорок хвилин трек на три.
 */
export function pickFromPool(
  tracks: Track[],
  pool: string[],
  neededSec: number,
): Track | null {
  if (pool.length === 0) return null;
  const wanted = new Set(pool.map((p) => p.toLowerCase()));
  const mine = tracks.filter((t) => wanted.has(t.path.toLowerCase()));
  return pickRandomFitting(mine, neededSec);
}

// ── правки каталогу ─────────────────────────────────────────────────────────

/**
 * Ім'я треку — це ім'я файлу, тож перевірка тут не формальність.
 *
 * Пропускаємо букви, цифри й трійку розділювачів: усе інше або зламає шлях
 * (слеші, двокрапка), або зробить файл невидимим для `listTracks` (крапка на
 * початку, чуже розширення).
 */
export function validTrackName(name: string): string | null {
  const trimmed = name.trim().replace(/\.wav$/i, "");
  if (!trimmed) return null;
  if (trimmed.length > 80) return null;
  if (!/^[\p{L}\p{N} _.-]+$/u.test(trimmed)) return null;
  if (trimmed.startsWith(".") || trimmed.includes("..")) return null;
  return trimmed;
}

/**
 * Вільне ім'я на основі бажаного.
 *
 * Продовження називає себе саме — поля для імені у формі немає, — тож упертись
 * тут у зайняте ім'я означало б глухий кут: виправити його нікому. Дописуємо
 * номер, як це робить провідник із копіями.
 */
export async function freeTrackName(wanted: string): Promise<string> {
  const base = validTrackName(wanted);
  if (!base) throw new Error("ім'я має бути з букв, цифр, пробілів, крапок або дефісів");

  for (let n = 1; n < 100; n++) {
    const name = n === 1 ? base : `${base}-${n}`;
    const file = path.join(musicProject.outputs, `${name}.wav`);
    if (!(await bfile(file).exists())) return name;
  }

  throw new Error(`сотня треків з іменем ${base} — час прибрати зайві`);
}

/** Чи лежить файл у каталозі підкладок — правки поза ним заборонені. */
export function insideOutputs(file: string): boolean {
  const dir = path.resolve(musicProject.outputs).toLowerCase();
  const resolved = path.resolve(file).toLowerCase();
  return path.dirname(resolved) === dir && resolved.endsWith(".wav");
}

const sidecarOf = (wav: string) => wav.replace(/\.wav$/i, ".meta.json");

/**
 * Записує в сайдкар, з рецепту якого треку зроблено цей.
 *
 * сервіс `apps/music` про зразок не знає нічого: до нього доходять уже готові опис,
 * темп і зерно. Спорідненість знає лише той, хто натиснув «подовжити», — і якщо
 * не записати її тут, у каталозі лишаться два схожі треки без жодного зв'язку
 * між ними. Ключ у сайдкарі лишився з часів, коли це справді була добудова.
 */
export async function noteParent(wav: string, source: string): Promise<void> {
  const file = sidecarOf(wav);
  const meta = (await readSidecar(wav)) ?? {};
  await bwrite(file, JSON.stringify({ ...meta, extended_from: path.resolve(source) }, null, 1));
}

/**
 * Переписує посилання на затравку після перейменування.
 *
 * Імена тут правлять часто — половина каталогу лежить під `f76ebf84-f931…`, —
 * і без цього перше ж перейменування оригіналу розсипало б сім'ю: продовження
 * посилалося б на файл, якого вже немає.
 */
async function retargetChildren(from: string, to: string): Promise<void> {
  let entries: string[];
  try {
    entries = await readdir(musicProject.outputs);
  } catch {
    return;
  }

  const was = path.resolve(from).toLowerCase();

  for (const name of entries.filter((n) => n.toLowerCase().endsWith(".wav"))) {
    const wav = path.join(musicProject.outputs, name);
    const meta = await readSidecar(wav);
    const parent = meta?.extended_from;
    if (typeof parent !== "string" || path.resolve(parent).toLowerCase() !== was) continue;
    await noteParent(wav, to).catch(() => {});
  }
}

export async function renameTrack(from: string, name: string): Promise<string> {
  if (!insideOutputs(from)) throw new Error("цей файл не з каталогу підкладок");
  const clean = validTrackName(name);
  if (!clean) throw new Error("ім'я має бути з букв, цифр, пробілів, крапок або дефісів");

  const to = path.join(musicProject.outputs, `${clean}.wav`);
  if (to.toLowerCase() === from.toLowerCase()) return from;
  if (await bfile(to).exists()) throw new Error(`трек із таким іменем уже є: ${clean}`);
  if (!(await bfile(from).exists())) throw new Error("файлу вже немає на диску");

  await rename(from, to);
  // Сайдкар необов'язковий: половина каталогу лежить без нього ще з ручних прогонів.
  if (await bfile(sidecarOf(from)).exists()) {
    await rename(sidecarOf(from), sidecarOf(to)).catch(() => {});
  }
  await retargetChildren(from, to);

  return to;
}

export async function deleteTrack(file: string) {
  if (!insideOutputs(file)) throw new Error("цей файл не з каталогу підкладок");
  if (!(await bfile(file).exists())) throw new Error("файлу вже немає на диску");
  await unlink(file);
  await unlink(sidecarOf(file)).catch(() => {});
}
