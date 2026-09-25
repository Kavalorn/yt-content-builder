import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { browserPath, closeBrowser, renderPage, RenderError } from "./browser";

/**
 * Справжній безголовий браузер — на сторінках тестового сервера.
 *
 * Сервер тут свій, на 127.0.0.1, тож і перевірку адрес тести підставляють
 * свою: «своя» адреса дозволена, друга локальна (127.0.0.2) — ні, як була б
 * заборонена будь-яка локальна для справжньої сторінки. Лічильник звернень до
 * другої адреси показує, чи дійшов туди бодай один запит — зі скрипту, з кадру
 * чи з переадресації.
 *
 * Немає на машині ні Chrome, ні Edge — перевірки пропускаються: рендер тоді
 * просто недоступний, і це видно з відмови в інших тестах.
 */

const has = browserPath() !== null;
const PARAGRAPH = "Текст, який малює JavaScript уже після завантаження сторінки. ";

let own: http.Server;
let other: http.Server;
let base = "";
let foreign = "";
let secretHits = 0;

const listen = (server: http.Server, host: string) =>
  new Promise<string>((resolve) =>
    server.listen(0, host, () => resolve(`http://${host}:${(server.address() as AddressInfo).port}`)),
  );

beforeAll(async () => {
  other = http.createServer((_req, res) => {
    secretHits += 1;
    res.end("секрет локальної мережі");
  });
  foreign = await listen(other, "127.0.0.2");

  own = http.createServer((req, res) => {
    const html = (body: string) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><html><head><title>Оболонка</title></head><body>${body}</body></html>`);
    };
    if (req.url === "/shell") {
      return html(`<div id="root"></div><script>
        setTimeout(() => { document.getElementById("root").innerText = ${JSON.stringify(PARAGRAPH.repeat(6))}; }, 300);
      </script>`);
    }
    if (req.url === "/framed") return html(`<iframe src="/inner"></iframe>`);
    if (req.url === "/inner") return html(`<article><p>${"Стаття всередині кадру. ".repeat(20)}</p></article>`);
    if (req.url === "/sneaky") {
      return html(`<p>${"Звичайний текст сторінки. ".repeat(12)}</p>
        <iframe src="${foreign}/frame"></iframe>
        <script src="${foreign}/script.js"></script>
        <script>fetch("${foreign}/api").catch(() => {});</script>`);
    }
    if (req.url === "/redirect") {
      res.writeHead(302, { location: `${foreign}/after-redirect` });
      return res.end();
    }
    res.writeHead(404);
    res.end("нема");
  });
  base = await listen(own, "127.0.0.1");
  process.env.YCB_NO_BROWSER = "";
});

afterAll(async () => {
  process.env.YCB_NO_BROWSER = "1";
  await closeBrowser();
  own?.close();
  other?.close();
});

/** Своя адреса — можна, решта локального — ні. */
const guard = async (url: string) => (url.startsWith(base) ? null : "адреса веде в локальну мережу — такого не читаю");

describe.skipIf(!has)("браузер для сторінок, які малює JavaScript", () => {
  it("текст, який дописав скрипт, — після завантаження", async () => {
    const page = await renderPage(`${base}/shell`, { guard });
    expect(page.title).toBe("Оболонка");
    expect(page.text).toContain("Текст, який малює JavaScript");
    expect(page.text.length).toBeGreaterThan(300);
  }, 60_000);

  it("стаття у вкладеному кадрі — теж текст сторінки, а розмітка — кадру з текстом", async () => {
    const page = await renderPage(`${base}/framed`, { guard });
    expect(page.text).toContain("Стаття всередині кадру");
    expect(page.html).toContain("<article>");
  }, 60_000);

  it("скрипти, кадри й запити сторінки до локальної мережі не доходять", async () => {
    secretHits = 0;
    const page = await renderPage(`${base}/sneaky`, { guard });
    expect(page.text).toContain("Звичайний текст сторінки");
    expect(secretHits).toBe(0);
  }, 60_000);

  it("переадресація в локальну мережу — відмова, і туди не пішло нічого", async () => {
    secretHits = 0;
    await expect(renderPage(`${base}/redirect`, { guard })).rejects.toThrow(/локальну мережу/);
    expect(secretHits).toBe(0);
  }, 60_000);

  it("типова перевірка не пускає в локальну мережу навіть першу сторінку", async () => {
    await expect(renderPage(`${base}/shell`)).rejects.toBeInstanceOf(RenderError);
  });
});
