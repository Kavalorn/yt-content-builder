import { describe, expect, it } from "vitest";
import type { NewsStory, PeoplePost } from "@ycb/contracts";
import { TelegramText } from "./telegram-text";

const NOW = 1_000_000_000_000;
const HOUR = 3_600_000;

const post = (patch: Partial<PeoplePost> = {}): PeoplePost => ({
  id: "x:1",
  accountId: "x:karpathy",
  platform: "x",
  handle: "karpathy",
  name: "Andrej <Karpathy>",
  avatar: null,
  url: "https://x.com/karpathy/status/1",
  text: "LLMs & agents",
  publishedAt: NOW - 3 * HOUR,
  firstSeen: NOW,
  pinned: false,
  quote: null,
  media: [],
  likes: 1,
  reposts: null,
  replies: null,
  quotes: null,
  bookmarks: null,
  views: null,
  outlier: { likes: null, views: null, replies: null },
  translation: null,
  summary: null,
  fit: null,
  summaryError: null,
  ...patch,
});

describe("повідомлення Telegram", () => {
  it("пост: ім'я, текст, посилання й вік — розмітка екранована", () => {
    expect(TelegramText.post(post(), { now: NOW })).toBe(
      [
        "<b>Andrej &lt;Karpathy&gt;</b> @karpathy",
        "",
        "LLMs &amp; agents",
        "",
        '<a href="https://x.com/karpathy/status/1">на X</a> · 3 год',
      ].join("\n"),
    );
  });

  it("переклад стає замість оригіналу, разом із цитатою; канал — підписом", () => {
    const text = TelegramText.post(
      post({ quote: { name: "Sam", handle: "sama", text: "hello\nworld", url: "https://x.com/sama/status/2" } }),
      { now: NOW, channel: "DevLogic", translation: { text: "LLM і агенти", quote: "привіт світ" } },
    );
    expect(text.split("\n")[0]).toBe("<i>DevLogic</i> · <b>Andrej &lt;Karpathy&gt;</b> @karpathy");
    expect(text).toContain("LLM і агенти");
    expect(text).not.toContain("LLMs");
    expect(text).toContain("↪ <i>Sam @sama: привіт світ</i>");
    expect(text.endsWith("· 3 год · переклад")).toBe(true);
  });

  it("довгий пост обрізається до межі слова", () => {
    const text = TelegramText.post(post({ text: "слово ".repeat(1000) }), { now: NOW });
    expect(text.length).toBeLessThan(3200);
    expect(text).toContain("слово…");
  });

  it("матеріал: назва посиланням, джерело, бали, коментарі, обговорення", () => {
    const story = {
      id: "hn:1",
      sourceId: "hn",
      sourceTitle: "Hacker News",
      sourceKind: "hn",
      title: "A & B",
      url: "https://example.com/a?b=1&c=2",
      discussion: "https://news.ycombinator.com/item?id=1",
      publishedAt: NOW - 30 * 60_000,
      score: 240,
      comments: 31,
    } as NewsStory;
    expect(TelegramText.story(story, { now: NOW })).toBe(
      [
        '📰 <b><a href="https://example.com/a?b=1&amp;c=2">A &amp; B</a></b>',
        'Hacker News · щойно · 240 балів · 💬 31 · <a href="https://news.ycombinator.com/item?id=1">обговорення</a>',
      ].join("\n"),
    );
  });

  it("задача: що й де чекає", () => {
    expect(
      TelegramText.waiting(
        { title: "Відео", stepTitle: "Сцени Remotion", status: "waiting", url: "http://192.168.1.5:4321/jobs/j1" },
        { channel: null },
      ),
    ).toBe("⏸ <b>Відео</b>\nСцени Remotion — чекає підтвердження\nhttp://192.168.1.5:4321/jobs/j1");
  });
});
