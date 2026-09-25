import type { TextKind } from "../../domain/news/summary";
import { isPrivateAddress, publicUrlProblem } from "../../../../platform/net-guard";
import { renderPage } from "../../../../platform/browser";

/**
 * Текст новини — щоб модель могла сказати, про що вона.
 *
 * Сторінку скачує сервер, а не модель. Так текст однаково приходить до будь-якої
 * моделі — і до Claude по підписці, і до безкоштовної з OpenRouter, у якої
 * інструментів може не бути зовсім, — а модель не отримує ні мережі, ні диска.
 *
 * Розбір HTML — регулярними виразами, без пакета. Тут не потрібне дерево
 * документа: досить прибрати меню, скрипти й підвали та взяти текст основної
 * частини. Решту шуму модель відсіє сама — від неї просять кілька рядків, а
 * не дослівний переказ.
 *
 * Кілька джерел читаються не сторінкою, бо сторінка там не про те:
 *
 * - Techmeme посилається сам на себе — на сторінку дня з сотнею заголовків.
 *   Стаття — перше посилання в його кластері, а поруч та сама новина в інших
 *   виданнях. Якщо перше видання не віддає статтю (Reuters, Bloomberg), беремо
 *   наступне.
 * - GitHub: про репозиторій розповідає README, а не сторінка з деревом файлів.
 * - Hacker News і Lobsters: у «Ask HN» чи «What are you doing this weekend?»
 *   статті немає — зміст там у пості й коментарях.
 */

export type Article = {
  kind: TextKind;
  /** Звідки текст насправді: у Techmeme це стаття, а не сторінка агрегатора. */
  url: string;
  text: string;
  /** Заголовок сторінки — коли його видно в розмітці. */
  title?: string | null;
  /** Текст узято з браузера: без JavaScript сторінка була порожньою оболонкою. */
  rendered?: boolean;
};

/** Статтю не прочитано: пояснення для людини, а не трасування. */
export class ArticleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArticleError";
  }
}

/** Як браузер: частина сайтів віддає порожню сторінку всьому, що на нього не схоже. */
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/122.0 Safari/537.36";

/** Скільки чекати одну сторінку. Людина чекає відповіді біля кнопки. */
const TIMEOUT_MS = 15_000;

/** Більше за це — вже не стаття, а застосунок чи архів. */
const MAX_BYTES = 3_000_000;

const MAX_REDIRECTS = 5;

/** Менше тексту на сторінці — її малює JavaScript або вона за пейволом. */
const MIN_TEXT = 300;

/** Скільки видань із кластера Techmeme пробувати, поки якесь не віддасть статтю. */
const TECHMEME_TRIES = 3;

/** Скільки верхніх коментарів обговорення віддавати. */
const THREAD_COMMENTS = 12;

// ── адреса ──────────────────────────────────────────────────────────────────

/**
 * Приватна адреса — локальна мережа, сама машина, службові діапазони. Правило
 * спільне з браузером, який відкриває сторінки з JavaScript, і живе в платформі.
 */
export { isPrivateAddress };

/** Адреса, яку можна читати: http(s) і назовні, а не в себе вдома. */
async function assertPublic(raw: string): Promise<URL> {
  const problem = await publicUrlProblem(raw);
  if (problem) throw new ArticleError(problem);
  return new URL(raw);
}

// ── завантаження ────────────────────────────────────────────────────────────

type Fetched = { url: string; status: number; type: string; bytes: Uint8Array };

/** Тіло не довше за межу: решта просто не читається. */
async function readBody(res: Response): Promise<Uint8Array> {
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
    if (size >= MAX_BYTES) {
      await reader.cancel().catch(() => {});
      break;
    }
  }

  const out = new Uint8Array(Math.min(size, MAX_BYTES));
  let at = 0;
  for (const chunk of chunks) {
    const part = chunk.subarray(0, out.length - at);
    out.set(part, at);
    at += part.length;
    if (at >= out.length) break;
  }
  return out;
}

/**
 * GET із перевіркою кожного кроку переадресації.
 *
 * Переадресацій не довіряємо `fetch`: публічна адреса може відповісти «302 на
 * 127.0.0.1», і тоді перевірка першої адреси нічого б не дала.
 */
async function get(
  raw: string,
  signal: AbortSignal | undefined,
  headers: Record<string, string> = {},
): Promise<Fetched> {
  let current = raw;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const url = await assertPublic(current);
    const timeout = AbortSignal.timeout(TIMEOUT_MS);

    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        headers: {
          "user-agent": UA,
          accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5",
          "accept-language": "en-US,en;q=0.9,uk;q=0.8",
          ...headers,
        },
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ArticleError(
        timeout.aborted ? `${url.hostname} не відповів за ${TIMEOUT_MS / 1000} с` : `${url.hostname} недоступний`,
      );
    }

    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      await res.body?.cancel().catch(() => {});
      current = new URL(location, url).toString();
      continue;
    }

    // Тіло відмови не потрібне, але непрочитане тримало б з'єднання.
    if (!res.ok) await res.body?.cancel().catch(() => {});
    return {
      url: url.toString(),
      status: res.status,
      type: res.headers.get("content-type") ?? "",
      bytes: res.ok ? await readBody(res) : new Uint8Array(),
    };
  }
  throw new ArticleError("забагато переадресацій");
}

/**
 * Байти — у текст за кодуванням сторінки.
 *
 * `res.text()` читає все як UTF-8, і сторінка у windows-1251 перетворилась би
 * на знаки питання. Кодування — із заголовка, а якщо там немає, то з
 * `<meta charset>` на початку сторінки.
 */
function decode(bytes: Uint8Array, type: string): string {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
  const label =
    /charset=["']?([\w-]+)/i.exec(type)?.[1] ??
    /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(head)?.[1] ??
    "utf-8";
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

/** Відмова сайту — словами. */
function refused(page: Fetched): ArticleError {
  const host = new URL(page.url).hostname;
  if (page.status === 401 || page.status === 403) {
    return new ArticleError(`${host} не віддає статтю ботам (${page.status})`);
  }
  if (page.status === 404) return new ArticleError(`${host}: сторінки вже немає (404)`);
  if (page.status === 429) return new ArticleError(`${host} просить зачекати (429)`);
  return new ArticleError(`${host} відповів ${page.status}`);
}

// ── HTML у текст ────────────────────────────────────────────────────────────

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ensp: " ",
  emsp: " ",
  thinsp: " ",
  shy: "",
  zwj: "",
  zwnj: "",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  laquo: "«",
  raquo: "»",
  lsquo: "‘",
  rsquo: "’",
  sbquo: "‚",
  ldquo: "“",
  rdquo: "”",
  bdquo: "„",
  bull: "•",
  middot: "·",
  copy: "©",
  reg: "®",
  trade: "™",
  times: "×",
  deg: "°",
  euro: "€",
  pound: "£",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (all, body: string) => {
    if (body.startsWith("#")) {
      const code = /^#x/i.test(body) ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
    }
    return NAMED[body.toLowerCase()] ?? all;
  });
}

/** Те, що статтею не буває ніколи: код, меню, підвали, форми, медіа. */
const NOISE = [
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "canvas",
  "iframe",
  "object",
  "video",
  "audio",
  "picture",
  "figure",
  "nav",
  "header",
  "footer",
  "aside",
  "form",
  "button",
  "select",
  "dialog",
  "menu",
];

const NOISE_RE = new RegExp(`<(${NOISE.join("|")})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, "gi");

/** Розмітка — у рядки: блоки стають переводами рядка, пункти — дефісами. */
export function fragmentText(html: string): string {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(NOISE_RE, " ")
      .replace(/<(br|hr)\b[^>]*>/gi, "\n")
      .replace(/<h[1-6]\b[^>]*>/gi, "\n\n## ")
      .replace(/<li\b[^>]*>/gi, "\n- ")
      .replace(/<(p|div|section|article|main|blockquote|pre|table|tr|ul|ol|dl|dt|dd|figcaption)\b[^>]*>/gi, "\n")
      .replace(/<\/(p|div|section|article|main|blockquote|pre|table|tr|ul|ol|dl|dt|dd|li|h[1-6]|figcaption)\s*>/gi, "\n")
      // Решта тегів — рядкові: пробіл, щоб «<b>а</b><b>б</b>» не злиплось у «аб».
      .replace(/<[^>]*>/g, " "),
  )
    .replace(/[ \t\f\v ]+/g, " ")
    // …а пробіл перед розділовим знаком після такого тегу — зайвий.
    .replace(/ ([,.;:!?])/g, "$1")
    .split("\n")
    .map((line) => line.trim())
    // Заголовок чи пункт, від якого лишилась сама позначка, — порожній рядок.
    .map((line) => (line === "##" || line === "-" ? "" : line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Значення атрибута в одному тезі — у будь-якому порядку й з будь-якими лапками. */
function attr(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  const value = match ? (match[1] ?? match[2] ?? match[3] ?? "") : null;
  return value === null ? null : decodeEntities(value);
}

/** Вміст `<meta>` за `name` чи `property`. */
function meta(html: string, key: string): string | null {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const id = attr(tag, "property") ?? attr(tag, "name");
    if (id?.toLowerCase() === key) return attr(tag, "content")?.trim() || null;
  }
  return null;
}

const textLength = (html: string) => fragmentText(html).length;

/**
 * Основна частина сторінки.
 *
 * Спершу `<article>` — найдовший, бо статтями розмічають і картки «читайте
 * також». Далі `<main>`, далі все тіло без меню й підвалів. Порогом відсіюються
 * обгортки, у яких тексту лише на підпис.
 */
function region(html: string): string {
  let best: { html: string; length: number } | null = null;
  for (const match of html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article\s*>/gi)) {
    const length = textLength(match[1]!);
    if (!best || length > best.length) best = { html: match[1]!, length };
  }
  if (best && best.length >= 600) return best.html;

  const main = /<main\b[^>]*>([\s\S]*?)<\/main\s*>/i.exec(html)?.[1];
  if (main && textLength(main) >= 600) return main;

  return /<body\b[^>]*>([\s\S]*)<\/body\s*>/i.exec(html)?.[1] ?? html;
}

/** Сторінка статті — у текст. Короткий опис підставляється, коли тексту обмаль. */
export function readable(html: string): string {
  const text = fragmentText(region(html));
  if (text.length >= MIN_TEXT) return text;

  const about = meta(html, "og:description") ?? meta(html, "description") ?? "";
  return about.length > text.length ? about : text;
}

/** Markdown README — без картинок, значків і службових посилань. */
export function markdownText(md: string): string {
  return md
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/^\s*\[[^\]]+\]:\s*\S+.*$/gm, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<img\b[^>]*>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ── окремі джерела ──────────────────────────────────────────────────────────

const TECHMEME = /^https?:\/\/(?:www\.)?techmeme\.com\//i;
const GITHUB_REPO = /^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i;
const HN_ITEM = /^https?:\/\/news\.ycombinator\.com\/item\?id=(\d+)/i;
const LOBSTERS_STORY = /^https?:\/\/lobste\.rs\/s\/(\w+)/i;
const ARXIV_PDF = /^https?:\/\/(?:www\.)?arxiv\.org\/pdf\/([^?#]+?)(?:\.pdf)?(?:[?#].*)?$/i;

/** Слова, з яких нічого не видно: без них збіг заголовка з адресою — лише шум. */
const STOP = new Set(
  "the and for with from that this what why how can its are was were has have will into about over after new news".split(" "),
);

/** Змістовні слова: латиниця й цифри, від трьох літер, без апострофів. */
function words(text: string): Set<string> {
  const found = text.toLowerCase().replace(/['’]/g, "").match(/[a-z0-9]+/g) ?? [];
  return new Set(found.filter((w) => w.length > 2 && !STOP.has(w)));
}

/**
 * Посилання з кластера Techmeme — стаття першою, далі та сама новина деінде.
 *
 * Кластер починається якорем з адреси новини (`#a260925p1`) і тягнеться до
 * наступного. Перше посилання — сама стаття. Головні сторінки видань (підпис
 * «Reuters:») — не стаття.
 *
 * Решта йде не в порядку Techmeme, а за тим, скільки слів заголовка є в
 * адресі. У «More:» Techmeme кладе й суміжне: до новини про субсидії ШІ-кіно
 * в Китаї там стояв New Yorker про китайську «столицю вайб-кодингу» — поруч
 * із Finimize, який пише саме про субсидії. Коли стаття не віддається, зміст
 * має бути про ту саму новину, а не про сусідню.
 */
export function techmemeLinks(html: string, anchor: string): string[] {
  const start = html.search(new RegExp(`<a\\s+name\\s*=\\s*["']?${anchor}["'\\s>]`, "i"));
  if (start < 0) return [];

  const rest = html.slice(start + 1);
  const end = rest.search(/<a\s+name\s*=/i);
  const block = end < 0 ? rest.slice(0, 20_000) : rest.slice(0, end);

  const links: string[] = [];
  for (const [tag] of block.matchAll(/<a\b[^>]*>/gi)) {
    const href = attr(tag, "href");
    if (!href || !/^https?:\/\//i.test(href) || TECHMEME.test(href)) continue;
    try {
      if (new URL(href).pathname.replace(/\/+$/, "") === "") continue;
    } catch {
      continue;
    }
    if (!links.includes(href)) links.push(href);
  }

  const [first, ...more] = links;
  if (!first) return [];

  const headline = /<a\b[^>]*class\s*=\s*["']?ourh["']?[^>]*>([\s\S]*?)<\/a>/i.exec(block)?.[1] ?? "";
  const topic = words(fragmentText(headline));
  const overlap = (url: string) => {
    let path = url;
    try {
      path = decodeURIComponent(new URL(url).pathname);
    } catch {
      // Кривий відсоток в адресі — рахуємо як є.
    }
    return [...words(path)].filter((w) => topic.has(w)).length;
  };

  const ranked = more
    .map((url, i) => ({ url, i, score: overlap(url) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((m) => m.url);
  return [first, ...ranked];
}

type HnItem = {
  title?: string;
  text?: string;
  kids?: number[];
  dead?: boolean;
  deleted?: boolean;
};

async function json<T>(url: string, signal: AbortSignal | undefined): Promise<T> {
  const page = await get(url, signal, { accept: "application/json" });
  if (page.status !== 200) throw refused(page);
  try {
    return JSON.parse(decode(page.bytes, page.type)) as T;
  } catch {
    throw new ArticleError(`${new URL(url).hostname} віддав не JSON`);
  }
}

const cutTo = (text: string, limit: number) => (text.length <= limit ? text : `${text.slice(0, limit)}…`);

/** Пост і коментарі — одним текстом. */
function threadText(post: string, comments: string[]): string {
  const parts = [post.trim()].filter(Boolean);
  if (comments.length) {
    parts.push(`Comments:\n${comments.map((c) => `- ${cutTo(c.replace(/\s*\n+\s*/g, " "), 900)}`).join("\n")}`);
  }
  return parts.join("\n\n");
}

/**
 * Обговорення на Hacker News.
 *
 * API самого HN, а не пошук Algolia: у відповіді Algolia все дерево
 * коментарів, і на гарячій темі це мегабайти. Тут — пост і номери коментарів у
 * тому порядку, в якому їх показує HN, тож верхні дочитуються окремо.
 */
async function hackerNews(id: string, signal: AbortSignal | undefined): Promise<Article> {
  const base = "https://hacker-news.firebaseio.com/v0/item";
  const story = await json<HnItem | null>(`${base}/${id}.json`, signal);
  if (!story) throw new ArticleError("Hacker News не знає такої новини");

  const kids = (story.kids ?? []).slice(0, THREAD_COMMENTS);
  const comments = await Promise.all(
    kids.map((kid) => json<HnItem | null>(`${base}/${kid}.json`, signal).catch(() => null)),
  );

  return {
    kind: "thread",
    url: `https://news.ycombinator.com/item?id=${id}`,
    text: threadText(
      [story.title ?? "", story.text ? fragmentText(story.text) : ""].filter(Boolean).join("\n\n"),
      comments.flatMap((c) => (c?.text && !c.dead && !c.deleted ? [fragmentText(c.text)] : [])),
    ),
  };
}

type LobstersStory = {
  title?: string;
  description_plain?: string;
  comments?: { comment_plain?: string; depth?: number; is_deleted?: boolean; is_moderated?: boolean }[];
};

/** Обговорення на Lobsters: у нього є JSON тієї ж сторінки. */
async function lobsters(id: string, signal: AbortSignal | undefined): Promise<Article> {
  const story = await json<LobstersStory>(`https://lobste.rs/s/${id}.json`, signal);
  const top = (story.comments ?? []).filter(
    (c) => c.depth === 0 && !c.is_deleted && !c.is_moderated && c.comment_plain?.trim(),
  );

  return {
    kind: "thread",
    url: `https://lobste.rs/s/${id}`,
    text: threadText(
      [story.title ?? "", story.description_plain ?? ""].filter(Boolean).join("\n\n"),
      top.slice(0, THREAD_COMMENTS).map((c) => c.comment_plain!),
    ),
  };
}

/** README репозиторію — сирим Markdown. `null` — README немає. */
async function readme(owner: string, repo: string, signal: AbortSignal | undefined): Promise<Article | null> {
  const page = await get(`https://api.github.com/repos/${owner}/${repo}/readme`, signal, {
    // GitHub просить у цьому заголовку назву застосунку, а не браузера.
    "user-agent": "yt-content-builder",
    accept: "application/vnd.github.raw",
    "x-github-api-version": "2022-11-28",
  });
  if (page.status === 404) return null;
  if (page.status !== 200) throw refused(page);
  return {
    kind: "readme",
    url: `https://github.com/${owner}/${repo}`,
    text: markdownText(decode(page.bytes, page.type)),
    title: `${owner}/${repo}`,
  };
}

/** Звичайна сторінка — у текст. */
async function page(url: string, signal: AbortSignal | undefined): Promise<Article> {
  const got = await get(url, signal);
  if (got.status !== 200) throw refused(got);

  const type = got.type.toLowerCase();
  const host = new URL(got.url).hostname;
  if (type.includes("pdf")) throw new ArticleError(`${host} віддає PDF — такого не читаю`);

  const raw = decode(got.bytes, type);
  const html = type.includes("html") || (!type && /^\s*</.test(raw));
  if (!html && !type.startsWith("text/")) {
    throw new ArticleError(`${host} віддає не текст (${type || "без типу"})`);
  }

  const text = html ? readable(raw) : raw.trim();
  if (text.length >= MIN_TEXT) return { kind: "page", url: got.url, text, title: html ? headline(raw) : null };
  if (!html) throw new ArticleError(`${host}: на сторінці майже немає тексту`);

  // Оболонка, яку малює JavaScript: той самий вміст — очима браузера.
  let why: string;
  try {
    const shown = await renderPage(got.url, { signal });
    const main = readable(shown.html);
    const best = main.length >= MIN_TEXT ? main : shown.text.trim();
    if (best.length >= MIN_TEXT) {
      return {
        kind: "page",
        url: shown.url,
        text: best,
        title: headline(shown.html) ?? (shown.title || null),
        rendered: true,
      };
    }
    why = "і в браузері на ній майже немає тексту";
  } catch (error) {
    if (signal?.aborted) throw error;
    why = `відкрити в браузері не вийшло: ${error instanceof Error ? error.message : String(error)}`;
  }
  throw new ArticleError(`${host}: на сторінці майже немає тексту — її малює JavaScript або пейвол; ${why}`);
}

/** Заголовок сторінки: `og:title`, а без нього — `<title>`. */
export function headline(html: string): string | null {
  const og = meta(html, "og:title");
  if (og) return og;
  const tag = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html)?.[1];
  const text = tag ? decodeEntities(tag).replace(/\s+/g, " ").trim() : "";
  return text || null;
}

/** Стаття, на яку посилається Techmeme, — або та сама новина в іншому виданні. */
async function techmeme(url: string, signal: AbortSignal | undefined): Promise<Article> {
  const anchor = /#(a\w+)$/.exec(url)?.[1];
  if (!anchor) throw new ArticleError("у посиланні Techmeme немає мітки новини");

  const river = await get(url.replace(/#.*$/, ""), signal);
  if (river.status !== 200) throw refused(river);

  const links = techmemeLinks(decode(river.bytes, river.type), anchor);
  if (!links.length) throw new ArticleError("Techmeme не віддав посилання на статтю");

  let last: unknown = null;
  for (const link of links.slice(0, TECHMEME_TRIES)) {
    try {
      return await page(link, signal);
    } catch (error) {
      if (signal?.aborted) throw error;
      last = error;
    }
  }
  throw last instanceof Error ? last : new ArticleError("жодне видання не віддало статтю");
}

// ── вхід ────────────────────────────────────────────────────────────────────

/** Текст за адресою новини — з того місця, де він насправді лежить. */
export async function readArticle(url: string, signal?: AbortSignal): Promise<Article> {
  if (TECHMEME.test(url)) return techmeme(url, signal);

  const hn = HN_ITEM.exec(url)?.[1];
  if (hn) return hackerNews(hn, signal);

  const lob = LOBSTERS_STORY.exec(url)?.[1];
  if (lob) return lobsters(lob, signal);

  const repo = GITHUB_REPO.exec(url);
  if (repo) {
    const found = await readme(repo[1]!, repo[2]!, signal);
    if (found && found.text.length >= 80) return found;
  }

  // PDF статті arXiv не прочитати, а сторінка з анотацією поруч — звичайний HTML.
  const arxiv = ARXIV_PDF.exec(url)?.[1];
  return page(arxiv ? `https://arxiv.org/abs/${arxiv}` : url, signal);
}

/** Обговорення — якщо воно там, де ми вміємо його читати. Інакше `null`. */
export async function readThread(url: string, signal?: AbortSignal): Promise<Article | null> {
  const hn = HN_ITEM.exec(url)?.[1];
  if (hn) return hackerNews(hn, signal);
  const lob = LOBSTERS_STORY.exec(url)?.[1];
  if (lob) return lobsters(lob, signal);
  return null;
}

// ── відео YouTube ───────────────────────────────────────────────────────────

const YOUTUBE_ID = [
  /^https?:\/\/(?:www\.|m\.|music\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]{11})/i,
  /^https?:\/\/youtu\.be\/([\w-]{11})/i,
  /^https?:\/\/(?:www\.|m\.)?youtube\.com\/(?:shorts|live|embed)\/([\w-]{11})/i,
];

/** Номер відео з посилання на YouTube. `null` — це не відео YouTube. */
export function youtubeId(url: string): string | null {
  for (const re of YOUTUBE_ID) {
    const id = re.exec(url)?.[1];
    if (id) return id;
  }
  return null;
}

export type VideoPage = { title: string; author: string | null; about: string | null };

/**
 * Назва, автор і опис чужого відео.
 *
 * Сторінку YouTube малює JavaScript, і текст із неї — це підвал і меню. Тому
 * назва й автор — з oEmbed (відкритий, без ключа й без квоти Data API), а опис
 * — з мета-тегу сторінки, якщо вона його віддала. Опис — приємність: без нього
 * назва й канал усе одно кажуть, про що відео.
 */
export async function readVideo(id: string, signal?: AbortSignal): Promise<VideoPage> {
  const watch = `https://www.youtube.com/watch?v=${id}`;
  const card = await json<{ title?: string; author_name?: string }>(
    `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`,
    signal,
  ).catch((error: unknown) => {
    if (error instanceof ArticleError && /404|401|403/.test(error.message)) {
      throw new ArticleError("YouTube не показує це відео — приватне, видалене чи з обмеженнями");
    }
    throw error;
  });
  const title = card.title?.trim();
  if (!title) throw new ArticleError("YouTube не віддав назву відео");

  let about: string | null = null;
  try {
    const got = await get(watch, signal);
    // Згода на кукі в ЄС віддає свою сторінку — опису там немає.
    if (got.status === 200 && new URL(got.url).hostname.endsWith("youtube.com")) {
      const html = decode(got.bytes, got.type);
      about = meta(html, "og:description") ?? meta(html, "description");
    }
  } catch (error) {
    if (signal?.aborted) throw error;
  }

  return { title, author: card.author_name?.trim() || null, about };
}
