import { PRIVACIES, type Privacy } from "@ycb/contracts";
import type { Job, JobState } from "../../production/public-api";
import {
  appOfJob,
  parseTimelineCsv,
  parseToon,
  splitSources,
  type Act,
  type Source,
} from "../../production/public-api";
import { publishPrompt, type Section } from "./card-prompt";
import { AssistantBridge, type CallContext } from "../../assistant/public-api";
import { composeDescription, sectionSec, withContact, type Chapter } from "../domain/description";
import { MAX_VARIANTS } from "../domain/ab-test";
import { exists, readText } from "../../../platform/files";
import { channelOfJob, contactOf, settingsOf } from "../infrastructure/youtube/channels";

/**
 * Картка відео: те, що людина бачить перед публікацією, і те, що поїде на канал.
 *
 * Модуль спільний для кроку й для маршруту правок — рівно з тієї ж причини, що
 * й у мініатюрі: панель має правити те саме, що потім вивантажується, а не
 * схоже на нього.
 *
 * Значень за замовчуванням тут більше, ніж здається на перший погляд, і всі
 * вони — про безпеку. Приватність `private`, розділи з реальних таймкодів,
 * `madeForKids: false` — усе це те, що інакше довелося б згадувати руками
 * щоразу, а забути можна один раз і на весь канал.
 */

export type { Privacy };
export { PRIVACIES };

export const PRIVACY_LABELS: Record<Privacy, string> = {
  private: "приватно",
  unlisted: "за посиланням",
  public: "публічно",
};

export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 5000;
export const TAGS_MAX_CHARS = 480;

/**
 * Ділова пошта для опису цього відео — пошта ЙОГО каналу.
 *
 * Не обраного: задача могла бути заведена для іншого каналу, ніж той, на
 * який людина зараз дивиться, і опис має писатись під той, куди відео поїде.
 */
export const contactFor = (job: Pick<Job, "channel_id">): string | null =>
  contactOf(channelOfJob(job.channel_id));

/**
 * Приватність і категорія, з якими відео каналу йде, поки їх не змінили в
 * картці. Каналу, а не обраного, — з тієї ж причини, що й пошта.
 */
const defaultsFor = (job: Pick<Job, "channel_id">) => settingsOf(channelOfJob(job.channel_id)).settings;

export type Card = {
  title: string;
  description: string;
  tags: string[];
  privacy: Privacy;
  /** ISO-час відкладеної публікації або `null`. */
  publishAt: string | null;
  categoryId: string;
  madeForKids: boolean;
  /**
   * Назви B і C для A/B-тесту — кожна під своєю мініатюрою з кроку мініатюри,
   * у тому самому порядку. Порожня — «як у A». Через API на канал не їдуть —
   * лише в набір, з яким людина запускає тест у Studio.
   */
  titleTest: string[];
};

/** Поруч із головною назвою тест YouTube бере ще дві. */
export const TITLE_TEST_MAX = MAX_VARIANTS - 1;

/**
 * Опис за замовчуванням: бриф, пошта й розділи з актів.
 *
 * Збирається без моделі, бо збирати нема чого — таймкоди вже пораховані,
 * лишається підписати їх першими словами акту. Це не гарний опис, але це
 * чесний опис, у якому працює перемотка й стоїть ділова пошта; гарний робиться
 * кнопкою.
 */
export function defaultDescription(job: Job, state: JobState): string {
  const acts = state.acts ?? [];

  const chapters: Chapter[] = acts.map((a, i) => {
    const head = a.text
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .slice(0, 4)
      .join(" ")
      // Обрізане по слову речення часто лишається з комою чи тире на кінці —
      // у назві розділу це виглядає як обрив, а не як скорочення.
      .replace(/[\s,.;:—–-]+$/, "");
    return { at: i === 0 ? 0 : a.start, title: head || `Частина ${i + 1}` };
  });

  return composeDescription({
    hook: job.description?.trim() ?? "",
    chapters,
    sources: state.scriptSources ?? [],
    durationSec: state.voiceSec ?? null,
    contact: contactFor(job),
  });
}

/** Картка, зібрана з того, що вже відомо про задачу. Правки людини переважують. */
export function cardOf(job: Job, state: JobState): Card {
  return {
    title: (state.publishTitle ?? job.title).slice(0, TITLE_MAX),
    description: withContact(
      state.publishDescription ?? defaultDescription(job, state),
      contactFor(job),
    ),
    tags: state.publishTags ?? [],
    privacy: state.publishPrivacy ?? defaultsFor(job).privacy,
    publishAt: state.publishAt ?? null,
    categoryId: state.publishCategoryId ?? defaultsFor(job).categoryId,
    madeForKids: state.publishMadeForKids ?? false,
    titleTest: state.publishTitleTest ?? [],
  };
}

/**
 * Назви B і C з того, що запропонувала модель.
 *
 * Лише під ті мініатюри тесту, що вже є (`slots`): назва без картинки тесту не
 * потрібна. Лише відмінні від головної і лише коли людина ще нічого туди не
 * вписала: її вибір переважує будь-яку нову пачку ідей. Три назви від моделі й
 * так пишуться під різні кути — рівно те, що потрібно тесту.
 */
export function titleTestFromIdeas(card: Card, ideas: string[], slots: number): string[] {
  if (card.titleTest.some((t) => t.trim())) return card.titleTest;
  const main = card.title.trim().toLowerCase();
  return ideas
    .filter((idea) => idea.trim().toLowerCase() !== main)
    .slice(0, Math.min(slots, TITLE_TEST_MAX));
}

/**
 * Назви тесту слідом за своїми мініатюрами.
 *
 * Мініатюри B і C міняються на кроці мініатюри — прибрали одну, і наступна
 * зсунулась на її місце. Назва належить картинці, тож їде разом із нею; назва
 * прибраної картинки зникає.
 */
export function titlesFollow(before: string[], after: string[], titles: string[]): string[] {
  const moved = after.map((file) => titles[before.indexOf(file)] ?? "");
  while (moved.length && !moved[moved.length - 1]) moved.pop();
  return moved;
}

/**
 * Що не так із карткою.
 *
 * Перевіряємо в себе, а не покладаємось на відповідь Google: сесія
 * вивантаження відкривається ДО того, як поїдуть байти, але дізнатись про
 * задовгу назву після шістдесяти мегабайтів усе одно було б знущанням.
 */
export function cardProblems(card: Card): string[] {
  const problems: string[] = [];

  if (!card.title.trim()) problems.push("порожня назва");
  if (card.title.length > TITLE_MAX) problems.push(`назва довша за ${TITLE_MAX} символів`);
  // YouTube відхиляє назви й описи з кутовими дужками — це не наша примха.
  if (/[<>]/.test(card.title)) problems.push("у назві є < або > — YouTube їх не приймає");
  if (card.description.length > DESCRIPTION_MAX) {
    problems.push(`опис довший за ${DESCRIPTION_MAX} символів`);
  }
  if (/[<>]/.test(card.description)) problems.push("в описі є < або > — YouTube їх не приймає");

  const tagChars = card.tags.join(",").length;
  if (tagChars > TAGS_MAX_CHARS) problems.push(`теги разом довші за ${TAGS_MAX_CHARS} символів`);

  if (card.publishAt) {
    const at = Date.parse(card.publishAt);
    if (Number.isNaN(at)) problems.push("час публікації не читається");
    else if (at <= Date.now()) problems.push("час публікації вже минув");
  }

  if (!card.categoryId.trim()) problems.push("не обрано категорію");

  return problems;
}

/** Приведення того, що прийшло з форми, до картки. Повертає або значення, або текст помилки. */
export function sanitizeCard(
  raw: {
    title?: unknown;
    description?: unknown;
    tags?: unknown;
    privacy?: unknown;
    publishAt?: unknown;
    categoryId?: unknown;
    madeForKids?: unknown;
    titleTest?: unknown;
  },
  base: Card,
  /** Пошта каналу задачі — та, що має стояти в описі. */
  contact: string | null,
): { ok: true; value: Card } | { ok: false; error: string } {
  const next: Card = { ...base };

  if (raw.title !== undefined) {
    if (typeof raw.title !== "string") return { ok: false, error: "назва має бути рядком" };
    next.title = raw.title.trim();
  }

  if (raw.description !== undefined) {
    if (typeof raw.description !== "string") return { ok: false, error: "опис має бути рядком" };
    // Пошта дописується мовчки й тут: опис приходить і з панелі, і з чернетки,
    // а блок «Business Inquiries» має бути в кожному відео каналу.
    next.description = withContact(raw.description, contact);
  }

  if (raw.tags !== undefined) {
    if (typeof raw.tags === "string") {
      next.tags = splitTags(raw.tags);
    } else if (Array.isArray(raw.tags)) {
      next.tags = raw.tags
        .filter((t): t is string => typeof t === "string")
        .map((t) => t.trim())
        .filter(Boolean);
    } else {
      return { ok: false, error: "теги мають бути списком" };
    }
  }

  if (raw.privacy !== undefined) {
    if (!PRIVACIES.includes(raw.privacy as Privacy)) {
      return { ok: false, error: `приватність має бути однією з: ${PRIVACIES.join(", ")}` };
    }
    next.privacy = raw.privacy as Privacy;
  }

  if (raw.publishAt !== undefined) {
    if (raw.publishAt === null || raw.publishAt === "") next.publishAt = null;
    else if (typeof raw.publishAt === "string") {
      const at = Date.parse(raw.publishAt);
      if (Number.isNaN(at)) return { ok: false, error: "час публікації не читається" };
      next.publishAt = new Date(at).toISOString();
    } else return { ok: false, error: "час публікації має бути рядком" };
  }

  if (raw.categoryId !== undefined) {
    if (typeof raw.categoryId !== "string" || !/^\d+$/.test(raw.categoryId)) {
      return { ok: false, error: "категорія — це число" };
    }
    next.categoryId = raw.categoryId;
  }

  if (raw.madeForKids !== undefined) next.madeForKids = Boolean(raw.madeForKids);

  if (raw.titleTest !== undefined) {
    const titles = titleTestOf(raw.titleTest);
    if (typeof titles === "string") return { ok: false, error: titles };
    next.titleTest = titles;
  }

  const problems = cardProblems(next);
  if (problems.length) return { ok: false, error: problems.join("; ") };

  return { ok: true, value: next };
}

/**
 * Назви B і C з форми: або список, або текст помилки.
 *
 * Правила ті самі, що в головної: Studio відхилить задовгу назву чи кутові
 * дужки так само, як API, — тільки вже тоді, коли людина вставлятиме її руками.
 *
 * Порожній рядок — не помилка й не пропуск: це «як у A», і місце він тримає,
 * бо назва стоїть під своєю картинкою. Порожні в кінці відкидаються — за ними
 * нічого не стоїть.
 */
function titleTestOf(raw: unknown): string[] | string {
  if (!Array.isArray(raw)) return "назви для A/B-тесту мають бути списком";

  const titles: string[] = [];
  for (const [i, value] of raw.entries()) {
    if (typeof value !== "string") return "назви для A/B-тесту мають бути рядками";
    const title = value.replace(/\s+/g, " ").trim();
    const letter = "BC"[i] ?? String(i + 2);
    if (title.length > TITLE_MAX) return `назва ${letter} довша за ${TITLE_MAX} символів`;
    if (/[<>]/.test(title)) return `у назві ${letter} є < або > — YouTube їх не приймає`;
    titles.push(title);
  }

  while (titles.length && !titles[titles.length - 1]) titles.pop();
  if (titles.length > TITLE_TEST_MAX) {
    return `поруч із головною тест бере не більше ${TITLE_TEST_MAX} назв`;
  }
  return titles;
}

/** Теги з одного рядка: людина пише через кому, а API хоче список. */
export const splitTags = (raw: string): string[] =>
  raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

/** Картка → поля стану. Одне місце, щоб маршрут і крок писали однаково. */
export function cardPatch(card: Card): JobState {
  return {
    publishTitle: card.title,
    publishDescription: card.description,
    publishTags: card.tags,
    publishPrivacy: card.privacy,
    publishAt: card.publishAt,
    publishCategoryId: card.categoryId,
    publishMadeForKids: card.madeForKids,
    publishTitleTest: card.titleTest,
  };
}

/**
 * Секції відео: блоки, на які поділено сценарій.
 *
 * `timeline.csv` пише озвучка, і рядок у ньому — це блок сценарію між `<--->`:
 * той самий шматок, який автор задумав як окрему частину. Кращих меж для
 * розділів не існує, бо їх провів не алгоритм, а той, хто писав текст.
 *
 * Запасний шлях — `.toon` із таймінгами речень, порізаний по часу. Межа там
 * може впасти посеред теми, і промпт про це знає: він просить пропускати такі
 * секції замість того, щоб вигадувати їм назву.
 */
async function sectionsOf(
  state: JobState,
): Promise<{ sections: Section[]; fromScript: boolean }> {
  const acts = state.acts?.length ? state.acts : await actsOf(state);
  if (acts.length) {
    return {
      sections: acts.map((a, i) => ({
        i,
        // Перша секція мусить починатись із нуля: озвучка починає говорити
        // трохи згодом, а відео — ні.
        at: i === 0 ? 0 : Math.floor(a.start),
        text: clean(a.text),
      })),
      fromScript: true,
    };
  }

  const toon = state.toonPath;
  if (toon && (await exists(toon))) {
    const parsed = parseToon(await readText(toon).catch(() => ""));
    if (parsed.sentences.length) {
      return { sections: byClock(parsed.sentences), fromScript: false };
    }
  }

  return { sections: [], fromScript: false };
}

/** Акти з `timeline.csv`. М'яко: немає файлу — немає секцій, а не помилка. */
export async function actsOf(state: JobState): Promise<Act[]> {
  const csv = state.timelineCsv;
  if (!csv || !(await exists(csv))) return [];
  return parseTimelineCsv(await readText(csv).catch(() => ""));
}

/**
 * Джерела для опису.
 *
 * Звичайний шлях — стан: крок сценарію зрізає хвіст `SOURCES_JSON` і кладе
 * розібране туди. Але цей шлях працює лише для задач, які пройшли крок ПІСЛЯ
 * того, як хвіст навчились читати, — а ще він мовчить, коли розбір колись
 * спіткнувся (адреси приїжджають загорнутими в markdown, і перша версія
 * розбору відкидала їх усі).
 *
 * Тому далі йдуть два прихистки. Файл сценарію — на випадок, коли хвіст у
 * ньому ще цілий. І збережений ручний текст — на випадок, коли з файлу його
 * вже зрізали, а джерела з нього дістати не вийшло: у базі лежить те, що
 * вставила людина, разом із хвостом.
 *
 * Жоден із прихистків нічого не переписує. Знайдене вертається нагору, і вже
 * той, хто питав, вирішує, чи класти це в стан.
 */
export async function sourcesOf(job: Job, state: JobState): Promise<Source[]> {
  if (state.scriptSources?.length) return state.scriptSources;

  if (state.scriptPath) {
    const text = await readText(state.scriptPath).catch(() => "");
    const found = splitSources(text).sources;
    if (found.length) return found;
  }

  return job.script_mode === "manual" ? splitSources(job.script_text ?? "").sources : [];
}

/** Скільки тексту секції показувати моделі: цілий блок, але без сюрпризів. */
const SECTION_CHARS = 2000;

const clean = (text: string): string => text.replace(/\s+/g, " ").trim().slice(0, SECTION_CHARS);

/**
 * Начитка, порізана по годиннику, — коли меж сценарію немає.
 *
 * Речення злипаються, поки шматок не набере типової довжини секції. Це гірші
 * межі, ніж блоки сценарію, і промпт поводиться з ними обережніше.
 */
function byClock(cues: { start: number; text: string }[]): Section[] {
  const every = sectionSec();
  const out: Section[] = [];

  for (const cue of cues) {
    const text = cue.text.replace(/\s+/g, " ").trim();
    if (!text) continue;

    const last = out[out.length - 1];
    if (last && cue.start - last.at < every) {
      last.text = `${last.text} ${text}`;
      continue;
    }
    out.push({ i: out.length, at: out.length === 0 ? 0 : Math.floor(cue.start), text });
  }

  for (const section of out) section.text = clean(section.text);
  return out;
}

/**
 * Назви, опис і теги від моделі.
 *
 * Викликається кнопкою, а не в прогоні: типова картка збирається з брифу й
 * актів безкоштовно, і платити за виклик щоразу немає за що. Назву модель лише
 * пропонує — підставляти її мовчки не можна, бо назву на каналі змінити потім
 * дорожче, ніж здається.
 *
 * Опис збирається ТУТ, а не приходить від моделі рядком: обіцянка, пошта,
 * таймкоди й хештеги — чотири окремі шматки, і три з них ставимо ми. Модель не
 * бачить у своїй відповіді жодного таймкоду, тому й вигадати його не може:
 * вона називає номер репліки, а секунду підставляє начитка.
 */
export async function suggestCard(
  ctx: CallContext,
  brief: { job: Job; state: JobState; card: Card },
): Promise<{ titles: string[]; description: string | null; tags: string[] }> {
  const excerpt = brief.state.scriptPath
    ? (await readText(brief.state.scriptPath).catch(() => "")).slice(0, 6000)
    : "";

  const durationSec = brief.state.voiceSec ?? null;
  const { sections, fromScript } = await sectionsOf(brief.state);
  const sources = await sourcesOf(brief.job, brief.state);

  const res = await AssistantBridge.calls.call(ctx, "publish-card", null, {
    prompt: publishPrompt({
      title: brief.job.title,
      description: brief.job.description,
      sections,
      fromScript,
      excerpt,
      durationSec,
      currentTitle: brief.card.title,
      currentDescription: brief.card.description,
    }),
    profile: "publish",
    needs: "text",
    // Доступ до диска не потрібен: усе, що треба, вже в промпті.
    tools: "none",
    // Робоча тека — аппа відео: Claude Code читає її CLAUDE.md як пам'ять
    // проєкту, і картка має писатись під нішу того каналу, куди відео поїде.
    cwd: appOfJob(brief.job).root,
    timeoutMs: 600_000,
  });

  const parsed = parseCard(res.result);

  const chapters = parsed.chapters.flatMap<Chapter>((c) => {
    const at = chapterAt(c, sections);
    return at === null ? [] : [{ at, title: c.title }];
  });

  // Опис одним рядком — стара форма відповіді й запасний вихід, якщо обіцянки
  // в JSON не виявилось. Пошту в нього все одно допишемо.
  const contact = contactFor(brief.job);
  const fallback = parsed.description ? withContact(parsed.description, contact) : null;

  const description = parsed.hook
    ? composeDescription({
        hook: parsed.hook,
        chapters,
        // Джерела не проходять через модель узагалі: вони вже є точним списком,
        // а все, що модель могла б із ними зробити, — це переписати адресу.
        sources,
        hashtags: parsed.hashtags.length ? parsed.hashtags : parsed.tags,
        durationSec,
        contact,
      })
    : fallback;

  return {
    titles: parsed.titles,
    description: description ? description.slice(0, DESCRIPTION_MAX) : null,
    tags: parsed.tags,
  };
}

/**
 * Куди ставити розділ.
 *
 * Домовленість — номер секції, і майже завжди приходить саме він. Але модель
 * часом усе ж пише час, бо в описі там і стоятиме час, тож секунди й `1:23`
 * теж приймаються: це та сама відповідь, і відкидати її через формат означало
 * б платити за повторний виклик.
 */
function chapterAt(raw: { i?: number; at?: unknown }, sections: Section[]): number | null {
  if (typeof raw.i === "number" && Number.isFinite(raw.i)) {
    const section = sections[Math.trunc(raw.i)];
    if (section) return section.at;
  }

  if (typeof raw.at === "number" && Number.isFinite(raw.at)) return Math.max(0, raw.at);

  if (typeof raw.at === "string") {
    const parts = raw.at.trim().split(":").map(Number);
    if (parts.length >= 2 && parts.every((n) => Number.isFinite(n))) {
      return parts.reduce((sum, n) => sum * 60 + n, 0);
    }
  }

  return null;
}

/**
 * Розбір відповіді.
 *
 * Модель майже завжди додає абзац поза JSON, тому шукаємо об'єкт у тексті, а не
 * розбираємо текст цілком. Кандидатів перебираємо з кінця: остання відкрита
 * дужка, від якої розбір узагалі вдається, і є відповіддю — так вкладені
 * об'єкти не ріжуться навпіл, а згадка `{` у прозі не збиває пошук.
 *
 * Порожній результат не помилка: панель просто не покаже підказок, а введене
 * руками лишиться на місці.
 */
export function parseCard(text: string): {
  titles: string[];
  hook: string | null;
  chapters: { i?: number; at?: unknown; title: string }[];
  tags: string[];
  hashtags: string[];
  description: string | null;
} {
  const empty = {
    titles: [],
    hook: null,
    chapters: [],
    tags: [],
    hashtags: [],
    description: null,
  };

  const parsed = lastObject(text);
  if (!parsed) return empty;

  const strings = (value: unknown): string[] =>
    Array.isArray(value)
      ? value
          .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          .map((s) => s.trim())
      : [];

  const chapters = Array.isArray(parsed.chapters)
    ? parsed.chapters.flatMap((raw) => {
        if (!raw || typeof raw !== "object") return [];
        const c = raw as { i?: unknown; at?: unknown; title?: unknown };
        const title = typeof c.title === "string" ? c.title.trim() : "";
        if (!title) return [];
        return [{ i: typeof c.i === "number" ? c.i : undefined, at: c.at, title }];
      })
    : [];

  return {
    titles: strings(parsed.titles).slice(0, 3).map((t) => t.slice(0, TITLE_MAX)),
    // Обіцянка — це один абзац під плеєром, і переноси в ній зайві: YouTube
    // покаже лише перші рядки, а перенос відрізає її на півслові.
    hook:
      typeof parsed.hook === "string" && parsed.hook.trim()
        ? parsed.hook.replace(/\s+/g, " ").trim()
        : null,
    chapters,
    tags: strings(parsed.tags).slice(0, 20),
    hashtags: strings(parsed.hashtags).slice(0, 12),
    description:
      typeof parsed.description === "string" && parsed.description.trim()
        ? parsed.description.trim().slice(0, DESCRIPTION_MAX)
        : null,
  };
}

type Loose = {
  titles?: unknown;
  hook?: unknown;
  chapters?: unknown;
  tags?: unknown;
  hashtags?: unknown;
  description?: unknown;
};

function lastObject(text: string): Loose | null {
  const end = text.lastIndexOf("}");
  if (end < 0) return null;

  // Крок назад робиться явно, а не через `lastIndexOf(..., start - 1)`:
  // від'ємний індекс там прирівнюється до нуля, і на тексті, який починається
  // з дужки, пошук вертав би той самий нуль без кінця.
  for (let start = text.lastIndexOf("{", end); start >= 0; start -= 1) {
    if (text[start] !== "{") continue;
    const slice = text.slice(start, end + 1);
    const value = tryParse(slice) ?? tryParse(escapeControls(slice));
    if (value && typeof value === "object") return value as Loose;
  }

  return null;
}

function tryParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Полагодити те, що модель майже видала за JSON.
 *
 * Опис тут багаторядковий за задумом — у ньому розділи з таймкодами, — і час
 * від часу модель лишає всередині рядка справжній перенос замість екранованого.
 * Формально це зламаний JSON, по суті — та сама відповідь, і полагодити її
 * дешевше, ніж платити за ще один виклик через один символ.
 */
function escapeControls(raw: string): string {
  const map: Record<string, string> = {
    "\n": String.raw`\n`,
    "\r": String.raw`\r`,
    "\t": String.raw`\t`,
  };

  let out = "";
  let inString = false;
  let escaped = false;

  for (const ch of raw) {
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    out += inString && map[ch] ? map[ch] : ch;
  }

  return out;
}
