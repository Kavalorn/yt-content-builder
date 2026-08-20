import { readdir } from "node:fs/promises";
import path from "node:path";
import { musicProject } from "../config";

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
  const handle = Bun.file(file);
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
  const file = Bun.file(sidecar);
  if (!(await file.exists())) return null;
  try {
    return (await file.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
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
    wavs.map(async (name): Promise<Track> => {
      const full = path.join(musicProject.outputs, name);
      const [header, meta] = await Promise.all([
        readWavHeader(full).catch(() => null),
        readSidecar(full),
      ]);

      const caption = (meta?.caption ?? meta?.cot_caption) as string | undefined;

      return {
        name: name.replace(/\.wav$/i, ""),
        path: full,
        bytes: Bun.file(full).size,
        durationSec: header ? Math.round(header.durationSec * 100) / 100 : null,
        sampleRate: header?.sampleRate ?? null,
        channels: header?.channels ?? null,
        caption: caption ?? null,
        bpm: (meta?.bpm as number) ?? null,
        keyscale: (meta?.keyscale as string) ?? null,
        instrumental: (meta?.instrumental as boolean) ?? null,
      };
    }),
  );

  return tracks.sort((a, b) => (b.durationSec ?? 0) - (a.durationSec ?? 0));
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
