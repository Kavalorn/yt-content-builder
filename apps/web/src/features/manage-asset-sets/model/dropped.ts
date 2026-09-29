/**
 * Що кинули в поле файлів: файли з диска або картинку зі сторінки в браузері.
 *
 * Картинка зі сторінки приходить не файлом, а адресою: `<img>` у `text/html`
 * і посиланням у `text/uri-list`. Спершу — `<img>`: картинка всередині
 * посилання (як у пошуку картинок) дає в `uri-list` адресу сторінки, а не її.
 * Читати все треба одразу в обробнику `drop` — після нього браузер дані
 * перетягування вже не віддає.
 */
export type Dropped = { files: File[] } | { url: string; name: string } | null;

const WEB = /^(https?:|data:image\/)/i;

export function readDrop(data: DataTransfer): Dropped {
  const files = [...data.files];
  if (files.length) return { files };

  const html = data.getData("text/html");
  const img = html ? new DOMParser().parseFromString(html, "text/html").querySelector("img") : null;
  const src = img?.getAttribute("src")?.trim() ?? "";
  const name = (img?.getAttribute("alt") || img?.getAttribute("title") || "").trim();
  if (WEB.test(src)) return { url: src, name };

  const link = [...data.getData("text/uri-list").split(/\r?\n/), data.getData("text/plain")]
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith("#") && WEB.test(line));
  return link ? { url: link, name } : null;
}

const EXT: Record<string, string> = {
  "image/svg+xml": ".svg",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

/** `data:`-картинку (так віддають мініатюри пошуку) браузер розбирає сам — серверу її не шлють. */
export async function dataUrlFile(url: string, name: string): Promise<File> {
  const blob = await (await fetch(url)).blob();
  // Підпис стає ім'ям файлу: без того, чого не терпить Windows, і не довгий.
  const stem = name
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 60)
    .replace(/^[.\s]+|[.\s]+$/g, "");
  return new File([blob], `${stem || "image"}${EXT[blob.type] ?? ""}`, { type: blob.type });
}
