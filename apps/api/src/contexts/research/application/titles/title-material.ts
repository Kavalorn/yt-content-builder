import { Injectable } from "@nestjs/common";
import type { TitleIdeasRef } from "@ycb/contracts";
import { TitleIdeaRules, type ReadRef, type RefLine, type ResearchText, type TitleBasis } from "../../domain/titles/ideas";
import { ReferenceReader } from "./reference.reader";

/** Те, що зараз у формі нового відео, — сирим тілом запиту. */
export type TitleMaterialInput = {
  title?: unknown;
  description?: unknown;
  /** Рядки поля «Референси» — масивом або одним текстом. */
  refs?: unknown;
  /** Текст озвучки, коли його принесли готовим. */
  script?: unknown;
  /** Звіт дослідження з форми: `{ name, text }`. */
  research?: unknown;
  /** `true` — показати моделі референси цілком, а не уривками. */
  full?: unknown;
};

export type TitleFields = {
  title: string;
  description: string;
  script: string;
  research: ResearchText | null;
  refs: RefLine[];
  fullRefs: boolean;
};

export type TitleMaterial = TitleFields & { sources: ReadRef[]; basis: TitleBasis };

export const text = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");

export const lines = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : typeof value === "string" ? value.split(/\r?\n/) : [];

/** Двогодинне відео — це вже не ролик; більше в промпт не пишемо. */
const TARGET_MAX_SEC = 2 * 3600;

/**
 * Матеріал відео, з якого працюють обидві кнопки біля назви — «10 назв» і
 * оцінка назви: готовий текст, звіт дослідження, прочитані референси. Одне
 * місце — щоб оцінка бачила рівно те, з чого назви складались.
 */
@Injectable()
export class TitleMaterialReader {
  constructor(private readonly references: ReferenceReader) {}

  static fields(input: TitleMaterialInput): TitleFields {
    return {
      title: text(input.title, 300),
      description: text(input.description, 4000),
      script: text(input.script, 200_000),
      research: TitleMaterialReader.research(input.research),
      refs: TitleIdeaRules.refLines(lines(input.refs)),
      fullRefs: input.full === true,
    };
  }

  async read(fields: TitleFields): Promise<TitleMaterial> {
    // Готовий текст точніший за будь-які джерела: відео вже написане.
    const sources = fields.script ? [] : await Promise.all(fields.refs.map((line) => this.references.read(line)));
    return { ...fields, sources, basis: TitleMaterialReader.basisOf(fields, sources) };
  }

  /** Скільки секунд озвучки треба наповнити; `null` — не сказали або нісенітниця. */
  static target(raw: unknown): number | null {
    const sec = Number(raw);
    return Number.isFinite(sec) && sec > 0 ? Math.min(Math.round(sec), TARGET_MAX_SEC) : null;
  }

  /** Лише рядки з посиланнями: рядки-примітки статусу не мають. */
  static refStatus(sources: ReadRef[]): TitleIdeasRef[] {
    return sources.flatMap((r): TitleIdeasRef[] =>
      r.url ? [{ url: r.url, read: !r.failed, headline: r.headline, why: r.failed }] : [],
    );
  }

  /** Готовий текст точніший за все; звіт — за референси: його принесли саме до цього відео. */
  private static basisOf(fields: TitleFields, sources: ReadRef[]): TitleBasis {
    if (fields.script) return "script";
    if (fields.research) return "research";
    return sources.some(TitleIdeaRules.refUseful) ? "refs" : "title";
  }

  private static research(raw: unknown): ResearchText | null {
    if (!raw || typeof raw !== "object") return null;
    const { name, text: body } = raw as { name?: unknown; text?: unknown };
    const value = text(body, 500_000);
    return value ? { name: text(name, 200) || "дослідження", text: value } : null;
  }
}
