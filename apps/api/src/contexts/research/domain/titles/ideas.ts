/** Назви для відео, якого ще немає, — з форми нового відео, кнопкою біля назви. */

import { NewsSummaryRules } from "../news/summary";

/** Скільки назв просимо. */
const IDEAS = 10;

/** Довше YouTube не приймає. */
const TITLE_MAX = 100;

/** Скільки рядків референсів брати в роботу — решта задовга для однієї кнопки. */
const REFS_READ = 8;

/** Увесь текст референсів у промпті — разом. */
const REFS_CHARS = 18_000;

/** Одного референсу — щоб один довгий не з'їв місце решти. */
const REF_CHARS = 6_000;

/** Текст озвучки, коли його принесли готовим. */
const SCRIPT_CHARS = 14_000;

/**
 * Звіт дослідження в промпті. Найцінніше в звіті — на початку: підсумок і
 * головні знахідки; хвіст — подробиці й список джерел, назві вони не потрібні.
 */
const RESEARCH_CHARS = 30_000;

/** Заголовок списку джерел наприкінці звіту — далі для назви нічого немає. */
const WORKS_CITED =
  /^#{0,6}\s*(?:works cited|references|sources|bibliography|цитовані джерела|використані джерела|джерела|література)\s*:?\s*$/im;

export type TitleBasis = "research" | "refs" | "script" | "title";

/** Звіт дослідження, з якого робиться відео: ім'я файлу й текст. */
export type ResearchText = { name: string; text: string };

/** Рядок поля «Референси»: посилання з приміткою або сама примітка. */
export type RefLine = {
  /** `null` — рядок без адреси: людина словами написала, звідки брати. */
  url: string | null;
  note: string;
};

/** Маркер списку на початку рядка: посилання вставляють саме так. */
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;

/** Тире між адресою й приміткою. */
const DASH = /^[-–—:]+\s*/;

const isWeb = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

/** Референс, прочитаний сервером. */
export type ReadRef = RefLine & {
  /** Заголовок сторінки чи назва відео. */
  headline: string | null;
  /** Текст сторінки чи опис відео. */
  text: string | null;
  /** Для відео YouTube: чиє воно і як зайшло. */
  video: { channel: string | null; outlier: number | null } | null;
  /** Чому не прочитано. `null` — прочитано або читати не було чого. */
  failed: string | null;
};

/** Відео ніші, що набрало в рази більше за звичне для свого каналу. */
export type NicheHit = { title: string; channel: string; outlier: number };

export type TitleBrief = {
  basis: TitleBasis;
  title: string;
  description: string;
  refs: ReadRef[];
  script: string;
  research?: ResearchText | null;
  channel: { title: string; niche: string; own: string[] } | null;
  hits: NicheHit[];
  /** Уже запропоноване — друге «ще» не має його повторювати. */
  avoid: string[];
};

const times = (x: number) => `${x >= 10 ? Math.round(x) : x.toFixed(1).replace(/\.0$/, "")}×`;

function channelBlock(c: NonNullable<TitleBrief["channel"]>): string {
  const lines = [`Channel: ${c.title}`];
  if (c.niche.trim()) lines.push(`Its topic, in the owner's words: ${c.niche.trim()}`);
  if (c.own.length) {
    lines.push(
      `Its latest video titles — they show the channel's voice:\n${c.own.map((t) => `- ${t}`).join("\n")}`,
    );
  }
  return `<channel>\n${lines.join("\n")}\n</channel>`;
}

function hitsBlock(hits: NicheHit[]): string {
  return `<niche_hits>
Videos in this niche that recently got several times their channel's usual views. Learn what makes them clickable; never copy them:
${hits.map((h) => `- ${h.title} — ${times(h.outlier)} usual views (${h.channel})`).join("\n")}
</niche_hits>`;
}

/** Референси — у промпт: що прочитано, що ні і що про кожен сказав автор. */
function refsBlock(refs: ReadRef[]): string {
  const useful = refs.filter((r) => r.text).length || 1;
  const each = Math.min(REF_CHARS, Math.floor(REFS_CHARS / useful));

  const parts = refs.map((ref, i) => {
    const head = [`[${i + 1}] ${ref.url ?? "(no link)"}`];
    if (ref.note) head.push(`The author's note: ${ref.note}`);
    if (ref.video) {
      const by = ref.video.channel ? ` by ${ref.video.channel}` : "";
      const how = ref.video.outlier ? ` — ${times(ref.video.outlier)} its channel's usual views` : "";
      head.push(`A YouTube video${by}${how}`);
    }
    if (ref.headline) head.push(`${ref.video ? "Its title" : "Headline"}: ${ref.headline}`);
    if (ref.failed) head.push(`Could not be read (${ref.failed}); only the address and the note are known.`);
    if (ref.text) head.push(`${ref.video ? "Its description" : "Text"}:\n"""\n${NewsSummaryRules.clip(ref.text, each)}\n"""`);
    return head.join("\n");
  });
  return `<references>\n${parts.join("\n\n")}\n</references>`;
}

/** Звіт — без списку джерел у хвості: назві з нього брати нічого. */
function researchBlock(r: ResearchText): string {
  const cited = WORKS_CITED.exec(r.text);
  const body = cited && cited.index > r.text.length / 3 ? r.text.slice(0, cited.index) : r.text;
  return `<research>
A research report the author prepared for this video ("${r.name}"):
"""
${NewsSummaryRules.clip(body.trim(), RESEARCH_CHARS)}
"""
</research>`;
}

const TASK: Record<TitleBasis, string> = {
  research: `The video will be built from the research report above. Write ${IDEAS} titles for it.
- A report covers a whole field; a video tells one story. Each title picks one story the report really supports — a finding, a number, a comparison, a surprise, a mistake to avoid — and promises exactly that.
- Spread the ${IDEAS} titles over different stories and formats, not ${IDEAS} rewordings of the report's summary.
- The report's own title and headings are a source, not our title: do not reuse them word for word.`,
  refs: `The video will be built from the references above. Write ${IDEAS} titles for it.
- Each title promises something the references really contain: a concrete finding, number, comparison, name, result.
- A reference's own headline is a source, not our title: do not reuse it word for word.`,
  script: `The narration of the video is below — the video is already written. Write ${IDEAS} titles for it.
- Each title promises something the narration really delivers: a concrete finding, number, comparison, name, result.`,
  title: `The working title and the author's brief are the whole idea. Write ${IDEAS} alternatives: the same topic and the same promise, but more clickable — a sharper hook, a stronger curiosity gap, clearer stakes.
- Keep what the idea promises; do not invent facts, numbers or products it does not mention.`,
};

/** Найдовший кут, який ще лягає в «Опис»; довше — обрізаємо по реченню. */
const ANGLE_MAX = 600;

function angleRules(b: TitleBrief): string {
  return `Under every title write its angle — the brief the script will be written from, so that the video delivers exactly what that title promises:
- on its own line, starting with "ANGLE:";
- 1-3 sentences, at most 350 characters, in ${b.description.trim() ? "the language of the author's brief" : "Ukrainian"};
- what the video covers and shows, what the viewer walks away with, and the stance or format — a personal test, a head-to-head comparison, a breakdown of mistakes, a step-by-step;
- ${
    b.basis === "research"
      ? "only what the research report really contains, with its concrete names and numbers"
      : b.basis === "refs"
        ? "only what the references really contain, with their concrete names and numbers"
        : "only what the idea contains: no invented facts, numbers or products"
  };
- if the author's brief asks for something, keep it and sharpen it toward this title — do not drop it.`;
}

const NUMBERED = /^\s*(?:\d{1,2}\s*[.)]|[-*•])\s+(.+)$/;

/** Пари лапок, якими модель любить обгортати назву. */
const QUOTES: [string, string][] = [
  ['"', '"'],
  ["«", "»"],
  ["“", "”"],
  ["'", "'"],
];

const normal = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Літера не латинкою: кирилиця й будь-що, чим англійську назву не пишуть. */
const NOT_LATIN = /(?!\p{Script=Latin})\p{L}/u;

/** Один рядок відповіді — у назву, без нумерації, лапок і приміток. */
function cleanTitle(raw: string): string {
  let t = raw.replace(/\*\*|__/g, "").trim();
  // Примітка про довжину в дужках наприкінці: «(58 символів)», «[62]».
  t = t.replace(/\s*[([]\s*\d{1,3}\s*(?:chars?|characters|символ\w*|симв\.?)?\s*[)\]]\s*$/i, "").trim();
  for (const [open, close] of QUOTES) {
    if (t.length > 1 && t.startsWith(open) && t.endsWith(close)) t = t.slice(open.length, -close.length).trim();
  }
  return t.replace(/\s+/g, " ");
}

/** Рядок кута: «ANGLE: …», зокрема з маркером, відступом чи жирним. */
const ANGLE_LINE = /^\s*(?:[-*•]\s*)?[*_]*(?:angle|кут)[*_]*\s*[:：][*_]*\s*(.+)$/i;

/** Кут у тому ж рядку, що й назва: «Назва — ANGLE: …». Лише великими: «кут» буває й словом назви. */
const ANGLE_INLINE = /^(.*?)\s*(?:[—–|-]\s*)?[*_]*ANGLE[*_]*\s*:\s*(.+)$/;

/** Кут — одним абзацом, без лапок і розмітки, не довший за межу. */
function cleanAngle(raw: string): string {
  let a = raw.replace(/\*\*|__/g, "").replace(/\s+/g, " ").trim();
  for (const [open, close] of QUOTES) {
    if (a.length > 1 && a.startsWith(open) && a.endsWith(close)) a = a.slice(open.length, -close.length).trim();
  }
  if (a.length <= ANGLE_MAX) return a;
  const head = a.slice(0, ANGLE_MAX);
  const end = Math.max(head.lastIndexOf(". "), head.lastIndexOf("! "), head.lastIndexOf("? "));
  return end > ANGLE_MAX / 2 ? head.slice(0, end + 1) : `${head.trimEnd()}…`;
}

export type Idea = { title: string; angle: string };

export class TitleIdeaRules {
  static readonly IDEAS = IDEAS;

  static readonly TITLE_MAX = TITLE_MAX;

  static readonly REFS_READ = REFS_READ;

  /** Поле форми — у рядки. */
  static refLines(lines: readonly unknown[]): RefLine[] {
    const out: RefLine[] = [];
    const seen = new Set<string>();

    for (const raw of lines) {
      if (typeof raw !== "string") continue;
      const line = raw.replace(BULLET, "").trim();
      if (!line) continue;

      const [head = "", ...rest] = line.split(/\s+/);
      const url = head.replace(/^[<([]+/, "").replace(/[>)\]]+$/, "");
      const entry: RefLine = isWeb(url)
        ? { url, note: rest.join(" ").replace(DASH, "").trim() }
        : { url: null, note: line };

      const key = entry.url ?? entry.note.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(entry);
      if (out.length >= REFS_READ) break;
    }
    return out;
  }

  /** Чи дав референс хоч щось, окрім адреси. */
  static refUseful(ref: ReadRef): boolean {
    return Boolean(ref.headline || ref.text || (ref.url === null && ref.note));
  }

  /** Промпт: хто канал, що зараз заходить у ніші, з чого відео — і правила назви. */
  static prompt(b: TitleBrief): string {
    const video = [`Working title: ${b.title.trim() || "(none yet)"}`];
    if (b.description.trim()) video.push(`Brief from the author: ${b.description.trim()}`);

    const blocks = [
      `You are a YouTube title strategist. Propose titles for a video that has not been published yet.`,
      b.channel ? channelBlock(b.channel) : "",
      b.hits.length ? hitsBlock(b.hits) : "",
      `<video>\n${video.join("\n")}\n</video>`,
      ...TitleIdeaRules.material(b),
      TASK[b.basis],
      `Rules for every title:
- Language: English, always — whatever language the channel's titles, the working title, the brief or the material are in. A title in any other language is useless here.
- Aim for 40-70 characters so it is not cut off in search; never over ${TITLE_MAX}.
- Every title needs a hook, and the ${IDEAS} titles use different ones — a concrete number, a contrast or "vs", a surprising result, a mistake to avoid, a question the video answers, a personal test, a clear before/after. Not ${IDEAS} rewordings of one.
- Honest: the video must be able to deliver exactly what the title promises. No invented numbers, no fake shock words ("shocking", "you won't believe"), no words in ALL CAPS except established acronyms, no emoji, no hashtags.
- Name concrete things — products, models, versions, people — when the material has them.`,
      TitleIdeaRules.withAngles(b.basis) ? angleRules(b) : "",
      b.avoid.length
        ? `Already proposed — do not repeat these or near-copies of them:\n${b.avoid.map((t) => `- ${t}`).join("\n")}`
        : "",
      TitleIdeaRules.withAngles(b.basis)
        ? `Reply with exactly ${IDEAS} numbered items and nothing else — no quotes, no comments. Each item is two lines:
1. <title>
ANGLE: <its angle>`
        : `Reply with exactly ${IDEAS} lines, numbered "1." to "${IDEAS}.", one title per line — no quotes, no comments, nothing else.`,
    ];
    return blocks.filter(Boolean).join("\n\n");
  }

  /**
   * Назва — англійською, завжди: відео англомовні, і назва іншою мовою тут ні
   * до чого, хоч би якою мовою були робоча назва, бриф чи звіт. Промпт про це
   * каже, а розбір відкидає те, що модель усе ж написала інакше.
   */
  static english(title: string): boolean {
    return !NOT_LATIN.test(title);
  }

  /** Матеріал відео в промпті — той самий для назв і для оцінки назви. */
  static material(b: Pick<TitleBrief, "basis" | "refs" | "script" | "research">): string[] {
    return [
      b.basis === "research" && b.research ? researchBlock(b.research) : "",
      // До звіту референси — додатком, коли вони є.
      b.basis === "refs" || (b.basis === "research" && b.refs.length > 0) ? refsBlock(b.refs) : "",
      b.basis === "script" ? `<narration>\n${NewsSummaryRules.clip(b.script, SCRIPT_CHARS)}\n</narration>` : "",
    ];
  }

  /**
   * Кут потрібен, коли сценарію ще немає: з нього модель і писатиме текст. Коли
   * текст принесли готовим, писати вже нічого — лише назвати.
   */
  static withAngles(basis: TitleBasis): boolean {
    return basis !== "script";
  }

  static readonly ANGLE_MAX = ANGLE_MAX;

  /** Відповідь моделі — у назви з їхніми кутами. */
  static parse(raw: string, skip: readonly string[] = []): Idea[] {
    const seen = new Set(skip.map(normal).filter(Boolean));
    const out: Idea[] = [];
    // Назва, до якої чіпляти кут; `null` — попередню відкинули, і її кут теж нікуди.
    let current: Idea | null = null;

    for (const line of raw.replace(/```[\w-]*/g, "").split(/\r?\n/)) {
      const angle = ANGLE_LINE.exec(line);
      if (angle) {
        if (current && !current.angle) current.angle = cleanAngle(angle[1]!);
        continue;
      }

      const match = NUMBERED.exec(line);
      if (!match) continue;
      if (out.length >= IDEAS) break;

      const inline = ANGLE_INLINE.exec(match[1]!);
      const title = cleanTitle(inline ? inline[1]! : match[1]!);
      const key = normal(title);
      if (!key || title.length > TITLE_MAX || seen.has(key) || !TitleIdeaRules.english(title)) {
        current = null;
        continue;
      }
      seen.add(key);
      current = { title, angle: inline ? cleanAngle(inline[2]!) : "" };
      out.push(current);
    }
    return out;
  }
}
