import type { ToolKit } from "../../domain/ports/model-engine.port";
import type { Pi } from "./runtime";
import { importEsm } from "../../../../platform/esm";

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
      const text = type.includes("html") ? pageText(body) : body;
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
