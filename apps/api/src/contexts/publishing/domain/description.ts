import { config } from "../../../platform/config";

/**
 * Збірка опису під плеєром.
 *
 * Опис у картці — не суцільний текст, а п'ять блоків із жорстким порядком:
 * обіцянка, ділова пошта, розділи з таймкодами, джерела, хештеги. Порядок не
 * косметичний. Перші рядки видно під плеєром і в пошуку, тому обіцянка стоїть
 * перша; пошту шукають очима, тому вона одразу за нею й завжди на тому самому
 * місці; розділи мають бути суцільним блоком, бо YouTube читає їх рядок за
 * рядком і спиняється на першому, який не почався з таймкоду, — а значить,
 * джерела можуть стояти тільки після них.
 *
 * Модель сюди не пише текст цілком — вона дає шматки (обіцянку, назви розділів,
 * теги), а склеює їх цей модуль. Причина в таймкодах: числа беруться з реальної
 * озвучки, і жоден з них не має шансу виявитись вигаданим, бо модель їх взагалі
 * не бачить у відповіді — вона називає секцію, а час підставляємо ми.
 */

/** `0:00`, `12:34`, `1:02:03` — рівно той формат, який YouTube читає як розділ. */
export function timecode(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(rest).padStart(2, "0")}`;
}

export type Chapter = { at: number; title: string };

/** Розділи ближче десяти секунд один до одного YouTube просто не показує. */
const HARD_GAP = 10;

/** Менше трьох розділів — і YouTube не показує жодного. Краще тоді без блоку. */
const MIN_CHAPTERS = 3;

/**
 * Стеля: далі це вже не перемотка, а зміст книжки.
 *
 * Висока навмисно. Розділи тепер приходять із блоків сценарію, і їх стільки,
 * скільки автор написав, — різати це число означало б знати про будову відео
 * більше за того, хто його писав. Стеля тут — від зірваної відповіді моделі, а
 * не від смаку.
 */
const MAX_CHAPTERS = 20;

/** Скільки розділів узагалі розглядати. Захист від відповіді на сто рядків. */
const SANE_CHAPTERS = 60;

/**
 * На які шматки різати начитку, коли блоків сценарію немає.
 *
 * Запасний шлях і тільки він: зазвичай секції беруться з `timeline.csv`, тобто
 * з блоків, на які автор сам поділив сценарій. Це число працює, лише коли того
 * файлу нема, — тоді начитка ріжеться по часу, і 150 секунд приблизно
 * відповідають довжині типового блока.
 */
export function sectionSec(): number {
  const raw = config.youtube.sectionSec;
  return typeof raw === "number" && raw >= 30 ? raw : 150;
}

const CONTACT_HEADING = "Business Inquiries:";
const SOURCES_HEADING = "🔗Sources";
const TIMESTAMPS_HEADING = "⏱️ Timestamps";

/**
 * Блок пошти цілком — рівно в тому вигляді, в якому він лежить в описі.
 *
 * Пошта своя в кожного каналу: відео одного каналу з поштою іншого — це листи
 * не тій людині. Звідки її брати, вирішує контекст публікації; тут лише те,
 * як вона виглядає в тексті.
 */
export function contactBlock(email: string | null): string | null {
  return email ? `${CONTACT_HEADING}\n📧 ${email}` : null;
}

/**
 * Блок пошти, який уже стоїть в описі: заголовок і рядок із конвертом під ним.
 *
 * Шукається саме ця пара рядків, а не будь-яка згадка адреси. Пошта в тексті
 * («пишіть на …») — слова автора, а блок — наша розмітка, і правити ми маємо
 * право лише її.
 */
const CONTACT_RE = /Business Inquiries:[ \t]*\r?\n📧[ \t]*(\S+)/u;

function findContact(text: string): { whole: string; at: number; email: string } | null {
  const m = CONTACT_RE.exec(text);
  return m ? { whole: m[0], at: m.index, email: m[1]! } : null;
}

/**
 * Назва розділу після моделі.
 *
 * Модель час від часу повертає назву разом із таймкодом («0:57 Як працює
 * MoE»), бо саме так вона виглядає в готовому описі. Такий таймкод треба
 * зрізати, інакше в рядку їх стане два, і другий YouTube прочитає як частину
 * назви.
 */
function cleanTitle(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\d{1,2}:\d{2}(?::\d{2})?\s*[—–\-–]?\s*/, "")
    // Кутові дужки YouTube не приймає ні в назві, ні в описі.
    .replace(/[<>]/g, "")
    .replace(/^[\s—–\-•*]+/, "")
    .replace(/[\s,;:]+$/, "")
    .slice(0, 90)
    .trim();
}

/**
 * Розділи, які YouTube справді покаже.
 *
 * Перший розділ примусово ставиться в нуль: не з педантизму, а тому що YouTube
 * мовчки викидає ВЕСЬ блок, якщо перший таймкод не нульовий, — і людина
 * дізнається про це вже на каналі. Далі йде проріджування по десять секунд і
 * відсікання хвоста за межами відео: обидва випадки — це той самий мовчазний
 * викид, тільки по одному розділу.
 */
export function cleanChapters(raw: Chapter[], durationSec?: number | null): Chapter[] {
  const sorted = raw
    .map((c) => ({ at: Math.max(0, Math.floor(c.at)), title: cleanTitle(c.title) }))
    .filter((c) => c.title.length > 0)
    .sort((a, b) => a.at - b.at);

  const out: Chapter[] = [];
  for (const chapter of sorted) {
    const at = out.length === 0 ? 0 : chapter.at;
    // Хвіст за межами озвучки веде в кінцівку, якої в кадрі вже немає.
    if (durationSec && at > durationSec - HARD_GAP) continue;
    if (out.length && at - out[out.length - 1]!.at < HARD_GAP) continue;
    out.push({ at, title: chapter.title });
    // Різати тут по стелі не можна: обрізався б ХВІСТ, тобто кінцівка. Зайве
    // прибере `thin`, і прибере зсередини.
    if (out.length >= SANE_CHAPTERS) break;
  }

  const thinned = thin(out, MAX_CHAPTERS);
  return thinned.length >= MIN_CHAPTERS ? thinned : [];
}

/**
 * Прорідити розділи до стелі.
 *
 * Викидається щоразу найтісніший стик — розділ, у якого сусіди найближче, бо
 * саме він ділить надвоє те, що читається як одна секція. Перший і останній
 * недоторканні: перший мусить бути нульовим, інакше YouTube не покаже блок
 * узагалі, а останній — це кінцівка, і різати відео з кінця означає обірвати
 * перемотку там, де вона найпотрібніша.
 */
function thin(chapters: Chapter[], max: number): Chapter[] {
  const out = [...chapters];

  while (out.length > max && out.length > MIN_CHAPTERS) {
    let victim = -1;
    let tightest = Infinity;

    // Кінцівку бережемо, лише поки розділів більше за трійку: інакше «не чіпати
    // перший і останній» не лишило б жодного кандидата.
    const last = out.length > MIN_CHAPTERS ? out.length - 1 : out.length;

    for (let i = 1; i < last; i++) {
      const before = out[i - 1]!.at;
      const after = out[i + 1]?.at ?? out[i]!.at;
      const span = after - before;
      if (span < tightest) {
        tightest = span;
        victim = i;
      }
    }

    if (victim < 0) break;
    out.splice(victim, 1);
  }

  return out;
}

/** Розділи → рядки блоку таймкодів. */
export function chapterLines(chapters: Chapter[]): string[] {
  return chapters.map((c) => `${timecode(c.at)} ${c.title}`);
}

/**
 * Тег → хештег.
 *
 * Хештег не терпить пробілів, тому «local llm» стає `#LocalLLM`, а не
 * `#local llm`, яке YouTube обірве на першому ж пробілі. Літери лишаємо будь-які
 * — кирилиця в хештегах працює так само, як латиниця.
 */
export function toHashtag(tag: string): string {
  const words = tag
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => (/^\p{Lu}+$/u.test(w) ? w : w[0]!.toUpperCase() + w.slice(1)));
  return words.length ? `#${words.join("")}` : "";
}

/**
 * Рядок хештегів.
 *
 * Обмеження зверху не наша примха: від п'ятнадцяти хештегів YouTube ігнорує
 * геть усі. Вісім — із запасом, і рівно стільки їх видно очима як список, а не
 * як звалище.
 */
export function hashtagLine(tags: string[], limit = 8): string {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const tag of tags) {
    const hash = toHashtag(tag);
    if (!hash || hash.length < 3) continue;
    const key = hash.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(hash);
    if (out.length >= limit) break;
  }

  return out.join(" ");
}

export type Source = { n: number; title: string; url: string };

/**
 * Джерела під таймкодами.
 *
 * Нумерація тут своя, наскрізна, а не та, що прийшла зі сценарію: у тексті
 * номер означає «де вперше згадано», а в описі — просто рядок списку, і дірка
 * в ньому виглядала б як загублене джерело.
 *
 * Назва може й не приїхати — тоді лишається сама адреса. Рядок «1. » перед
 * голим посиланням чесніший за вигадану назву.
 */
export function sourceLines(sources: Source[]): string[] {
  return sources.map((s, i) => {
    const title = s.title.trim();
    return `${i + 1}. ${title ? `${title} ${s.url}` : s.url}`;
  });
}

/** Чи вже є в тексті ця пошта — блоком чи словами автора. */
export function hasContact(text: string, email: string | null): boolean {
  return email ? text.toLowerCase().includes(email.toLowerCase()) : true;
}

/**
 * Дописати пошту в опис, у якому її немає.
 *
 * Потрібно тому, що опис можна не лише згенерувати, а й написати руками або
 * принести з чернетки, — а пошта має бути в кожному відео каналу, і згадувати
 * про неї щоразу означає рано чи пізно не згадати. Місце вибирається під
 * структуру: якщо нижче вже є блок таймкодів, пошта стає ПЕРЕД ним, щоб не
 * розірвати розділи; інакше — одразу за першим абзацом.
 *
 * Блок з ІНШОЮ поштою поруч не лишається — пошта в ньому підміняється. Так
 * буває, коли каналу змінили пошту, поки відео чекало своєї черги, або коли
 * відео перевели на інший канал: два блоки «Business Inquiries» в одному описі
 * гірші за жоден.
 */
export function withContact(text: string, email: string | null): string {
  const block = contactBlock(email);
  if (!block || !email) return text;

  const found = findContact(text);
  if (found) {
    if (found.email.toLowerCase() === email.toLowerCase()) return text;
    return text.slice(0, found.at) + block + text.slice(found.at + found.whole.length);
  }
  if (hasContact(text, email)) return text;

  const body = text.trim();
  if (!body) return block;

  const marks = body.indexOf(TIMESTAMPS_HEADING);
  if (marks > 0) {
    const head = body.slice(0, marks).trimEnd();
    return `${head}\n\n${block}\n\n${body.slice(marks)}`;
  }

  const para = body.indexOf("\n\n");
  if (para < 0) return `${body}\n\n${block}`;
  return `${body.slice(0, para)}\n\n${block}\n${body.slice(para)}`;
}

/**
 * Прибрати блок пошти.
 *
 * Для одного випадку: відео переходить на канал, у якого пошти в описі немає,
 * і пошта попереднього каналу не має поїхати разом із ним. Решта тексту
 * лишається як була — зшивається лише місце, де стояв блок.
 */
export function withoutContact(text: string): string {
  const found = findContact(text);
  if (!found) return text;

  const before = text.slice(0, found.at).trimEnd();
  const after = text.slice(found.at + found.whole.length).trimStart();
  return before && after ? `${before}\n\n${after}` : before || after;
}

/**
 * Пошта в описі — під інший канал.
 *
 * Відео, яке ще не поїхало, можна перевести на інший канал, і опис має
 * переїхати разом із ним: блок підміняється поштою нового каналу, а коли в
 * нього пошти немає — прибирається, щоб у відео не лишилась пошта попереднього.
 */
export const swapContact = (text: string, email: string | null): string =>
  email ? withContact(text, email) : withoutContact(text);

/**
 * Опис із шматків.
 *
 * Порожні блоки не лишають по собі дірок: немає розділів — немає й заголовка
 * «Timestamps», бо заголовок без рядків під ним виглядає як зламана генерація.
 */
export function composeDescription(parts: {
  hook: string;
  chapters?: Chapter[];
  /** Джерела зі сценарію — рівно ті, що бот дописав у його кінець. */
  sources?: Source[];
  hashtags?: string[];
  durationSec?: number | null;
  /** Пошта каналу, для якого опис. Порожньо — блоку не буде. */
  contact?: string | null;
}): string {
  const blocks: string[] = [];

  const hook = parts.hook.trim();
  if (hook) blocks.push(hook);

  const contact = contactBlock(parts.contact ?? null);
  if (contact) blocks.push(contact);

  const chapters = cleanChapters(parts.chapters ?? [], parts.durationSec);
  if (chapters.length) {
    blocks.push([TIMESTAMPS_HEADING, ...chapterLines(chapters)].join("\n"));
  }

  // Джерела йдуть ПІСЛЯ таймкодів: розділи — це навігація по відео, і рвати їх
  // списком посилань не можна, бо YouTube читає блок розділів суцільним.
  const sources = parts.sources ?? [];
  if (sources.length) {
    blocks.push([SOURCES_HEADING, ...sourceLines(sources)].join("\n"));
  }

  const hashtags = hashtagLine(parts.hashtags ?? []);
  if (hashtags) blocks.push(hashtags);

  return blocks.join("\n\n");
}
