import type { TextKind } from "../../domain/news/summary";

export type Article = {
  /** Пост людини сайт не віддає: його текст складає `PostSummary`. */
  kind: Exclude<TextKind, "post">;
  /** Звідки текст насправді: у Techmeme це стаття, а не сторінка агрегатора. */
  url: string;
  text: string;
  title?: string | null;
  /** Текст узято з браузера: без JavaScript сторінка була порожньою оболонкою. */
  rendered?: boolean;
};

/** Статтю не прочитано: пояснення для людини, а не трасування. */
export class ArticleError extends Error {
  override name = "ArticleError";
}
