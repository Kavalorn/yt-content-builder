import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { browserPath } from "./browser";
import { run } from "./process";

const TIMEOUT_MS = 30_000;
/** Знак займає стільки кадру — з полями, щоб модель бачила його цілим. */
const FILL = 0.8;

/**
 * SVG → PNG безголовим браузером.
 *
 * Моделі картинок SVG не беруть, а ffmpeg на цій машині його не читає. Браузер
 * тут уже є (Chrome чи Edge — ним читаються сторінки, які малює JavaScript), і
 * SVG він малює саме так, як його побачить Remotion: той теж браузер.
 *
 * Профіль тимчасовий — інакше запуск передав би сторінку вже відкритому
 * браузерові людини, і знімка не було б. SVG іде в сторінку вбудованим, без
 * адрес: мережа тут не потрібна зовсім.
 */
export async function svgToPng(
  svg: string,
  out: string,
  opts: { size: number; background: string; signal?: AbortSignal },
): Promise<void> {
  if (process.env.YCB_NO_BROWSER === "1") throw new Error("браузер тут вимкнено (YCB_NO_BROWSER)");
  const exe = browserPath();
  if (!exe) throw new Error("на машині немає ні Chrome, ні Edge — SVG нема чим перетворити на PNG");

  const inner = Math.round(opts.size * FILL);
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  const html =
    `<!doctype html><html><body style="margin:0;width:${opts.size}px;height:${opts.size}px;` +
    `background:${opts.background};display:grid;place-items:center;overflow:hidden">` +
    `<img src="${src}" style="width:${inner}px;height:${inner}px;object-fit:contain"></body></html>`;

  const dir = await mkdtemp(path.join(os.tmpdir(), "ycb-raster-"));
  try {
    const page = path.join(dir, "page.html");
    await writeFile(page, html, "utf8");
    await rm(out, { force: true });
    const result = await run(
      exe,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--disable-background-networking",
        "--mute-audio",
        `--user-data-dir=${path.join(dir, "profile")}`,
        `--window-size=${opts.size},${opts.size}`,
        `--screenshot=${out}`,
        pathToFileURL(page).href,
      ],
      { timeoutMs: TIMEOUT_MS, signal: opts.signal },
    );
    const made = await stat(out).catch(() => null);
    if (!made?.size) throw new Error(`браузер не зняв PNG (код ${result.code}): ${result.stderr.slice(-300)}`);
  } finally {
    // Браузер відпускає файли профілю не одразу.
    await rm(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 }).catch(() => {});
  }
}
