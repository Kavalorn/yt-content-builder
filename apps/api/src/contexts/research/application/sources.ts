import { readArticle, readVideo, youtubeId } from "../infrastructure/news/article";

/**
 * Текст джерела за посиланням — для тих, кому він потрібен цілком: сценарію.
 *
 * Читач той самий, що й у змісту новин і назв: лише публічні адреси, README
 * замість дерева файлів GitHub, обговорення Hacker News, анотація замість PDF
 * arXiv, а сторінку, яку малює JavaScript, відкриває браузер. Відео YouTube —
 * назва, автор і опис: сторінку плеєра звичайним читачем не прочитати.
 */

export type SourceText = {
  /** Де текст насправді: після переадресацій, у Techmeme — сама стаття. */
  url: string;
  title: string | null;
  text: string;
  /** Як прочитано — для журналу й звіту. */
  via: "page" | "browser" | "readme" | "thread" | "video";
};

export async function readSource(url: string, signal?: AbortSignal): Promise<SourceText> {
  const id = youtubeId(url);
  if (id) {
    const video = await readVideo(id, signal);
    const text = [
      `YouTube video: ${video.title}`,
      video.author ? `Channel: ${video.author}` : "",
      video.about ? `Description: ${video.about}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    return { url, title: video.title, text, via: "video" };
  }

  const article = await readArticle(url, signal);
  return {
    url: article.url,
    title: article.title ?? null,
    text: article.text,
    via: article.rendered ? "browser" : article.kind === "page" ? "page" : article.kind,
  };
}
