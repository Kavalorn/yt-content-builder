/** Назви для відео, якого ще немає, — з форми нового відео, кнопкою біля назви. */

import { CHARS_PER_SEC } from "@ycb/contracts";
import { NewsSummaryRules } from "../news/summary";

/** Скільки назв просимо. */
const IDEAS = 10;

/** Довше YouTube не приймає. */
const TITLE_MAX = 100;

/** Скільки рядків референсів брати в роботу — решта задовга для однієї кнопки. */
const REFS_READ = 8;

/** Увесь текст референсів у промпті — разом, коли довжини відео не сказали. */
const REFS_CHARS = 18_000;

/**
 * Довжину сказали — модель судить, чи вистачить референсів на неї, а для
 * цього має їх бачити: до двох з половиною довжин озвучки, але не більше
 * стелі — далі вже не референси, а бібліотека.
 */
const REFS_PER_NARRATION = 2.5;
const REFS_CHARS_MAX = 45_000;

/**
 * «Читати цілком»: одного референсу — стільки, скільки отримає сценарист
 * (крок сценарію кладе на диск до 120 000 знаків джерела), а всіх разом — щоб
 * промпт ще влазив у контекст моделі.
 */
const REF_CHARS_FULL = 120_000;
const REFS_CHARS_FULL = 200_000;

/** Правок до списку — останні стільки; кожна — не довша за межу. */
const NOTES_MAX = 6;
const NOTE_CHARS = 500;

/** Шкала оцінки «чи вистачить референсів». */
const FILL_MAX = 10;

/** Довше пояснення до оцінки — уже абзац. */
const FILL_WHY_MAX = 300;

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
  /** Текст сторінки; для відео — субтитри й опис. */
  text: string | null;
  /** Для відео YouTube: чиє воно, як зайшло і чи є в тексті його субтитри. */
  video: { channel: string | null; outlier: number | null; transcript?: boolean } | null;
  /** Чому не прочитано. `null` — прочитано або читати не було чого. */
  failed: string | null;
};

/** Відео ніші, що набрало в рази більше за звичне для свого каналу. */
export type NicheHit = { title: string; channel: string; outlier: number };

export type TitleBrief = {
  basis: TitleBasis;
  title: string;
  description: string;
  /** Скільки секунд озвучки треба наповнити. `null` — не сказали. */
  targetSec: number | null;
  refs: ReadRef[];
  /** Показати моделі референси цілком, а не уривками. */
  fullRefs?: boolean;
  /** Правки автора до запропонованого, від давніших — усі ще в силі. */
  notes?: string[];
  /** Список, до якого написали правку: модель має бачити, про що вона. */
  previous?: Idea[];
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

const minutesOf = (sec: number) => Math.max(1, Math.round(sec / 60));

/** Скільки знаків озвучки на таку довжину. */
const narrationOf = (sec: number) => Math.round(sec * CHARS_PER_SEC);

/** Скільки тексту референсів показати моделі — від довжини відео, або все, що влізе. */
function refsBudget(targetSec: number | null, full: boolean): number {
  if (full) return REFS_CHARS_FULL;
  if (!targetSec) return REFS_CHARS;
  return Math.min(REFS_CHARS_MAX, Math.max(REFS_CHARS, Math.round(narrationOf(targetSec) * REFS_PER_NARRATION)));
}

/**
 * Бюджет — порівну, але короткий референс бере лише своє, а залишок ділять
 * довші: так один довгий не з'їсть місце решти, і місце не пропадає.
 */
function shares(lengths: readonly number[], budget: number): number[] {
  const out = lengths.map(() => 0);
  const order = lengths.map((len, i) => ({ len, i })).sort((a, b) => a.len - b.len);
  let left = budget;
  order.forEach(({ len, i }, k) => {
    out[i] = Math.min(len, Math.floor(left / (order.length - k)));
    left -= out[i]!;
  });
  return out;
}

/** Референси — у промпт: що прочитано, що ні і що про кожен сказав автор. */
function refsBlock(refs: ReadRef[], targetSec: number | null, full: boolean): string {
  const each = shares(
    refs.map((r) => Math.min(r.text?.length ?? 0, full ? REF_CHARS_FULL : Infinity)),
    refsBudget(targetSec, full),
  );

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
    if (ref.text) {
      const shown = each[i]!;
      // Обрізане — з повною довжиною: модель судить, чи вистачить матеріалу, і має знати, скільки його.
      const size = shown < ref.text.length ? ` (${ref.text.length} characters in full; the first ${shown} shown)` : "";
      const what = ref.video ? (ref.video.transcript ? "Its transcript, then its description" : "Its description") : "Text";
      head.push(`${what}${size}:\n"""\n${NewsSummaryRules.clip(ref.text, shown)}\n"""`);
    }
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

/**
 * Чуже відео в референсах — тема та сама, кут свій: те, що вже зняли, глядач
 * бачив, а YouTube має переказ за повторний вміст.
 */
const RIVAL_RULES = `Some references are other channels' YouTube videos on this story. They prove the topic is in demand and show what has already been said; our video takes the same story from a different angle:
- No title promises what such a video already promises, and no angle covers the story the way it does — the same order, the same examples, the same takeaway.
- Aim at what it missed, got wrong or only touched on: the mechanism under it, a test or comparison it did not run, what it means in practice for this channel's viewers, the strongest counter-argument, what happened since.
- The demand is for the topic, not for a copy: its title is a source, not a template.
- An angle may send the script to primary sources for what that video skipped — say what to find out — but it never states as fact anything the references do not contain.`;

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
  };${b.targetSec ? `\n${sizedRule(b.basis, b.targetSec)}` : ""}
- if the author's brief asks for something, keep it and sharpen it toward this title — do not drop it.`;
}

/** Кут — під задану довжину: щоб вистачило на всю й без води. */
function sizedRule(basis: TitleBasis, targetSec: number): string {
  const fit =
    basis === "title"
      ? "not one fact stretched thin, not a survey that needs an hour"
      : "when the material is thin for it, a narrower angle the material covers in depth rather than a broad one it only touches";
  return `- sized for ${minutesOf(targetSec)} minutes of narration: enough substance to fill that length without padding, and no more than fits — ${fit};`;
}

/** Чи вистачить референсів на задану довжину — питаємо, коли назви складають саме з них. */
function fillRules(b: TitleBrief, targetSec: number): string {
  return `Before the titles, judge the references as material for this video: is there enough substance in them — facts, numbers, names, mechanisms, examples, comparisons — to fill ${minutesOf(targetSec)} minutes of narration (about ${narrationOf(targetSec)} characters) without padding? Together they hold ${TitleIdeaRules.refChars(b.refs)} characters of text.
FILL is an integer from 1 to ${FILL_MAX}:
10 — more than enough: the script picks the strongest facts and still fills every minute;
8 — enough for the full length with little to spare;
6 — enough for about two thirds of it: the rest would be padding, or the video should be shorter;
4 — enough for a short video only: at this length most of it would be padding;
2 — almost nothing usable: the script would be written from memory.
Judge substance, not volume: navigation, boilerplate, comments, repetition and marketing copy do not count. Be strict — a 9 or a 10 has to be earned.
LENGTH is the honest length for this material: how many whole minutes of narration the references fill without padding — shorter or longer than the target, whatever they really carry.`;
}

/**
 * Правки автора до запропонованого. Список, до якого правка, — перед нею:
 * «третя добра, решта задовгі» без нього нічого не значить. Правки старші
 * теж у силі: друга правка уточнює першу, а не скасовує.
 */
function notesBlock(notes: string[], previous: Idea[]): string {
  const list = previous
    .map((p, i) => `${i + 1}. ${p.title}${p.angle ? `\n   ANGLE: ${p.angle}` : ""}`)
    .join("\n");
  return `<author_feedback>
${list ? `The author reviewed this list:\n${list}\n\n` : ""}The author's corrections, oldest first — all of them still apply:
${notes.map((n) => `- ${n}`).join("\n")}
</author_feedback>
Write the new list by these corrections. They override the rules above where the two disagree — except that titles stay in English, stay honest to the material and stay within ${TITLE_MAX} characters. If a correction asks to keep a title from the list, keep it word for word.`;
}

/** Як відповідати: оцінка матеріалу першим рядком, коли її просять, далі — список. */
function replyRules(b: TitleBrief): string {
  if (!TitleIdeaRules.withAngles(b.basis)) {
    return `Reply with exactly ${IDEAS} lines, numbered "1." to "${IDEAS}.", one title per line — no quotes, no comments, nothing else.`;
  }
  const fill = TitleIdeaRules.asksFill(b)
    ? `FILL: <1-${FILL_MAX}> — <one sentence in Ukrainian, at most 25 words: what in the references carries this length and what is missing>\nLENGTH: <whole minutes>\n`
    : "";
  return `Reply with ${fill ? "the FILL and LENGTH lines first, then " : ""}exactly ${IDEAS} numbered items and nothing else — no quotes, no comments. Each item is two lines:
${fill}1. <title>
ANGLE: <its angle>`;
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
function cleanAngle(raw: string, max = ANGLE_MAX): string {
  let a = raw.replace(/\*\*|__/g, "").replace(/\s+/g, " ").trim();
  for (const [open, close] of QUOTES) {
    if (a.length > 1 && a.startsWith(open) && a.endsWith(close)) a = a.slice(open.length, -close.length).trim();
  }
  if (a.length <= max) return a;
  const head = a.slice(0, max);
  const end = Math.max(head.lastIndexOf(". "), head.lastIndexOf("! "), head.lastIndexOf("? "));
  return end > max / 2 ? head.slice(0, end + 1) : `${head.trimEnd()}…`;
}

/**
 * Рядок оцінки матеріалу: `FILL: 7 — …`, `**Fill:** 7/10. …`. Без маркера
 * списку: пунктом списку тут ідуть назви, і «- Fill: 5 ways…» — назва.
 */
const FILL_RE = /^[\s*_>]*fill[\s*_]*[:=][\s*_]*(\d{1,2})(?:[.,]\d+)?\s*(?:\/\s*10)?[\s*_]*(?:[—–:.-]\s*)?(.*)$/i;

/** Рядок довжини: `LENGTH: 7`, `**Length:** 6-8 min` — проміжок беремо серединою. */
const LENGTH_RE = /^[\s*_>]*length[\s*_]*[:=][\s*_~≈]*(\d{1,3})(?:[.,]\d+)?(?:\s*[-–—]\s*(\d{1,3}))?/i;

/** Довше двох годин — уже не ролик. */
const LENGTH_MAX_MIN = 120;

export type Idea = { title: string; angle: string };

/**
 * Чи вистачить референсів на задану довжину без води — і чому, одним
 * реченням; і на скільки хвилин їх вистачає насправді (`null` — не сказала).
 */
export type Fill = { score: number; why: string; minutes: number | null };

export class TitleIdeaRules {
  static readonly IDEAS = IDEAS;

  static readonly TITLE_MAX = TITLE_MAX;

  static readonly REFS_READ = REFS_READ;

  /** Поле форми — у рядки. */
  static refLines(lines: readonly unknown[], max = REFS_READ): RefLine[] {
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
      if (out.length >= max) break;
    }
    return out;
  }

  /** Чи дав референс хоч щось, окрім адреси. */
  static refUseful(ref: ReadRef): boolean {
    return Boolean(ref.headline || ref.text || (ref.url === null && ref.note));
  }

  /** Скільки знаків тексту дали прочитані референси — разом, без обрізання. */
  static refChars(refs: readonly ReadRef[]): number {
    return refs.reduce((sum, r) => sum + (r.text?.length ?? 0), 0);
  }

  /** Оцінку «чи вистачить» просимо, коли назви — з референсів і довжину сказали. */
  static asksFill(b: Pick<TitleBrief, "basis" | "targetSec">): boolean {
    return b.basis === "refs" && Boolean(b.targetSec && b.targetSec > 0);
  }

  /** Промпт: хто канал, що зараз заходить у ніші, з чого відео — і правила назви. */
  static prompt(b: TitleBrief): string {
    const video = [`Working title: ${b.title.trim() || "(none yet)"}`];
    if (b.description.trim()) video.push(`Brief from the author: ${b.description.trim()}`);
    // Готовий текст сам каже свою довжину — кут під неї не підганяється.
    if (b.targetSec && b.basis !== "script") {
      video.push(`Target length: ${minutesOf(b.targetSec)} minutes of narration (about ${narrationOf(b.targetSec)} characters)`);
    }

    const blocks = [
      `You are a YouTube title strategist. Propose titles for a video that has not been published yet.`,
      b.channel ? channelBlock(b.channel) : "",
      b.hits.length ? hitsBlock(b.hits) : "",
      `<video>\n${video.join("\n")}\n</video>`,
      ...TitleIdeaRules.material(b),
      TitleIdeaRules.asksFill(b) ? fillRules(b, b.targetSec!) : "",
      TASK[b.basis],
      (b.basis === "refs" || b.basis === "research") && b.refs.some((r) => r.video && !r.failed) ? RIVAL_RULES : "",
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
      b.notes?.length ? notesBlock(b.notes, b.previous ?? []) : "",
      replyRules(b),
    ];
    return blocks.filter(Boolean).join("\n\n");
  }

  /** Правки з форми: рядки тексту, останні кілька, кожна не довша за межу. */
  static notes(raw: readonly unknown[]): string[] {
    return raw
      .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
      .map((n) => n.replace(/\s+/g, " ").trim().slice(0, NOTE_CHARS))
      .slice(-NOTES_MAX);
  }

  /** Список, до якого правка: назви з кутами, як їх показали. */
  static previous(raw: readonly unknown[]): Idea[] {
    return raw
      .flatMap((item): Idea[] => {
        if (!item || typeof item !== "object") return [];
        const { title, angle } = item as { title?: unknown; angle?: unknown };
        if (typeof title !== "string" || !title.trim()) return [];
        return [{ title: title.trim().slice(0, TITLE_MAX), angle: typeof angle === "string" ? cleanAngle(angle) : "" }];
      })
      .slice(0, IDEAS);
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
  static material(b: Pick<TitleBrief, "basis" | "refs" | "script" | "research" | "targetSec" | "fullRefs">): string[] {
    const refs = b.basis === "refs" || (b.basis === "research" && b.refs.length > 0);
    return [
      b.basis === "research" && b.research ? researchBlock(b.research) : "",
      // До звіту референси — додатком, коли вони є.
      refs ? refsBlock(b.refs, b.targetSec, b.fullRefs === true) : "",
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

  static readonly FILL_MAX = FILL_MAX;

  /** Оцінка матеріалу з відповіді. Немає рядка з оцінкою — `null`: довжина без неї не показується. */
  static fill(raw: string): Fill | null {
    let fill: Omit<Fill, "minutes"> | null = null;
    let minutes: number | null = null;
    for (const line of raw.replace(/```[\w-]*/g, "").split(/\r?\n/)) {
      const m = FILL_RE.exec(line);
      if (m && !fill) {
        fill = { score: Math.max(1, Math.min(FILL_MAX, Number(m[1]))), why: cleanAngle(m[2] ?? "", FILL_WHY_MAX) };
        continue;
      }
      const len = LENGTH_RE.exec(line);
      if (len && minutes === null) {
        const from = Number(len[1]);
        const mid = len[2] ? (from + Number(len[2])) / 2 : from;
        minutes = Math.max(1, Math.min(LENGTH_MAX_MIN, Math.round(mid)));
      }
    }
    return fill && { ...fill, minutes };
  }

  /** Відповідь моделі — у назви з їхніми кутами. */
  static parse(raw: string, skip: readonly string[] = []): Idea[] {
    const seen = new Set(skip.map(normal).filter(Boolean));
    const out: Idea[] = [];
    // Назва, до якої чіпляти кут; `null` — попередню відкинули, і її кут теж нікуди.
    let current: Idea | null = null;

    for (const line of raw.replace(/```[\w-]*/g, "").split(/\r?\n/)) {
      if (FILL_RE.test(line) || LENGTH_RE.test(line)) continue;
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
