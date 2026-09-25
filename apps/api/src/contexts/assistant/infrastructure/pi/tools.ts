import type { ToolKit } from "../../domain/ports/model-engine.port";
import type { Pi } from "./runtime";
import { importEsm } from "../../../../platform/esm";
import { renderPage } from "../../../../platform/browser";

/**
 * Інструменти, які отримує модель під pi.
 *
 * Читати, писати, правити, шукати й запускати вміє сам pi — його інструменти
 * взяті як є, разом із пісочницею по робочій теці, обрізанням виводу й
 * діффами. Дописаний тут лише `WebFetch`: вебу в pi немає зовсім (у CLI він
 * приходить окремим пакетом-розширенням), а крокові «сценарій» без нього нема
 * з чого писати.
 *
 * Набір перелічений явно, а не знайдений у `~/.pi`: сервер працює ночами, і
 * те, чим він озброює модель, не має залежати від того, що хтось поставив собі
 * в профіль. Виклик `claude` тут не дарма йде зі `--strict-mcp-config`.
 */

type Tool = unknown;

/** Скільки тексту сторінки віддавати моделі: далі йде вже не стаття. */
const PAGE_LIMIT = 400_000;
const FETCH_TIMEOUT_MS = 45_000;

/**
 * Менше тексту на HTML-сторінці — її малює JavaScript.
 *
 * Такий сайт відповідає 200 і віддає оболонку: заголовок вкладки й порожній
 * `<div id="root">`. Так було з mimo.xiaomi.com: модель тричі отримала
 * «MiMo-V2.6 | Xiaomi» як успіх і написала в звіті «404». Тепер таку сторінку
 * відкриває браузер (`platform/browser`), а якщо й він не дав тексту —
 * інструмент відповідає помилкою, щоб модель не вигадувала, а крок не рахував
 * джерело прочитаним.
 */
const MIN_PAGE_TEXT = 200;

/** Опис сторінки з метатегу — те єдине, що лишається від оболонки JavaScript. */
function metaDescription(html: string): string | null {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (!/\b(?:name|property)\s*=\s*["']?(?:og:)?description["'\s>]/i.test(tag)) continue;
    const content = /\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i.exec(tag);
    const value = (content?.[1] ?? content?.[2] ?? "").trim();
    if (value) return value;
  }
  return null;
}

/** Сторінка без розмітки: моделі потрібні слова, а не верстка. */
export function pageText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|section|article|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function webFetchTool(pi: Pi): Promise<Tool> {
  const { Type } = pi.ai;

  return {
    name: "WebFetch",
    label: "WebFetch",
    description:
      "Fetch a web page and return its text content. Use it to read the sources you were given.",
    parameters: Type.Object({
      url: Type.String({ description: "Absolute http(s) URL of the page to read" }),
    }),
    execute: async (_id: string, params: { url: string }, signal: AbortSignal) => {
      const url = String(params.url ?? "").trim();
      if (!/^https?:\/\//i.test(url)) throw new Error(`не схоже на адресу сторінки: ${url}`);

      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.any([signal, AbortSignal.timeout(FETCH_TIMEOUT_MS)]),
        headers: { "user-agent": "yt-content-builder/1.0 (+pi WebFetch)" },
      });
      if (!res.ok) throw new Error(`сторінка відповіла ${res.status}: ${url}`);

      const body = await res.text();
      const type = res.headers.get("content-type") ?? "";
      const html = type.includes("html");
      const text = html ? pageText(body) : body;
      if (html && text.length < MIN_PAGE_TEXT) {
        // Оболонка, яку малює JavaScript: той самий вміст — очима браузера.
        let why: string;
        try {
          const shown = await renderPage(res.url || url, { signal });
          const got = shown.text.trim();
          if (got.length >= MIN_PAGE_TEXT) {
            const full = [shown.title, got].filter(Boolean).join("\n\n");
            const cut = full.slice(0, PAGE_LIMIT);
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
        // Помилка, а не порожній успіх: модель має знати, що сторінку не
        // прочитано, а крок — не рахувати її серед прочитаних.
        const about = metaDescription(body);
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
      const cut = text.slice(0, PAGE_LIMIT);
      return {
        content: [{ type: "text", text: cut || "(порожня сторінка)" }],
        details: { url, bytes: body.length, truncated: cut.length < text.length },
      };
    },
  };
}

/**
 * Зібрати набір під те, що потрібно цьому викликові.
 *
 * `read-only` — подивитись на файли й кадри; `coding` — повний набір, яким
 * пишуть композицію. Веб додається окремо: він потрібен рівно одному кроку.
 */
export async function toolsFor(pi: Pi, kit: ToolKit, cwd: string, web: boolean): Promise<Tool[]> {
  if (kit === "none" && !web) return [];

  const ca = await importEsm<typeof import("@earendil-works/pi-coding-agent")>(
    "@earendil-works/pi-coding-agent",
  );

  const tools: Tool[] = [];
  if (kit === "read-only") {
    tools.push(...ca.createReadOnlyTools(cwd));
  } else if (kit === "coding") {
    // Готовий набір pi — це read, bash, edit, write; пошук до нього треба
    // додати руками, а без нього модель шукає файли оболонкою й витрачає ходи.
    // `powershell` не беремо: одна оболонка на всі команди — це те, як написані
    // промпти, і те, як працює друга половина конвеєра.
    tools.push(
      ...ca.createCodingTools(cwd),
      ca.createGrepTool(cwd),
      ca.createFindTool(cwd),
      ca.createLsTool(cwd),
    );
  }
  if (web) tools.push(await webFetchTool(pi));
  return tools;
}
