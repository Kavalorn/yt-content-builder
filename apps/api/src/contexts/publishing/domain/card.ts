import { PRIVACIES, type Privacy } from "@ycb/contracts";
import { AbTestRules } from "./ab-test";
import { Description } from "./description";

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
/** Поруч із головною назвою тест YouTube бере ще дві. */
export const TITLE_TEST_MAX = AbTestRules.MAX_VARIANTS - 1;

export type Card = {
  title: string;
  description: string;
  tags: string[];
  privacy: Privacy;
  /** ISO-час відкладеної публікації або `null`. */
  publishAt: string | null;
  categoryId: string;
  madeForKids: boolean;
  /** Увімкнути монетизацію. API її не вмикає — після вивантаження крок веде в Studio. */
  monetize: boolean;
  /** Назви B і C для A/B-тесту — під своїми мініатюрами; порожня — «як у A». */
  titleTest: string[];
};

export type CardInput = {
  title?: unknown;
  description?: unknown;
  tags?: unknown;
  privacy?: unknown;
  publishAt?: unknown;
  categoryId?: unknown;
  madeForKids?: unknown;
  monetize?: unknown;
  titleTest?: unknown;
};

export type CardCheck = { ok: true; value: Card } | { ok: false; error: string };

/**
 * Картка відео — останнє, що люди бачать перед каналом. Перевіряємо в себе:
 * дізнатись про задовгу назву після шістдесяти мегабайтів було б знущанням.
 */
export class CardRules {
  static problems(card: Card): string[] {
    const problems: string[] = [];
    if (!card.title.trim()) problems.push("порожня назва");
    if (card.title.length > TITLE_MAX) problems.push(`назва довша за ${TITLE_MAX} символів`);
    // YouTube відхиляє кутові дужки сам — це не наша примха.
    if (/[<>]/.test(card.title)) problems.push("у назві є < або > — YouTube їх не приймає");
    if (card.description.length > DESCRIPTION_MAX) problems.push(`опис довший за ${DESCRIPTION_MAX} символів`);
    if (/[<>]/.test(card.description)) problems.push("в описі є < або > — YouTube їх не приймає");
    if (card.tags.join(",").length > TAGS_MAX_CHARS) problems.push(`теги разом довші за ${TAGS_MAX_CHARS} символів`);
    if (card.publishAt) {
      const at = Date.parse(card.publishAt);
      if (Number.isNaN(at)) problems.push("час публікації не читається");
      else if (at <= Date.now()) problems.push("час публікації вже минув");
    }
    if (!card.categoryId.trim()) problems.push("не обрано категорію");
    return problems;
  }

  /** Форма → картка. `contact` — пошта каналу задачі: блок має бути в кожному відео каналу. */
  static sanitize(raw: CardInput, base: Card, contact: string | null): CardCheck {
    const next: Card = { ...base };

    if (raw.title !== undefined) {
      if (typeof raw.title !== "string") return { ok: false, error: "назва має бути рядком" };
      next.title = raw.title.trim();
    }
    if (raw.description !== undefined) {
      if (typeof raw.description !== "string") return { ok: false, error: "опис має бути рядком" };
      next.description = Description.withContact(raw.description, contact);
    }
    if (raw.tags !== undefined) {
      const tags = CardRules.tagsOf(raw.tags);
      if (!tags) return { ok: false, error: "теги мають бути списком" };
      next.tags = tags;
    }
    if (raw.privacy !== undefined) {
      if (!PRIVACIES.includes(raw.privacy as Privacy)) {
        return { ok: false, error: `приватність має бути однією з: ${PRIVACIES.join(", ")}` };
      }
      next.privacy = raw.privacy as Privacy;
    }
    if (raw.publishAt !== undefined) {
      const at = CardRules.publishAtOf(raw.publishAt);
      if (at !== null && typeof at === "object") return { ok: false, error: at.error };
      next.publishAt = at;
    }
    if (raw.categoryId !== undefined) {
      if (typeof raw.categoryId !== "string" || !/^\d+$/.test(raw.categoryId)) {
        return { ok: false, error: "категорія — це число" };
      }
      next.categoryId = raw.categoryId;
    }
    if (raw.madeForKids !== undefined) next.madeForKids = Boolean(raw.madeForKids);
    if (raw.monetize !== undefined) next.monetize = Boolean(raw.monetize);
    if (raw.titleTest !== undefined) {
      const titles = CardRules.titleTestOf(raw.titleTest);
      if (typeof titles === "string") return { ok: false, error: titles };
      next.titleTest = titles;
    }

    const problems = CardRules.problems(next);
    return problems.length ? { ok: false, error: problems.join("; ") } : { ok: true, value: next };
  }

  /** Людина пише через кому, а API хоче список. */
  static splitTags(raw: string): string[] {
    return raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }

  /**
   * Назви B і C з ідей моделі — лише під наявні мініатюри тесту, відмінні від
   * головної, і лише коли людина ще нічого не вписала.
   */
  static titleTestFromIdeas(card: Card, ideas: string[], slots: number): string[] {
    if (card.titleTest.some((t) => t.trim())) return card.titleTest;
    const main = card.title.trim().toLowerCase();
    return ideas.filter((idea) => idea.trim().toLowerCase() !== main).slice(0, Math.min(slots, TITLE_TEST_MAX));
  }

  /** Назва належить картинці: прибрали мініатюру — зсунулась і її назва. */
  static titlesFollow(before: string[], after: string[], titles: string[]): string[] {
    const moved = after.map((file) => titles[before.indexOf(file)] ?? "");
    while (moved.length && !moved[moved.length - 1]) moved.pop();
    return moved;
  }

  private static tagsOf(raw: unknown): string[] | null {
    if (typeof raw === "string") return CardRules.splitTags(raw);
    if (!Array.isArray(raw)) return null;
    return raw
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim())
      .filter(Boolean);
  }

  private static publishAtOf(raw: unknown): string | null | { error: string } {
    if (raw === null || raw === "") return null;
    if (typeof raw !== "string") return { error: "час публікації має бути рядком" };
    const at = Date.parse(raw);
    return Number.isNaN(at) ? { error: "час публікації не читається" } : new Date(at).toISOString();
  }

  /** Порожній рядок — «як у A» і тримає місце; порожні в кінці відкидаються. */
  private static titleTestOf(raw: unknown): string[] | string {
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
    if (titles.length > TITLE_TEST_MAX) return `поруч із головною тест бере не більше ${TITLE_TEST_MAX} назв`;
    return titles;
  }
}
