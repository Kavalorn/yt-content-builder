import { config } from "../../../platform/config";

export type Chapter = { at: number; title: string };

/** Розділи ближче десяти секунд один до одного YouTube просто не показує. */
const HARD_GAP = 10;

/** Менше трьох розділів — і YouTube не показує жодного. Краще тоді без блоку. */
const MIN_CHAPTERS = 3;

/** Стеля: далі це вже не перемотка, а зміст книжки. */
const MAX_CHAPTERS = 20;

/** Скільки розділів узагалі розглядати. Захист від відповіді на сто рядків. */
const SANE_CHAPTERS = 60;

const CONTACT_HEADING = "Business Inquiries:";

const SOURCES_HEADING = "🔗Sources";

const TIMESTAMPS_HEADING = "⏱️ Timestamps";

/** Блок пошти, який уже стоїть в описі: заголовок і рядок із конвертом під ним. */
const CONTACT_RE = /Business Inquiries:[ \t]*\r?\n📧[ \t]*(\S+)/u;

function findContact(text: string): { whole: string; at: number; email: string } | null {
  const m = CONTACT_RE.exec(text);
  return m ? { whole: m[0], at: m.index, email: m[1]! } : null;
}

/** Назва розділу після моделі. */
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

/** Прорідити розділи до стелі. */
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

export type Source = { n: number; title: string; url: string };

export class Description {
  /** Збірка опису під плеєром. */

  /** `0:00`, `12:34`, `1:02:03` — рівно той формат, який YouTube читає як розділ. */
  static timecode(sec: number): string {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rest = s % 60;
    const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
    return `${h > 0 ? `${h}:` : ""}${mm}:${String(rest).padStart(2, "0")}`;
  }

  /** На які шматки різати начитку, коли блоків сценарію немає. */
  static sectionSec(): number {
    const raw = config.youtube.sectionSec;
    return typeof raw === "number" && raw >= 30 ? raw : 150;
  }

  /** Блок пошти цілком — рівно в тому вигляді, в якому він лежить в описі. */
  static contactBlock(email: string | null): string | null {
    return email ? `${CONTACT_HEADING}\n📧 ${email}` : null;
  }

  /** Розділи, які YouTube справді покаже. */
  static cleanChapters(raw: Chapter[], durationSec?: number | null): Chapter[] {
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

  /** Розділи → рядки блоку таймкодів. */
  static chapterLines(chapters: Chapter[]): string[] {
    return chapters.map((c) => `${Description.timecode(c.at)} ${c.title}`);
  }

  /** Тег → хештег. */
  static toHashtag(tag: string): string {
    const words = tag
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
      .map((w) => (/^\p{Lu}+$/u.test(w) ? w : w[0]!.toUpperCase() + w.slice(1)));
    return words.length ? `#${words.join("")}` : "";
  }

  /** Рядок хештегів. */
  static hashtagLine(tags: string[], limit = 8): string {
    const seen = new Set<string>();
    const out: string[] = [];

    for (const tag of tags) {
      const hash = Description.toHashtag(tag);
      if (!hash || hash.length < 3) continue;
      const key = hash.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(hash);
      if (out.length >= limit) break;
    }

    return out.join(" ");
  }

  /** Джерела під таймкодами. */
  static sourceLines(sources: Source[]): string[] {
    return sources.map((s, i) => {
      const title = s.title.trim();
      return `${i + 1}. ${title ? `${title} ${s.url}` : s.url}`;
    });
  }

  /** Чи вже є в тексті ця пошта — блоком чи словами автора. */
  static hasContact(text: string, email: string | null): boolean {
    return email ? text.toLowerCase().includes(email.toLowerCase()) : true;
  }

  /** Дописати пошту в опис, у якому її немає. */
  static withContact(text: string, email: string | null): string {
    const block = Description.contactBlock(email);
    if (!block || !email) return text;

    const found = findContact(text);
    if (found) {
      if (found.email.toLowerCase() === email.toLowerCase()) return text;
      return text.slice(0, found.at) + block + text.slice(found.at + found.whole.length);
    }
    if (Description.hasContact(text, email)) return text;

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
   * Верхній рядок — обіцянка під плеєром. Якщо опис починається з блоку, який
   * складаємо ми (пошта, таймкоди, джерела, хештеги), обіцянки в ньому немає.
   */
  static hookOf(text: string): string {
    const first = text.trimStart().split("\n", 1)[0]!.trim();
    const own = [CONTACT_HEADING, TIMESTAMPS_HEADING, SOURCES_HEADING].some((h) => first.startsWith(h));
    return own || /^#\S/u.test(first) ? "" : first;
  }

  /** Прибрати блок пошти. */
  static withoutContact(text: string): string {
    const found = findContact(text);
    if (!found) return text;

    const before = text.slice(0, found.at).trimEnd();
    const after = text.slice(found.at + found.whole.length).trimStart();
    return before && after ? `${before}\n\n${after}` : before || after;
  }

  /** Пошта в описі — під інший канал. */
  static swapContact(text: string, email: string | null): string {
    return email ? Description.withContact(text, email) : Description.withoutContact(text);
  }

  /**
   * Опис із шматків.
   *
   * Порожні блоки не лишають по собі дірок: немає розділів — немає й заголовка
   * «Timestamps», бо заголовок без рядків під ним виглядає як зламана генерація.
   */
  static compose(parts: {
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

    const contact = Description.contactBlock(parts.contact ?? null);
    if (contact) blocks.push(contact);

    const chapters = Description.cleanChapters(parts.chapters ?? [], parts.durationSec);
    if (chapters.length) {
      blocks.push([TIMESTAMPS_HEADING, ...Description.chapterLines(chapters)].join("\n"));
    }

    // Джерела йдуть ПІСЛЯ таймкодів: розділи — це навігація по відео, і рвати їх
    // списком посилань не можна, бо YouTube читає блок розділів суцільним.
    const sources = parts.sources ?? [];
    if (sources.length) {
      blocks.push([SOURCES_HEADING, ...Description.sourceLines(sources)].join("\n"));
    }

    const hashtags = Description.hashtagLine(parts.hashtags ?? []);
    if (hashtags) blocks.push(hashtags);

    return blocks.join("\n\n");
  }
}
