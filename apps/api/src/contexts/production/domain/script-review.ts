import { lastJsonObject } from "../../../platform/json-reply";

/** Зауваження до сценарію: що не так і що саме переписати. */
export type ScriptIssue = {
  title: string;
  /** Що не так і як виправити — переписуванням тексту, не картинкою. */
  detail: string;
  /** Дослівний уривок, якого стосується зауваження. Порожньо — про весь текст. */
  quote: string;
  /** Блок сценарію, рахуючи з одиниці. `null` — про весь текст. */
  block: number | null;
};

/**
 * Оцінка сценарію як ролика для каналу — не фактчек: чи тримає вступ, чи
 * слухається текст, чи виконує обіцянку назви. Живе в артефактах кроку, поки
 * крок не перепишуть.
 */
export type ScriptReview = {
  /** Від 1 до 10. `null` — модель числа не дала. */
  score: number | null;
  verdict: string;
  strengths: string[];
  issues: ScriptIssue[];
  /** Коли оцінено. */
  at: number;
  model: string | null;
  /** Коли текст переписано за цією оцінкою — і за якими зауваженнями, з нуля. */
  fixedAt?: number;
  fixed?: number[];
};

/** Більше зауважень людина однаково не дочитає, а модель не виправить усіх за раз. */
const ISSUES_MAX = 10;
const STRENGTHS_MAX = 5;

const SCRIPT_OPEN = "<<<SCRIPT";
const SCRIPT_CLOSE = "SCRIPT>>>";
/** Мітка блоку, яку промпт додає до тексту; у відповідь вона пролазить — і поїхала б в озвучку. */
const BLOCK_LABEL = /^[ \t]*\[Block \d+\][ \t]*\n?/gim;

export class ScriptReviewReply {
  static readonly SCRIPT_OPEN = SCRIPT_OPEN;

  static readonly SCRIPT_CLOSE = SCRIPT_CLOSE;

  /** `null` — у відповіді немає ні оцінки, ні жодного зауваження: показувати нічого. */
  static parse(text: string): Omit<ScriptReview, "at" | "model"> | null {
    const raw = lastJsonObject(text);
    if (!raw) return null;
    const score = ScriptReviewReply.score(raw.score);
    const issues = ScriptReviewReply.issues(raw.issues);
    if (score === null && issues.length === 0) return null;
    return {
      score,
      verdict: typeof raw.verdict === "string" ? raw.verdict.trim() : "",
      strengths: ScriptReviewReply.strings(raw.strengths).slice(0, STRENGTHS_MAX),
      issues,
    };
  }

  /**
   * Виправлений текст — між мітками. Без закривальної мітки (обрив на ліміті)
   * це недописаний сценарій, а не новий: такого не беремо.
   */
  static script(text: string): string | null {
    const open = text.lastIndexOf(SCRIPT_OPEN);
    if (open < 0) return null;
    const close = text.indexOf(SCRIPT_CLOSE, open + SCRIPT_OPEN.length);
    if (close < 0) return null;
    const body = text
      .slice(open + SCRIPT_OPEN.length, close)
      .replace(/\r\n?/g, "\n")
      .replace(BLOCK_LABEL, "")
      .trim();
    return body || null;
  }

  /** Номери вибраних зауважень: лише ті, що є в оцінці, без повторів, по порядку. */
  static picked(raw: unknown, review: Pick<ScriptReview, "issues">): number[] {
    if (!Array.isArray(raw)) return [];
    const valid = raw.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < review.issues.length);
    return [...new Set(valid)].sort((a, b) => a - b);
  }

  private static score(value: unknown): number | null {
    const n = typeof value === "string" ? Number.parseFloat(value) : value;
    if (typeof n !== "number" || !Number.isFinite(n)) return null;
    return Math.round(Math.min(10, Math.max(1, n)) * 10) / 10;
  }

  private static issues(value: unknown): ScriptIssue[] {
    if (!Array.isArray(value)) return [];
    return value
      .flatMap((raw): ScriptIssue[] => {
        if (!raw || typeof raw !== "object") return [];
        const x = raw as Record<string, unknown>;
        const title = typeof x.title === "string" ? x.title.trim() : "";
        const detail = typeof x.detail === "string" ? x.detail.trim() : "";
        if (!title && !detail) return [];
        const block = typeof x.block === "number" && Number.isInteger(x.block) && x.block > 0 ? x.block : null;
        return [{ title: title || detail, detail, quote: typeof x.quote === "string" ? x.quote.trim() : "", block }];
      })
      .slice(0, ISSUES_MAX);
  }

  private static strings(value: unknown): string[] {
    return Array.isArray(value)
      ? value.filter((s): s is string => typeof s === "string" && s.trim().length > 0).map((s) => s.trim())
      : [];
  }
}
