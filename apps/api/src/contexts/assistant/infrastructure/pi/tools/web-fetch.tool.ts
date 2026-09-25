import { renderPage } from "../../../../../platform/browser";
import type { Pi } from "../pi.runtime";
import { HtmlPage } from "./html-page";

const PAGE_MAX_CHARS = 400_000;
const FETCH_TIMEOUT_MS = 45_000;
/** Менше тексту на HTML-сторінці — її малює JavaScript. */
const MIN_PAGE_TEXT = 200;

type ToolResult = { content: { type: "text"; text: string }[]; details: Record<string, unknown> };

/**
 * `WebFetch` для pi: вебу в самому pi немає. Сторінку, яку малює JavaScript,
 * відкриває браузер; не допоміг — інструмент відповідає помилкою, щоб модель
 * не вигадувала, а крок не рахував джерело прочитаним.
 */
export class WebFetchTool {
  static create(pi: Pi): unknown {
    const { Type } = pi.ai;
    return {
      name: "WebFetch",
      label: "WebFetch",
      description: "Fetch a web page and return its text content. Use it to read the sources you were given.",
      parameters: Type.Object({
        url: Type.String({ description: "Absolute http(s) URL of the page to read" }),
      }),
      execute: (_id: string, params: { url: string }, signal: AbortSignal) =>
        WebFetchTool.fetch(String(params.url ?? "").trim(), signal),
    };
  }

  private static async fetch(url: string, signal: AbortSignal): Promise<ToolResult> {
    if (!/^https?:\/\//i.test(url)) throw new Error(`не схоже на адресу сторінки: ${url}`);

    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.any([signal, AbortSignal.timeout(FETCH_TIMEOUT_MS)]),
      headers: { "user-agent": "yt-content-builder/1.0 (+pi WebFetch)" },
    });
    if (!res.ok) throw new Error(`сторінка відповіла ${res.status}: ${url}`);

    const body = await res.text();
    const isHtml = (res.headers.get("content-type") ?? "").includes("html");
    const text = isHtml ? HtmlPage.text(body) : body;

    if (isHtml && text.length < MIN_PAGE_TEXT) return WebFetchTool.render(res.url || url, url, body, text, signal);

    const cut = text.slice(0, PAGE_MAX_CHARS);
    return {
      content: [{ type: "text", text: cut || "(порожня сторінка)" }],
      details: { url, bytes: body.length, truncated: cut.length < text.length },
    };
  }

  private static async render(
    target: string,
    url: string,
    html: string,
    text: string,
    signal: AbortSignal,
  ): Promise<ToolResult> {
    let why: string;
    try {
      const shown = await renderPage(target, { signal });
      const rendered = shown.text.trim();
      if (rendered.length >= MIN_PAGE_TEXT) {
        const full = [shown.title, rendered].filter(Boolean).join("\n\n");
        const cut = full.slice(0, PAGE_MAX_CHARS);
        return {
          content: [{ type: "text", text: cut }],
          details: { url, rendered: true, truncated: cut.length < full.length },
        };
      }
      why = "і в браузері на ній майже немає тексту";
    } catch (error) {
      if (signal.aborted) throw error;
      why = `відкрити в браузері не вийшло: ${error instanceof Error ? error.message : String(error)}`;
    }

    const about = HtmlPage.metaDescription(html);
    throw new Error(
      [
        `сторінку не прочитано: на ній майже немає тексту (${text.length} знаків) — її малює JavaScript; ${why}: ${url}`,
        text ? `Усе, що є на сторінці: ${text}` : "",
        about ? `Опис у метатегу: ${about}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }
}
