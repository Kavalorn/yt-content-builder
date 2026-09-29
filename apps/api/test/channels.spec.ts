import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { JobDetail, JobSummary, VideoAppsPayload, YouTubeStatus } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Кілька каналів.
 *
 * Перевіряється те, що інакше з'ясувалось би на каналі, тобто вже публічно:
 * відео йде туди, для кого його робили, а не туди, куди зараз дивляться; у
 * його описі пошта саме його каналу; протухла згода видна до кнопки, а не
 * посеред вивантаження; прибраний канал не губить своїх відео.
 *
 * Google тут підмінений — так само, як провайдери моделей у `providers.spec`:
 * перевіряти чужий сервер не наша робота, а от що ми робимо з його відповіддю —
 * наша.
 */

let api: Api;

const A = "UC-aaaaaaaaaaaaaaaaaaaaaa";
const B = "UC-bbbbbbbbbbbbbbbbbbbbbb";

const status = async (): Promise<YouTubeStatus> => (await api.ask("/api/youtube")).body as YouTubeStatus;
const channel = async (id: string) => (await status()).channels.find((c) => c.id === id);

const listFor = async (id: string): Promise<string[]> =>
  ((await api.ask(`/api/jobs?channel=${id}`)).body as JobSummary[]).map((j) => j.id);

/** Картка публікації задачі — та, яку бачить панель. */
const cardOf = async (jobId: string) => {
  const detail = (await api.ask(`/api/jobs/${jobId}`)).body as JobDetail;
  const publish = detail.steps.find((s) => s.key === "publish");
  return {
    job: detail.job,
    card: publish?.artifacts.card as { description: string },
    channel: publish?.artifacts.channel as { id: string; email: string | null } | null,
  };
};

const createJob = async (body: Record<string, unknown>): Promise<string> => {
  const res = await api.send("POST", "/api/jobs", { targetSec: 60, ...body });
  expect(res.status).toBe(201);
  return (res.body as JobDetail).job.id;
};

/** Канал у базі — так, ніби згоду вже видали. */
function seedChannel(
  id: string,
  title: string,
  addedAt: number,
  extra: { email?: string | null; contact?: string | null; expiresAt?: number } = {},
) {
  api.sqlite
    .prepare(
      `INSERT INTO youtube_channels (id, title, email, tokens_json, contact_email, connected_at, added_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      title,
      extra.email ?? null,
      JSON.stringify({
        refreshToken: `refresh-${id}`,
        accessToken: `access-${id}`,
        // Типово — ще живий: мережі в тесті немає, і оновлювати токен нема де.
        expiresAt: extra.expiresAt ?? Date.now() + 3_600_000,
        scope: "https://www.googleapis.com/auth/youtube",
      }),
      extra.contact === undefined ? "" : extra.contact,
      addedAt,
      addedAt,
    );
}

// ── підміна Google ──────────────────────────────────────────────────────────

/** `id_token` рівно такий, який ми читаємо: підпис не перевіряється, тож і не потрібен. */
const idToken = (email: string) =>
  ["header", Buffer.from(JSON.stringify({ email })).toString("base64url"), "sig"].join(".");

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** Google відповідає так, як сказано; решта запитів — до нашого ж сервера — іде справжнім шляхом. */
function google(answer: (url: string) => Response | null) {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.includes("googleapis.com")) {
      const res = answer(url);
      if (!res) throw new Error(`тест не чекав запиту до ${url}`);
      return Promise.resolve(res);
    }
    return real(input as never, init);
  });
}

/** Згода пройдена: Google віддає токени з поштою й каже, чий це канал. */
function consentGives(email: string, own: { id: string; title: string }) {
  google((url) => {
    if (url.includes("oauth2.googleapis.com/token")) {
      return json({
        access_token: "fresh-access",
        refresh_token: "fresh-refresh",
        expires_in: 3600,
        scope: "https://www.googleapis.com/auth/youtube openid email",
        id_token: idToken(email),
      });
    }
    if (url.includes("/youtube/v3/channels") && url.includes("mine=true")) {
      return json({
        items: [
          {
            id: own.id,
            snippet: {
              title: own.title,
              customUrl: "@handle",
              thumbnails: { default: { url: "https://yt3.example/avatar.jpg" } },
            },
          },
        ],
      });
    }
    return null;
  });
}

/** Пройти згоду від кнопки до повернення. Повертає посилання й сторінку повернення. */
async function consent(body: Record<string, unknown> = {}) {
  const { body: auth } = await api.send("POST", "/api/youtube/auth", body);
  const url = new URL((auth as { url: string }).url);
  const res = await fetch(
    `${api.base}/api/youtube/callback?code=code-1&state=${url.searchParams.get("state")}`,
  );
  return { url, status: res.status, page: await res.text() };
}

beforeAll(async () => {
  // Облікові дані застосунку — без них підключати нема чим. Змінні оточення
  // тут свої в кожного файлу тестів, тож договору API це не зачепить.
  process.env.YOUTUBE_CLIENT_ID = "test-client";
  process.env.YOUTUBE_CLIENT_SECRET = "test-secret";
  api = await startApi();
}, 60_000);

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await api?.close();
});

// ── перший канал ────────────────────────────────────────────────────────────

describe("перший канал", () => {
  it("до підключення — порожньо, і це сказано прямо", async () => {
    const s = await status();
    expect(s.configured).toBe(true);
    expect(s.channels).toEqual([]);
    expect(s.active).toBe(null);
    expect(s.connected).toBe(false);
  });

  it("задача, заведена без каналу, чекає на нього", async () => {
    const id = await createJob({ title: "ще без каналу" });
    expect((await cardOf(id)).job.channel_id).toBe(null);
  });

  it("згода питає вибір акаунта — інакше Google мовчки бере вже відкритий", async () => {
    consentGives("first@example.com", { id: A, title: "Перший" });
    const { url, status: code, page } = await consent();

    expect(url.searchParams.get("prompt")).toBe("select_account consent");
    expect(url.searchParams.get("scope")).toContain("email");
    expect(url.searchParams.has("login_hint")).toBe(false);

    expect(code).toBe(200);
    expect(page).toContain("Перший");
    expect(page).toContain("first@example.com");
  });

  it("підключений канал знає свою пошту й стає обраним", async () => {
    const s = await status();
    expect(s.active).toBe(A);
    expect(s.connected).toBe(true);
    expect(s.channel).toMatchObject({
      id: A,
      title: "Перший",
      handle: "@handle",
      email: "first@example.com",
      state: "ok",
    });
  });

  it("задачі, заведені без каналу, переходять до першого — іншого власника в них бути не могло", async () => {
    const [job] = (await api.ask("/api/jobs")).body as JobSummary[];
    expect((await cardOf(job!.id)).job.channel_id).toBe(A);
  });
});

// ── другий канал ────────────────────────────────────────────────────────────

describe("другий канал", () => {
  it("додається, але обраним не стає — додати не означає перейти", async () => {
    consentGives("second@example.com", { id: B, title: "Другий" });
    const { status: code } = await consent();
    expect(code).toBe(200);

    const s = await status();
    expect(s.channels.map((c) => c.id)).toEqual([A, B]);
    expect(s.active).toBe(A);
    expect((await channel(B))?.email).toBe("second@example.com");
  });

  it("новий канал не підхоплює пошту для опису з конфігу — вона чужа", async () => {
    const b = await channel(B);
    expect(b?.contactEmail).toBe(null);
    expect(b?.contactInherited).toBe(false);
  });

  it("перепідключення підказує Google потрібний акаунт", async () => {
    const { body } = await api.send("POST", "/api/youtube/auth", { channel: B });
    const url = new URL((body as { url: string }).url);
    expect(url.searchParams.get("login_hint")).toBe("second@example.com");
  });

  it("в Google обрали не той акаунт — так і сказано, а не «готово»", async () => {
    consentGives("second@example.com", { id: B, title: "Другий" });
    const { status: code, page } = await consent({ channel: A });
    expect(code).toBe(400);
    expect(page).toContain("обрали інший акаунт");
    // Той, що підключився, при цьому не загубився — згода на нього справжня.
    expect((await channel(B))?.state).toBe("ok");
  });

  it("новий Google-акаунт у режимі Testing — підказка, куди його дописати", async () => {
    const res = await fetch(`${api.base}/api/youtube/callback?error=access_denied`);
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Test users");
  });
});

// ── своя тека у відео-аппі ──────────────────────────────────────────────────

describe("своя тека у відео-аппі", () => {
  const apps = async () => (await api.ask("/api/apps")).body as VideoAppsPayload;
  /** Ручка обох підмінених каналів — `@handle`: з неї тека й зветься. */
  const root = () => path.resolve(process.env.YCB_CHANNELS_DIR!, "handle");
  let created = "";

  it("перший канал бере теку з конфігу — вона і є його тека", async () => {
    const a = await channel(A);
    expect(a?.app).toBe("apps/video/channels/devlogic");
    expect(a?.appInherited).toBe(true);
  });

  it("другий дістає свою теку, щойно його підключили, — порожню, без жодного компонента першого", async () => {
    const b = await channel(B);
    expect(b?.appInherited).toBe(false);
    created = b?.app ?? "";
    expect(path.resolve(created)).toBe(root());

    expect(existsSync(path.join(root(), "src", "Root.tsx"))).toBe(true);
    expect(existsSync(path.join(root(), "src", "index.ts"))).toBe(true);
    // Залежності спільні: свого package.json у теці каналу немає.
    expect(existsSync(path.join(root(), "package.json"))).toBe(false);
    // Стиль першого каналу сюди не їде: спільних компонентів немає зовсім.
    expect(readdirSync(path.join(root(), "src", "shared"))).toEqual([]);

    const constitution = readFileSync(path.join(root(), "CLAUDE.md"), "utf8");
    expect(constitution).toContain("«Другий»");
    expect(constitution).not.toContain("{{");
    expect(constitution).not.toContain("#15F2D6");
  });

  it("чужу теку каналу не підсунути — поле просто не приймається", async () => {
    const res = await api.send("PATCH", `/api/youtube/channels/${B}`, { app: "apps/video/channels/devlogic" });
    expect(res.status).toBe(200);
    expect((await channel(B))?.app).toBe(created);
  });

  it("перепідключення лишає ту саму теку", async () => {
    consentGives("second@example.com", { id: B, title: "Другий" });
    expect((await consent({ channel: B })).status).toBe(200);
    expect((await channel(B))?.app).toBe(created);
  });

  it("список знає, чия котра тека, і де спільні залежності", async () => {
    const list = await apps();
    expect(list.root).toBe("apps/video");
    expect(list.apps.find((a) => a.path === created)?.channels.map((c) => c.id)).toEqual([B]);
    expect(list.apps.find((a) => a.isDefault)?.channels.map((c) => c.id)).toEqual([A]);
  });

  it("повторне «завести» віддає ту саму теку, а не другу", async () => {
    const res = await api.send("POST", "/api/apps", { channel: B });
    expect(res.status).toBe(200);
    expect((res.body as { created: string }).created).toBe(created);
    expect(readdirSync(process.env.YCB_CHANNELS_DIR!)).toEqual(["handle"]);

    const stranger = await api.send("POST", "/api/apps", { channel: "UC-nobody" });
    expect(stranger.status).toBe(404);
  });

  it("конституцію теки можна прочитати й переписати", async () => {
    const read = await api.ask(`/api/apps/constitution?path=${encodeURIComponent(created)}`);
    expect(read.status).toBe(200);
    const text = (read.body as { text: string }).text;

    const next = `${text}\n6a) Палітра: #112233 — фон.\n`;
    const saved = await api.send("PUT", "/api/apps/constitution", { path: created, text: next });
    expect(saved.status).toBe(200);
    expect((saved.body as { text: string }).text).toContain("#112233");

    // Чужу теку так не переписати.
    const foreign = await api.send("PUT", "/api/apps/constitution", { path: "apps/api", text: "x" });
    expect(foreign.status).toBe(400);
  });

  it("каналу без теки її заводить перше ж відео — і його ж, що лишилась на диску", async () => {
    // Так живе канал, підключений до того, як теки стали заводитись самі.
    api.sqlite.prepare("UPDATE youtube_channels SET video_app = '' WHERE id = ?").run(B);
    expect((await channel(B))?.app).toBe(null);

    const res = await api.send("POST", "/api/jobs", { title: "у теці другого", targetSec: 60, channel: B });
    expect(res.status).toBe(201);
    const job = (res.body as JobDetail).job;
    expect(job.video_app).toBe(created);
    expect((await channel(B))?.app).toBe(created);
    expect(readdirSync(process.env.YCB_CHANNELS_DIR!)).toEqual(["handle"]);

    // Прибираємо, щоб лічильники нижче рахували так, як і рахували.
    await api.send("DELETE", `/api/jobs/${job.id}`);
  });
});

// ── перемикання й списки ────────────────────────────────────────────────────

describe("обраний канал", () => {
  it("нове відео заводиться для обраного", async () => {
    const id = await createJob({ title: "для першого" });
    expect((await cardOf(id)).job.channel_id).toBe(A);
  });

  it("перемикання міняє обраний, але не канал уже заведених відео", async () => {
    const before = (await api.ask("/api/jobs")).body as JobSummary[];
    const res = await api.send("PATCH", `/api/youtube/channels/${B}`, { active: true });
    expect(res.status).toBe(200);
    expect((res.body as YouTubeStatus).active).toBe(B);

    for (const job of before) expect((await cardOf(job.id)).job.channel_id).toBe(A);
  });

  it("форма може назвати канал сама — тоді обраний не важить", async () => {
    const id = await createJob({ title: "явно для першого", channel: A });
    expect((await cardOf(id)).job.channel_id).toBe(A);
  });

  it("невідомий канал у формі — відмова, а не тиха заміна обраним", async () => {
    const res = await api.send("POST", "/api/jobs", { title: "куди?", targetSec: 60, channel: "UC-nope" });
    expect(res.status).toBe(400);
  });

  it("список показує відео одного каналу", async () => {
    const forB = await createJob({ title: "для другого" });
    expect(await listFor(B)).toEqual([forB]);
    expect(await listFor(A)).not.toContain(forB);
    expect((await listFor(A)).length).toBe(3);
  });

  it("лічильник у перемикачі збігається зі списком", async () => {
    expect((await channel(A))?.jobs).toBe((await listFor(A)).length);
    expect((await channel(B))?.jobs).toBe(1);
  });
});

// ── пошта в описі ───────────────────────────────────────────────────────────

describe("ділова пошта в описі", () => {
  let job: string;

  beforeAll(async () => {
    await api.send("PATCH", `/api/youtube/channels/${A}`, { contactEmail: "biz-a@example.com" });
    job = await createJob({ title: "з поштою", description: "Обіцянка відео", channel: A });
  });

  it("опис відео має пошту свого каналу", async () => {
    const { card, channel: target } = await cardOf(job);
    expect(target?.id).toBe(A);
    expect(card.description).toContain("📧 biz-a@example.com");
  });

  it("не схоже на пошту — не приймається", async () => {
    const res = await api.send("PATCH", `/api/youtube/channels/${A}`, { contactEmail: "не пошта" });
    expect(res.status).toBe(400);
  });

  it("змінена пошта каналу доходить і до вже збереженого опису — без другого блоку", async () => {
    await api.send("POST", `/api/jobs/${job}/publish`, { action: "save" });
    await api.send("PATCH", `/api/youtube/channels/${A}`, { contactEmail: "biz-a2@example.com" });

    const { card } = await cardOf(job);
    expect(card.description).toContain("📧 biz-a2@example.com");
    expect(card.description).not.toContain("biz-a@example.com");
    expect(card.description.split("Business Inquiries").length - 1).toBe(1);
  });

  it("відео переводиться на інший канал разом із поштою", async () => {
    await api.send("PATCH", `/api/youtube/channels/${B}`, { contactEmail: "biz-b@example.com" });
    const res = await api.send("POST", `/api/jobs/${job}/publish`, { action: "channel", channel: B });
    expect(res.status).toBe(200);

    const { job: moved, card, channel: target } = await cardOf(job);
    expect(moved.channel_id).toBe(B);
    expect(target?.id).toBe(B);
    expect(card.description).toContain("📧 biz-b@example.com");
    expect(card.description).not.toContain("biz-a2@example.com");
  });

  it("на канал без пошти — без блоку, а не з поштою попереднього", async () => {
    await api.send("PATCH", `/api/youtube/channels/${A}`, { contactEmail: "" });
    await api.send("POST", `/api/jobs/${job}/publish`, { action: "channel", channel: A });

    const { card } = await cardOf(job);
    expect(card.description).not.toContain("Business Inquiries");
    expect(card.description).not.toContain("biz-b@example.com");
    expect(card.description).toContain("Обіцянка відео");
  });

  it("на невідомий канал — відмова", async () => {
    const res = await api.send("POST", `/api/jobs/${job}/publish`, { action: "channel", channel: "UC-nope" });
    expect(res.status).toBe(400);
  });
});

// ── згода, що протухла ──────────────────────────────────────────────────────

describe("протухла згода", () => {
  const C = "UC-cccccccccccccccccccccc";

  beforeAll(() => {
    // Токен доступу вже прострочений — перший же виклик піде його оновлювати.
    seedChannel(C, "Третій", Date.now() + 1, { email: "third@example.com", expiresAt: 0 });
  });

  it("відмова Google записується на канал, і її видно без мережі", async () => {
    google((url) =>
      url.includes("oauth2.googleapis.com/token")
        ? json({ error: "invalid_grant", error_description: "Token has been expired or revoked." }, 400)
        : null,
    );

    const res = await api.send("POST", "/api/analytics/sweep", { channel: C });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("перепідключіть");

    vi.restoreAllMocks();
    const c = await channel(C);
    expect(c?.state).toBe("broken");
    expect(c?.problem).toContain("перепідключіть");
  });

  it("до Google з мертвою згодою більше не стукаємо", async () => {
    let asked = false;
    google(() => {
      asked = true;
      return json({});
    });

    const res = await api.send("POST", "/api/analytics/sweep", { channel: C });
    expect(res.status).toBe(400);
    expect(asked).toBe(false);
  });

  it("публікацію на такий канал спиняє ще кнопка, а не вивантаження", async () => {
    const id = await createJob({ title: "на третій", channel: C });
    // Рендер «є»: кнопка перевіряє лише, що шлях записаний, — файл читає крок.
    api.sqlite
      .prepare("UPDATE jobs SET state_json = ? WHERE id = ?")
      .run(JSON.stringify({ renderPath: "C:/render/video.mp4" }), id);

    const res = await api.send("POST", `/api/jobs/${id}/publish`, { action: "publish" });
    expect(res.status).toBe(409);
    expect(JSON.stringify(res.body)).toContain("Третій");
    expect(JSON.stringify(res.body)).toContain("перепідключіть");
  });

  it("перепідключення знімає позначку", async () => {
    consentGives("third@example.com", { id: C, title: "Третій" });
    await consent({ channel: C });

    const c = await channel(C);
    expect(c?.state).toBe("ok");
    expect(c?.problem).toBe(null);
  });
});

// ── відео, яке прибрали з каналу руками ─────────────────────────────────────

describe("повторна публікація", () => {
  const D = "UC-dddddddddddddddddddddd";

  beforeAll(() => {
    seedChannel(D, "Четвертий", Date.now() + 2, { email: "fourth@example.com" });
  });

  afterEach(() => vi.restoreAllMocks());

  /** Задача, чиє відео колись поїхало на канал, а панель знову показує картку. */
  const published = async (videoId: string) => {
    const id = await createJob({ title: `вже було ${videoId}`, channel: D });
    api.sqlite
      .prepare("UPDATE jobs SET state_json = ? WHERE id = ?")
      .run(
        JSON.stringify({
          renderPath: "C:/render/video.mp4",
          publishVideoId: videoId,
          publishUrl: `https://youtu.be/${videoId}`,
          publishStatus: "private",
        }),
        id,
      );
    return id;
  };

  const stateOf = (id: string) =>
    JSON.parse(
      (api.sqlite.prepare("SELECT state_json FROM jobs WHERE id = ?").get(id) as { state_json: string }).state_json,
    ) as Record<string, unknown>;

  it("відео ще на каналі — удруге не вантажимо", async () => {
    const id = await published("vid-alive");
    google((url) => (url.includes("/youtube/v3/videos") ? json({ items: [{ id: "vid-alive", status: {} }] }) : null));

    const res = await api.send("POST", `/api/jobs/${id}/publish`, { action: "publish" });
    expect(res.status).toBe(409);
    expect(JSON.stringify(res.body)).toContain("вже на каналі");
    expect(stateOf(id).publishVideoId).toBe("vid-alive");
  });

  it("відео видалили з каналу — старий слід забуто, публікація дозволена", async () => {
    const id = await published("vid-gone");
    google((url) => (url.includes("/youtube/v3/videos") ? json({ items: [] }) : null));

    const res = await api.send("POST", `/api/jobs/${id}/publish`, { action: "publish" });
    expect(res.status).toBeLessThan(300);
    const state = stateOf(id);
    expect(state.publishVideoId).toBeUndefined();
    expect(state.publishUrl).toBeUndefined();
    expect(state.publishConfirmed).toBe(true);
  });
});

// ── від'єднати й прибрати ───────────────────────────────────────────────────

describe("від'єднати й прибрати", () => {
  it("підключений канал прибрати не можна — спершу від'єднати", async () => {
    const res = await api.send("DELETE", `/api/youtube/channels/${B}?forget=1`);
    expect(res.status).toBe(409);
  });

  it("від'єднаний канал лишається в списку разом зі своїми відео", async () => {
    const res = await api.send("DELETE", `/api/youtube/channels/${B}`);
    expect(res.status).toBe(200);

    const b = await channel(B);
    expect(b?.state).toBe("off");
    expect(await listFor(B)).toHaveLength(1);
  });

  it("прибраний канал не губить відео — вони йдуть під обраний", async () => {
    await api.send("PATCH", `/api/youtube/channels/${A}`, { active: true });
    const orphans = await listFor(B);

    const res = await api.send("DELETE", `/api/youtube/channels/${B}?forget=1`);
    expect(res.status).toBe(200);
    expect(await channel(B)).toBeUndefined();

    const underA = await listFor(A);
    for (const id of orphans) expect(underA).toContain(id);
  });

  it("повернутий канал забирає свої відео назад — їхній id нікуди не дівся", async () => {
    const before = await listFor(A);
    consentGives("second@example.com", { id: B, title: "Другий" });
    await consent();

    const back = await listFor(B);
    expect(back).toHaveLength(1);
    expect(await listFor(A)).toHaveLength(before.length - 1);
  });

  it("невідомий канал — 404", async () => {
    const res = await api.send("PATCH", "/api/youtube/channels/UC-nope", { active: true });
    expect(res.status).toBe(404);
  });
});
