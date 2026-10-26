import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isPrivateAddress } from "../../../../platform/net-guard";
import { ArticleError } from "./article";
import { ArticleReader } from "./article.reader";
import { DiscussionReader } from "./discussion.reader";
import { HtmlText } from "./html-text";
import { TechmemeCluster } from "./techmeme-cluster";
import { YouTubeVideoReader } from "./youtube-video.reader";

/**
 * Читання статті для короткого змісту.
 *
 * Мережа й DNS підмінені: перевіряється не чужий сайт, а те, що ми з нього
 * беремо, куди відмовляємось іти і як переживаємо відмову. Приклади розмітки —
 * з живих сторінок (Techmeme, типові блоги), скорочені до суті.
 */

const articles = new ArticleReader(new DiscussionReader());
const videos = new YouTubeVideoReader();

const dns = vi.hoisted(() => ({
  lookup: vi.fn(async (host: string) =>
    host === "sneaky.example"
      ? [{ address: "10.0.0.5", family: 4 }]
      : [{ address: "93.184.216.34", family: 4 }],
  ),
}));
vi.mock("node:dns/promises", () => dns);

// Браузер підмінений: тут перевіряється, коли його кличуть і що беруть з
// відповіді. Сам браузер — у `platform/browser.spec.ts`.
const browser = vi.hoisted(() => ({ renderPage: vi.fn() }));
vi.mock("../../../../platform/browser", () => ({ renderPage: browser.renderPage }));

type Reply = { status?: number; body?: string | Uint8Array; type?: string; headers?: Record<string, string> };

/** Сайти відповідають тим, що дали; повертає, куди ходили. */
function web(pages: Record<string, Reply>): string[] {
  const asked: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: string | URL | Request) => {
    const url = String(input);
    asked.push(url);
    const reply = pages[url];
    if (!reply) return new Response("нема", { status: 404 });
    return new Response(reply.body ?? null, {
      status: reply.status ?? 200,
      headers: { "content-type": reply.type ?? "text/html; charset=utf-8", ...reply.headers },
    });
  });
  return asked;
}

const PARAGRAPH =
  "Нова відеокарта вдвічі швидша за попередню в іграх і на третину дешевша, а живлення їй треба менше. ";

const articlePage = (body: string) => `<!doctype html><html><head><title>Стаття</title>
<script>var tracking = "nothing to see";</script><style>body{color:red}</style></head>
<body><nav>Головна · Новини · Про нас</nav><header>Логотип сайту</header>
${body}
<footer>© 2026 Видання. Усі права захищено.</footer></body></html>`;

beforeEach(() => {
  dns.lookup.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("сторінка в текст", () => {
  it("береться найдовша стаття, без меню, скриптів і підвалу", () => {
    const html = articlePage(`
      <article><h2>Читайте також</h2><p>Коротка картка.</p></article>
      <article><h1>Нова відеокарта</h1><p>${PARAGRAPH.repeat(8)}</p><ul><li>швидша</li><li>дешевша</li></ul></article>`);
    const text = HtmlText.readable(html);

    expect(text).toContain("## Нова відеокарта");
    expect(text).toContain("- швидша");
    expect(text).not.toMatch(/Читайте також|Головна|Логотип|tracking|color:red|Усі права/);
  });

  it("сутності розшифровуються — іменовані й числові", () => {
    const html = articlePage(`<main><p>${PARAGRAPH.repeat(8)}Ціна &mdash; &#8364;499 &amp; &#x201C;так&#x201D;</p></main>`);
    expect(HtmlText.readable(html)).toContain("Ціна — €499 & “так”");
  });

  it("сторінку малює JavaScript — лишається опис із meta", () => {
    const html = `<html><head><meta content="Про нову відеокарту — коротко." property="og:description"></head>
      <body><div id="root"></div></body></html>`;
    expect(HtmlText.readable(html)).toBe("Про нову відеокарту — коротко.");
  });
});

describe("сторінка, яку малює JavaScript", () => {
  const SHELL = `<!doctype html><html><head><title>MiMo-V2.6 | Xiaomi</title></head>
    <body><div id="root"></div><script src="/app.js"></script></body></html>`;

  beforeEach(() => browser.renderPage.mockReset());

  it("порожня оболонка — відкриваємо в браузері й беремо основну частину", async () => {
    web({ "https://mimo.example/v2-6": { body: SHELL } });
    browser.renderPage.mockResolvedValue({
      url: "https://mimo.example/v2-6",
      title: "MiMo-V2.6 | Xiaomi",
      text: `Back to Home\n${PARAGRAPH.repeat(6)}`,
      html: articlePage(`<article><h1>Introducing MiMo-V2.6</h1><p>${PARAGRAPH.repeat(6)}</p></article>`),
    });

    const got = await articles.read("https://mimo.example/v2-6");
    expect(browser.renderPage).toHaveBeenCalledWith("https://mimo.example/v2-6", expect.anything());
    expect(got.rendered).toBe(true);
    expect(got.text).toContain("## Introducing MiMo-V2.6");
    expect(got.text).not.toContain("Головна");
  });

  it("стаття, що прийшла текстом, браузера не кличе", async () => {
    web({ "https://blog.example/gpu": { body: articlePage(`<article><p>${PARAGRAPH.repeat(8)}</p></article>`) } });
    const got = await articles.read("https://blog.example/gpu");
    expect(got.rendered).toBeUndefined();
    expect(browser.renderPage).not.toHaveBeenCalled();
  });

  it("браузер не допоміг — відмова каже і про оболонку, і про браузер", async () => {
    web({ "https://mimo.example/v2-6": { body: SHELL } });
    browser.renderPage.mockRejectedValue(new Error("браузер тут вимкнено"));
    await expect(articles.read("https://mimo.example/v2-6")).rejects.toThrow(
      /малює JavaScript.*відкрити в браузері не вийшло: браузер тут вимкнено/,
    );

    browser.renderPage.mockResolvedValue({ url: "https://mimo.example/v2-6", title: "", text: "", html: SHELL });
    await expect(articles.read("https://mimo.example/v2-6")).rejects.toThrow(/і в браузері на ній майже немає тексту/);
  });
});

describe("заголовок сторінки", () => {
  it("og:title важливіший за <title>; без обох — нічого", () => {
    expect(HtmlText.headline('<head><title>Сайт | Стаття</title><meta property="og:title" content="Стаття &amp; все"></head>')).toBe(
      "Стаття & все",
    );
    expect(HtmlText.headline("<head><title lang=uk>\n  Стаття  про\n GPU </title></head>")).toBe("Стаття про GPU");
    expect(HtmlText.headline("<head><titlex>не те</titlex></head>")).toBeNull();
    expect(HtmlText.headline("<body>без голови</body>")).toBeNull();
  });

  it("сторінка приносить свій заголовок разом із текстом", async () => {
    web({ "https://blog.example/gpu": { body: articlePage(`<article><p>${PARAGRAPH.repeat(8)}</p></article>`) } });
    expect((await articles.read("https://blog.example/gpu")).title).toBe("Стаття");
  });
});

describe("відео YouTube", () => {
  it("номер — із будь-якого вигляду посилання; решта — не відео", () => {
    expect(YouTubeVideoReader.idOf("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42")).toBe("dQw4w9WgXcQ");
    expect(YouTubeVideoReader.idOf("https://m.youtube.com/watch?feature=share&v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(YouTubeVideoReader.idOf("https://youtu.be/dQw4w9WgXcQ?si=x")).toBe("dQw4w9WgXcQ");
    expect(YouTubeVideoReader.idOf("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(YouTubeVideoReader.idOf("https://www.youtube.com/@DevLogic")).toBeNull();
    expect(YouTubeVideoReader.idOf("https://blog.example/watch?v=dQw4w9WgXcQ")).toBeNull();
  });

  const OEMBED =
    "https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DdQw4w9WgXcQ";
  const WATCH = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
  const PLAYER = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";
  const TRACK = "https://www.youtube.com/api/timedtext?v=dQw4w9WgXcQ&lang=en";

  it("опис і субтитри — з плеєра: ручні англійські, абзацами по хвилині", async () => {
    const asked = web({
      [OEMBED]: { type: "application/json", body: JSON.stringify({ title: "I tried every TTS", author_name: "Rival" }) },
      [PLAYER]: {
        type: "application/json",
        body: JSON.stringify({
          playabilityStatus: { status: "OK" },
          videoDetails: { shortDescription: "Five models, one GPU.\nPaper: https://arxiv.org/abs/2610.00001", lengthSeconds: "446" },
          captions: {
            playerCaptionsTracklistRenderer: {
              captionTracks: [
                { baseUrl: `${TRACK}&kind=asr`, languageCode: "en", kind: "asr" },
                { baseUrl: TRACK, languageCode: "en" },
              ],
            },
          },
        }),
      },
      [`${TRACK}&fmt=srv1`]: {
        type: "text/xml; charset=UTF-8",
        body:
          '<?xml version="1.0" encoding="utf-8" ?><transcript>' +
          '<text start="0" dur="4.2">Adobe&amp;#39;s new\nmodel</text><text start="3.1" dur="2">is &amp;quot;free&amp;quot;</text>' +
          '<text start="30" dur="2"> </text><text start="61.5" dur="3">but the GPU bill isn&amp;#39;t.</text></transcript>',
      },
    });

    expect(await videos.read("dQw4w9WgXcQ")).toEqual({
      title: "I tried every TTS",
      author: "Rival",
      about: "Five models, one GPU.\nPaper: https://arxiv.org/abs/2610.00001",
      lengthSec: 446,
      captions: { language: "en", auto: false, text: `[0:00] Adobe's new model is "free"\n\n[1:01] but the GPU bill isn't.` },
    });
    // Опис уже є — сторінку відео не відкривали.
    expect(asked).not.toContain(WATCH);
  });

  it("доріжка: ручна англійська → будь-яка англійська → ручна мовою ролика → розпізнана", () => {
    const t = (languageCode: string, kind?: string) => ({ baseUrl: `${TRACK}-${languageCode}-${kind}`, languageCode, kind });
    expect(YouTubeVideoReader.pickTrack([t("en", "asr"), t("en-GB")])).toEqual(t("en-GB"));
    expect(YouTubeVideoReader.pickTrack([t("de"), t("en", "asr")])).toEqual(t("en", "asr"));
    expect(YouTubeVideoReader.pickTrack([t("de"), t("uk"), t("uk", "asr")])).toEqual(t("uk"));
    expect(YouTubeVideoReader.pickTrack([t("uk", "asr"), t("de")])).toEqual(t("uk", "asr"));
    expect(YouTubeVideoReader.pickTrack([{ languageCode: "en" }])).toBeNull();
  });

  it("плеєр не відповів жоден — опис з мета-тегу сторінки, субтитрів немає", async () => {
    const asked = web({
      [OEMBED]: { type: "application/json", body: JSON.stringify({ title: "I tried every TTS", author_name: "Rival" }) },
      [WATCH]: {
        body: '<html><head><meta property="og:description" content="Five models, one GPU."></head><body></body></html>',
      },
    });
    expect(await videos.read("dQw4w9WgXcQ")).toEqual({
      title: "I tried every TTS",
      author: "Rival",
      about: "Five models, one GPU.",
      lengthSec: null,
      captions: null,
    });
    // Обидва клієнти плеєра спробувано.
    expect(asked.filter((url) => url === PLAYER)).toHaveLength(2);
  });

  it("сторінка не віддалась — лишаються назва й автор; oEmbed не знає відео — відмова словами", async () => {
    web({ [OEMBED]: { type: "application/json", body: JSON.stringify({ title: "Назва", author_name: "Автор" }) } });
    expect(await videos.read("dQw4w9WgXcQ")).toEqual({ title: "Назва", author: "Автор", about: null, lengthSec: null, captions: null });

    vi.restoreAllMocks();
    web({});
    await expect(videos.read("dQw4w9WgXcQ")).rejects.toThrow(/приватне, видалене/);
  });
});

describe("README у текст", () => {
  it("без значків, картинок і службових посилань, але з текстом посилань", () => {
    const md = [
      "# omnibin",
      "[![CI](https://ci/badge.svg)](https://ci)",
      "![схема](docs/diagram.png)",
      "Кожен [пакет nixpkgs](https://nixos.org) у PATH.",
      "<img src=logo.png>",
      "[ref]: https://example.com",
    ].join("\n");
    expect(HtmlText.markdownText(md)).toBe("# omnibin\n\nКожен пакет nixpkgs у PATH.");
  });
});

describe("Techmeme", () => {
  const river = `
    <A NAME="a260925p0"></A><DIV CLASS="item"><A CLASS="ourh" HREF="https://other.example/old">Сусідня новина</A></DIV>
    <A NAME="a260925p1"></A>
    <DIV CLASS="item"><CITE><A HREF="http://www.reuters.com/">Reuters</A>:</CITE>
    <A HREF="https://www.reuters.com/ai-video"><IMG SRC="/i1.jpg"></A>
    <STRONG><A CLASS="ourh" HREF="https://www.reuters.com/ai-video">Китай субсидує ШІ-кіно</A></STRONG>
    <SPAN CLASS="bls"><A HREF="https://finimize.com/ai-films">Finimize</A></SPAN>
    <A HREF="https://www.techmeme.com/260925/p1">permalink</A></DIV>
    <A NAME="a260925p2"></A><DIV CLASS="item"><A CLASS="ourh" HREF="https://next.example/story">Наступна</A></DIV>`;

  it("посилання кластера — стаття першою, без головних сторінок і самого Techmeme", () => {
    expect(TechmemeCluster.links(river, "a260925p1")).toEqual([
      "https://www.reuters.com/ai-video",
      "https://finimize.com/ai-films",
    ]);
  });

  it("запасні видання — за збігом із заголовком, а не за порядком Techmeme", () => {
    // Живий випадок: у «More:» Techmeme першим стояв суміжний матеріал New Yorker.
    const cluster = `<A NAME="a260925p1"></A>
      <STRONG><A CLASS="ourh" HREF="https://www.reuters.com/china-ai-video">Chinese local governments are offering
      subsidies to lure AI filmmakers as part of China's AI push</A></STRONG>
      More: <A HREF="https://www.newyorker.com/news/the-lede/what-chinas-vibe-coding-capital-can-tell-us-about-the-ai-boom">New Yorker</A>
      and <A HREF="https://finimize.com/content/chinas-cities-are-chasing-ai-filmmakers-to-build-a-new-industry">Finimize</A>`;
    expect(TechmemeCluster.links(cluster, "a260925p1")).toEqual([
      "https://www.reuters.com/china-ai-video",
      "https://finimize.com/content/chinas-cities-are-chasing-ai-filmmakers-to-build-a-new-industry",
      "https://www.newyorker.com/news/the-lede/what-chinas-vibe-coding-capital-can-tell-us-about-the-ai-boom",
    ]);
  });

  it("стаття не віддалась ботам — береться те саме в іншому виданні", async () => {
    web({
      "https://www.techmeme.com/260925/p1": { body: river },
      "https://www.reuters.com/ai-video": { status: 401, body: "" },
      "https://finimize.com/ai-films": { body: articlePage(`<article><p>${PARAGRAPH.repeat(6)}</p></article>`) },
    });

    const article = await articles.read("https://www.techmeme.com/260925/p1#a260925p1");
    expect(article.kind).toBe("page");
    expect(article.url).toBe("https://finimize.com/ai-films");
    expect(article.text).toContain("Нова відеокарта");
  });
});

describe("окремі джерела", () => {
  it("репозиторій GitHub — README через API, а не сторінка з деревом файлів", async () => {
    const asked = web({
      "https://api.github.com/repos/fzakaria/omnibin/readme": {
        type: "text/plain; charset=utf-8",
        body: `# omnibin\n\n${"Кожен бінарник nixpkgs у PATH. ".repeat(5)}`,
      },
    });

    const article = await articles.read("https://github.com/fzakaria/omnibin");
    expect(article.kind).toBe("readme");
    expect(article.text).toMatch(/^# omnibin/);
    expect(asked).toEqual(["https://api.github.com/repos/fzakaria/omnibin/readme"]);
  });

  it("Hacker News — пост і верхні коментарі, мертві пропускаються", async () => {
    const base = "https://hacker-news.firebaseio.com/v0/item";
    const json = (value: unknown): Reply => ({ type: "application/json", body: JSON.stringify(value) });
    web({
      [`${base}/100.json`]: json({ title: "Ask HN: чим ви пишете сценарії?", text: "<p>Питаю для відео</p>", kids: [1, 2, 3] }),
      [`${base}/1.json`]: json({ text: "Пишу <i>руками</i>" }),
      [`${base}/2.json`]: json({ text: "спам", dead: true }),
      [`${base}/3.json`]: json({ text: "Моделлю, потім правлю" }),
    });

    const article = await articles.read("https://news.ycombinator.com/item?id=100");
    expect(article.kind).toBe("thread");
    expect(article.text).toBe(
      "Ask HN: чим ви пишете сценарії?\n\nПитаю для відео\n\nComments:\n- Пишу руками\n- Моделлю, потім правлю",
    );
  });

  it("сторінка у windows-1251 читається за її кодуванням", async () => {
    const text = `Привіт, це стаття про відеокарти. `.repeat(12);
    const bytes = Uint8Array.from([...text].map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 0x410 && code <= 0x44f) return 0xc0 + code - 0x410;
      if (ch === "і") return 0xb3;
      return code;
    }));
    web({ "https://old.example/news": { type: "text/html; charset=windows-1251", body: bytes } });

    const article = await articles.read("https://old.example/news");
    expect(article.text).toContain("Привіт, це стаття про відеокарти.");
  });

  it("PDF не читається — з поясненням", async () => {
    web({ "https://paper.example/x.pdf": { type: "application/pdf", body: "%PDF-1.7" } });
    await expect(articles.read("https://paper.example/x.pdf")).rejects.toThrow(/PDF/);
  });
});

describe("куди сервер не ходить", () => {
  it("приватні адреси розпізнаються", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.1.1", "::1", "fd00::1", "::ffff:127.0.0.1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    for (const ip of ["8.8.8.8", "93.184.216.34", "2606:4700::1111"]) {
      expect(isPrivateAddress(ip), ip).toBe(false);
    }
  });

  it("адреса самої машини чи локальної мережі — відмова без жодного запиту", async () => {
    const asked = web({});
    await expect(articles.read("http://127.0.0.1:4320/api/settings")).rejects.toBeInstanceOf(ArticleError);
    await expect(articles.read("http://localhost/admin")).rejects.toBeInstanceOf(ArticleError);
    await expect(articles.read("https://sneaky.example/")).rejects.toThrow(/локальну мережу/);
    expect(asked).toEqual([]);
  });

  it("переадресація в локальну мережу — теж відмова", async () => {
    const asked = web({
      "https://public.example/story": { status: 302, headers: { location: "http://192.168.0.1/router" } },
    });
    await expect(articles.read("https://public.example/story")).rejects.toThrow(/локальну мережу/);
    expect(asked).toEqual(["https://public.example/story"]);
  });

  it("не веб-адреса — відмова", async () => {
    await expect(articles.read("file:///C:/Windows/win.ini")).rejects.toBeInstanceOf(ArticleError);
  });
});
