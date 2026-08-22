import { config } from "../config";
import type { Job, JobState } from "../db";
import { publishPrompt, timecode } from "../prompts/publish";
import { callClaude, type ClaudeCtx } from "./claude";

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

export type Privacy = "private" | "unlisted" | "public";

export const PRIVACIES: Privacy[] = ["private", "unlisted", "public"];

export const PRIVACY_LABELS: Record<Privacy, string> = {
  private: "приватно",
  unlisted: "за посиланням",
  public: "публічно",
};

export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 5000;
export const TAGS_MAX_CHARS = 480;

export type Card = {
  title: string;
  description: string;
  tags: string[];
  privacy: Privacy;
  /** ISO-час відкладеної публікації або `null`. */
  publishAt: string | null;
  categoryId: string;
  madeForKids: boolean;
};

/**
 * Опис за замовчуванням: бриф плюс розділи з актів.
 *
 * Розділи складаються без моделі, бо складати нема чого — таймкоди вже
 * пораховані, лишається підписати їх першими словами акту. Це не гарний опис,
 * але це чесний опис, у якому працює перемотка; гарний робиться кнопкою.
 */
export function defaultDescription(job: Job, state: JobState): string {
  const parts: string[] = [];
  const brief = job.description?.trim();
  if (brief) parts.push(brief);

  const acts = state.acts ?? [];
  if (acts.length >= 3) {
    const lines = acts.map((a, i) => {
      const head = a.text
        .replace(/\s+/g, " ")
        .trim()
        .split(" ")
        .slice(0, 4)
        .join(" ")
        // Обрізане по слову речення часто лишається з комою чи тире на кінці —
        // у назві розділу це виглядає як обрив, а не як скорочення.
        .replace(/[\s,.;:—–-]+$/, "");
      return `${timecode(i === 0 ? 0 : a.start)} ${head || `Частина ${i + 1}`}`;
    });
    parts.push(["Розділи:", ...lines].join("\n"));
  }

  return parts.join("\n\n");
}

/** Картка, зібрана з того, що вже відомо про задачу. Правки людини переважують. */
export function cardOf(job: Job, state: JobState): Card {
  return {
    title: (state.publishTitle ?? job.title).slice(0, TITLE_MAX),
    description: state.publishDescription ?? defaultDescription(job, state),
    tags: state.publishTags ?? [],
    privacy: state.publishPrivacy ?? config.youtube.privacy ?? "private",
    publishAt: state.publishAt ?? null,
    categoryId: state.publishCategoryId ?? config.youtube.categoryId ?? "28",
    madeForKids: state.publishMadeForKids ?? false,
  };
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
  },
  base: Card,
): { ok: true; value: Card } | { ok: false; error: string } {
  const next: Card = { ...base };

  if (raw.title !== undefined) {
    if (typeof raw.title !== "string") return { ok: false, error: "назва має бути рядком" };
    next.title = raw.title.trim();
  }

  if (raw.description !== undefined) {
    if (typeof raw.description !== "string") return { ok: false, error: "опис має бути рядком" };
    next.description = raw.description;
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

  const problems = cardProblems(next);
  if (problems.length) return { ok: false, error: problems.join("; ") };

  return { ok: true, value: next };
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
  };
}

/**
 * Назви, опис і теги від моделі.
 *
 * Викликається кнопкою, а не в прогоні: типова картка збирається з брифу й
 * актів безкоштовно, і платити за виклик щоразу немає за що. Назву модель лише
 * пропонує — підставляти її мовчки не можна, бо назву на каналі змінити потім
 * дорожче, ніж здається.
 */
export async function suggestCard(
  ctx: ClaudeCtx,
  brief: { job: Job; state: JobState; card: Card },
): Promise<{ titles: string[]; description: string | null; tags: string[] }> {
  const excerpt = brief.state.scriptPath
    ? (await Bun.file(brief.state.scriptPath)
        .text()
        .catch(() => "")).slice(0, 6000)
    : "";

  const res = await callClaude(ctx, "publish-card", null, {
    prompt: publishPrompt({
      title: brief.job.title,
      description: brief.job.description,
      excerpt,
      acts: (brief.state.acts ?? []).map((a) => ({ start: a.start, text: a.text })),
      currentTitle: brief.card.title,
      currentDescription: brief.card.description,
    }),
    profile: "publish",
    // Доступ до диска не потрібен: усе, що треба, вже в промпті.
    allowedTools: [],
    timeoutMs: 600_000,
  });

  return parseCard(res.result);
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
  description: string | null;
  tags: string[];
} {
  const empty = { titles: [], description: null, tags: [] };
  const parsed = lastObject(text);
  if (!parsed) return empty;

  const strings = (value: unknown): string[] =>
    Array.isArray(value)
      ? value
          .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          .map((s) => s.trim())
      : [];

  return {
    titles: strings(parsed.titles).slice(0, 3).map((t) => t.slice(0, TITLE_MAX)),
    description:
      typeof parsed.description === "string" && parsed.description.trim()
        ? parsed.description.trim().slice(0, DESCRIPTION_MAX)
        : null,
    tags: strings(parsed.tags).slice(0, 20),
  };
}

type Loose = { titles?: unknown; description?: unknown; tags?: unknown };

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
