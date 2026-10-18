import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { TelegramState } from "@ycb/contracts";
import { ClaudeCodeCli } from "../src/contexts/assistant/infrastructure/claude-code/claude-code.cli";
import { TelegramBot } from "../src/contexts/notifications/application/telegram-bot.service";
import { TelegramDelivery } from "../src/contexts/notifications/application/telegram-delivery.service";
import { WaitingJobs, type WaitingStep } from "../src/contexts/notifications/public-api";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Telegram-бот: токен, прив'язка чату одноразовим кодом, доставка нового з
 * дзвіночків і задач, що чекають, кнопка перекладу.
 *
 * Telegram підмінений: перевіряється не він, а що ми в нього шлемо. Модель
 * перекладу — підставна, справжній `claude` тут не запускається.
 */

process.env.YCB_TELEGRAM_PAUSE_MS = "0";

let api: Api;

const A = "UC-telegram-aaaaaaaaaaaaa";
const NOW = FROZEN.getTime();
const LATER = NOW + 60_000;
const TOKEN = "123456789:AAH-valid_token_for_tests_only_0000";
const BOT = { id: 123456789, username: "ycb_test_bot", first_name: "YCB" };
const OWNER_CHAT = 555;

type Call = { method: string; body: Record<string, unknown> };
const calls: Call[] = [];
let sendFails: { code: number; description: string } | null = null;

const sent = (method = "sendMessage") => calls.filter((c) => c.method === method);
const state = async (): Promise<TelegramState> => (await api.ask("/api/telegram")).body as TelegramState;

const claude = { run: vi.fn() };
const fakeClaude = { provide: ClaudeCodeCli, useValue: { run: claude.run, isBusy: () => false } };
const answer = (result: string) => ({
  result,
  costUsd: 0,
  durationMs: 900,
  sessionId: null,
  numTurns: 1,
  usage: { input: 400, output: 80, cacheWrite: 0, cacheRead: 0 },
  model: "claude-haiku-4-5",
});

let waiting: WaitingStep[] = [];
const fakeJobs = { provide: WaitingJobs, useValue: { waiting: () => waiting } };

const ok = (result: unknown) => new Response(JSON.stringify({ ok: true, result }), { headers: { "content-type": "application/json" } });
const refuse = (code: number, description: string) =>
  new Response(JSON.stringify({ ok: false, error_code: code, description }), { status: code });

const update = (patch: Record<string, unknown>) => ({ update_id: 1, ...patch });
const startFrom = (chatId: number, text: string, type = "private") =>
  update({ message: { message_id: 1, chat: { id: chatId, type, first_name: "Dan" }, text } });
/** Доставка після прив'язки йде фоном — даємо їй закінчитись. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

beforeAll(async () => {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname !== "api.telegram.org") return real(input as never, init);
    const [, bot, method = ""] = url.pathname.split("/");
    const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    calls.push({ method, body });
    if (method === "getMe") return Promise.resolve(bot === `bot${TOKEN}` ? ok(BOT) : refuse(401, "Unauthorized"));
    if (method === "sendMessage") {
      if (sendFails) return Promise.resolve(refuse(sendFails.code, sendFails.description));
      return Promise.resolve(ok({ message_id: calls.length, chat: { id: body.chat_id } }));
    }
    return Promise.resolve(ok(true));
  });

  api = await startApi(
    (sqlite) => {
      sqlite
        .prepare(
          `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at, video_app, client_id)
           VALUES (?, 'Про ШІ', '{}', '', ?, ?, NULL, NULL)`,
        )
        .run(A, NOW - 10 * 86_400_000, NOW - 10 * 86_400_000);
      sqlite
        .prepare(`INSERT INTO people_accounts (id, platform, handle, name, added_at) VALUES ('x:karpathy', 'x', 'karpathy', 'Andrej Karpathy', ?)`)
        .run(NOW - 86_400_000);
      sqlite
        .prepare(`INSERT INTO people_follows (owner, account_id, enabled, added_at, notify_since) VALUES (?, 'x:karpathy', 1, ?, ?)`)
        .run(A, NOW - 86_400_000, NOW - 3_600_000);
      sqlite
        .prepare(`INSERT INTO news_sources (id, kind, title, url, added_at) VALUES ('rss:blog', 'rss', 'Блог', 'https://blog.example/rss', ?)`)
        .run(NOW - 86_400_000);
      sqlite
        .prepare(`INSERT INTO news_follows (owner, source_id, enabled, added_at, notify_since) VALUES (?, 'rss:blog', 1, ?, ?)`)
        .run(A, NOW - 86_400_000, NOW - 3_600_000);
    },
    [fakeClaude, fakeJobs],
  );
});

afterAll(async () => {
  await api.close();
  vi.restoreAllMocks();
});

beforeEach(() => {
  calls.length = 0;
  sendFails = null;
  claude.run.mockReset();
});

describe("токен", () => {
  it("без токена — бота немає", async () => {
    expect(await state()).toEqual({ bot: null, chat: null, link: null, problem: null, sent: { count: 0, lastAt: null } });
  });

  it("не схожий на токен — відмова без запиту; чужий — відмова від Telegram", async () => {
    const malformed = await api.send("PUT", "/api/telegram/token", { token: "hello" });
    expect(malformed.status).toBe(400);
    expect(calls).toEqual([]);

    const unknown = await api.send("PUT", "/api/telegram/token", { token: "999999999:AAH-unknown_token_for_tests_0000000" });
    expect(unknown).toEqual({ status: 400, body: expect.objectContaining({ error: "Telegram не знає такого токена" }) });
  });

  it("справжній — лягає в .secrets, назад віддається лише ім'я бота", async () => {
    const res = await api.send("PUT", "/api/telegram/token", { token: ` ${TOKEN} ` });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ bot: { username: "ycb_test_bot", name: "YCB" }, chat: null });
    expect(JSON.stringify(res.body)).not.toContain(TOKEN);

    const file = path.join(process.env.YCB_SECRETS_DIR!, "telegram.json");
    expect(JSON.parse(readFileSync(file, "utf8"))).toMatchObject({ token: TOKEN, chat: null });
  });
});

describe("прив'язка чату", () => {
  it("посилання — t.me з одноразовим кодом", async () => {
    const res = await api.send("POST", "/api/telegram/link");
    const link = (res.body as TelegramState).link!;
    expect(link.url).toMatch(/^https:\/\/t\.me\/ycb_test_bot\?start=[\w-]{8,}$/);
    expect(link.expiresAt).toBe(NOW + 30 * 60_000);
  });

  it("Start без коду чи з чужим кодом — «приватний», чат не прив'язується", async () => {
    await api.get(TelegramBot).handle(startFrom(777, "/start"));
    await api.get(TelegramBot).handle(startFrom(777, "/start wrongcode"));
    expect(sent().map((c) => [c.body.chat_id, c.body.text])).toEqual([
      [777, "Це приватний бот."],
      [777, "Це приватний бот."],
    ]);
    expect((await state()).chat).toBeNull();
  });

  it("Start із кодом — чат прив'язаний, код більше не діє", async () => {
    const code = new URL((await state()).link!.url).searchParams.get("start")!;
    await api.get(TelegramBot).handle(startFrom(OWNER_CHAT, `/start ${code}`));
    await settle();
    expect(sent()[0]?.body).toMatchObject({ chat_id: OWNER_CHAT, text: expect.stringContaining("Готово ✓") });
    expect(await state()).toMatchObject({ chat: { title: "Dan", linkedAt: NOW }, link: null });

    calls.length = 0;
    await api.get(TelegramBot).handle(startFrom(888, `/start ${code}`));
    expect(sent()[0]?.body).toMatchObject({ chat_id: 888, text: "Це приватний бот." });
  });
});

describe("доставка", () => {
  it("задача, що чекає, пост і стаття — окремими повідомленнями, кожне раз", async () => {
    waiting = [{ jobId: "j1", title: "Відео", channelId: A, step: "scenes", status: "waiting", since: NOW - 86_400_000 }];
    api.sqlite
      .prepare(
        `INSERT INTO people_posts (id, account_id, url, text, published_at, first_seen, seen_at, likes)
         VALUES ('x:10', 'x:karpathy', 'https://x.com/karpathy/status/10', 'LLMs are <great>', ?, ?, ?, 10)`,
      )
      .run(NOW - 3_600_000, LATER, LATER);
    api.sqlite
      .prepare(
        `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at)
         VALUES ('rss:s1', 'rss:blog', 'Новий реліз', 'https://blog.example/release', ?, ?, ?)`,
      )
      .run(NOW - 7_200_000, LATER, LATER);
    // Побачене до прив'язки чату — не йде.
    api.sqlite
      .prepare(
        `INSERT INTO people_posts (id, account_id, url, text, published_at, first_seen, seen_at)
         VALUES ('x:9', 'x:karpathy', 'https://x.com/karpathy/status/9', 'давнє', ?, ?, ?)`,
      )
      .run(NOW - 7_200_000, NOW - 1_000, NOW - 1_000);

    expect(await api.get(TelegramDelivery).tick()).toBe(3);
    // Задачі першими, далі — від давнішого до свіжішого: стаття вийшла раніше за пост.
    const [job, story, post] = sent();
    expect(job!.body).toMatchObject({ chat_id: OWNER_CHAT, parse_mode: "HTML", link_preview_options: { is_disabled: true } });
    expect(job!.body.text).toMatch(/^⏸ <b>Відео<\/b>\nСцени Remotion — чекає підтвердження\nhttp:\/\/.+:4321\/jobs\/j1$/);
    expect(post!.body.text).toContain("LLMs are &lt;great&gt;");
    expect(post!.body.reply_markup).toEqual({
      inline_keyboard: [[{ text: "🇺🇦 українською", callback_data: `tr|${A}|x:10` }]],
    });
    expect(story!.body.text).toContain('<a href="https://blog.example/release">Новий реліз</a>');

    calls.length = 0;
    expect(await api.get(TelegramDelivery).tick()).toBe(0);
    expect(sent()).toEqual([]);
    expect((await state()).sent).toEqual({ count: 3, lastAt: NOW });
  });

  it("задача стала чекати знову (перезапуск кроку) — нове повідомлення", async () => {
    waiting = [{ jobId: "j1", title: "Відео", channelId: A, step: "scenes", status: "waiting", since: NOW }];
    expect(await api.get(TelegramDelivery).tick()).toBe(1);
    waiting = [];
  });

  it("Telegram відмовив — лишається на наступний прохід, причина видна в стані", async () => {
    api.sqlite
      .prepare(
        `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at)
         VALUES ('rss:s2', 'rss:blog', 'Ще реліз', 'https://blog.example/two', ?, ?, ?)`,
      )
      .run(NOW, LATER + 1, LATER + 1);
    sendFails = { code: 403, description: "Forbidden: bot was blocked by the user" };
    expect(await api.get(TelegramDelivery).tick()).toBe(0);
    expect((await state()).problem).toBe("Forbidden: bot was blocked by the user");

    sendFails = null;
    expect(await api.get(TelegramDelivery).tick()).toBe(1);
    expect((await state()).problem).toBeNull();
  });
});

describe("кнопка перекладу", () => {
  const press = (data: string, chatId = OWNER_CHAT) =>
    api.get(TelegramBot).handle(
      update({ callback_query: { id: "q1", data, message: { message_id: 42, chat: { id: chatId, type: "private" } } } }),
    );

  it("українською — модель перекладає, повідомлення стає перекладом із кнопкою «оригінал»", async () => {
    claude.run.mockResolvedValue(answer("[ПОСТ]\nВеликі моделі — <чудові>\n[ЦИТАТА]\n"));
    await press(`tr|${A}|x:10`);
    expect(sent("answerCallbackQuery")[0]?.body).toEqual({ callback_query_id: "q1", text: "перекладаю…" });
    const edit = sent("editMessageText")[0]!.body;
    expect(edit).toMatchObject({ chat_id: OWNER_CHAT, message_id: 42, parse_mode: "HTML" });
    expect(edit.text).toContain("Великі моделі — &lt;чудові&gt;");
    expect(edit.text).toContain("· переклад");
    expect(edit.reply_markup).toEqual({ inline_keyboard: [[{ text: "оригінал", callback_data: `or|${A}|x:10` }]] });
    expect(claude.run).toHaveBeenCalledTimes(1);
  });

  it("оригінал — назад без моделі; повторний переклад береться готовим", async () => {
    await press(`or|${A}|x:10`);
    expect(sent("editMessageText")[0]!.body.text).toContain("LLMs are &lt;great&gt;");

    calls.length = 0;
    await press(`tr|${A}|x:10`);
    expect(sent("answerCallbackQuery")[0]?.body).toEqual({ callback_query_id: "q1" });
    expect(sent("editMessageText")[0]!.body.text).toContain("Великі моделі");
    expect(claude.run).not.toHaveBeenCalled();
  });

  it("з чужого чату чи на зниклий пост — лише відповідь, без змін", async () => {
    await press(`tr|${A}|x:10`, 999);
    await press(`tr|${A}|x:nope`);
    expect(sent("answerCallbackQuery").map((c) => c.body.text)).toEqual(["Це приватний бот.", "поста вже немає"]);
    expect(sent("editMessageText")).toEqual([]);
  });
});

describe("керування", () => {
  it("перевірка зв'язку — одне повідомлення в чат", async () => {
    expect(await api.send("POST", "/api/telegram/test")).toEqual({ status: 200, body: { ok: true } });
    expect(sent()[0]?.body).toMatchObject({ chat_id: OWNER_CHAT, text: "Перевірка зв'язку ✓" });
  });

  it("відв'язаний чат нічого не отримує; прибраний токен зникає з .secrets", async () => {
    expect(((await api.send("DELETE", "/api/telegram/chat")).body as TelegramState).chat).toBeNull();
    expect(await api.get(TelegramDelivery).tick()).toBe(0);
    expect((await api.send("POST", "/api/telegram/test")).status).toBe(400);

    expect(((await api.send("DELETE", "/api/telegram/token")).body as TelegramState).bot).toBeNull();
    expect(existsSync(path.join(process.env.YCB_SECRETS_DIR!, "telegram.json"))).toBe(false);
  });
});
