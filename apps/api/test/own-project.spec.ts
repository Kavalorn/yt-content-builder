import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { QuotaState, YouTubeStatus } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Свій проєкт Google Cloud у каналу — своя квота.
 *
 * Квота належить проєкту, а не каналу: канали спільного проєкту ділять десять
 * тисяч одиниць, тобто шість вивантажень на всіх. Канал зі своїм проєктом має
 * свої шість. Перевіряється весь шлях: файл client_secret → згода через цей
 * клієнт → токени від нього ж → витрати в його квоту, а не в спільну.
 */

let api: Api;

const OWN_ID = "555555555555-owncli.apps.googleusercontent.com";
const OWN_PROJECT = "555555555555";
const CHANNEL = "UC-own-project-ccccccccc";

const clientFile = {
  web: {
    client_id: OWN_ID,
    client_secret: "own-secret",
    redirect_uris: ["http://localhost:4321/api/youtube/callback"],
  },
};

const status = async () => (await api.ask("/api/youtube")).body as YouTubeStatus;
const quota = async (channel?: string) =>
  (await api.ask(`/api/youtube/quota${channel ? `?channel=${channel}` : ""}`)).body as QuotaState;

/** Що пішло на сторінку токенів Google — щоб бачити, чиїм клієнтом. */
const tokenRequests: URLSearchParams[] = [];

function google() {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.includes("googleapis.com")) return real(input as never, init);

    const json = (body: unknown) =>
      Promise.resolve(new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } }));

    if (url.includes("oauth2.googleapis.com/token")) {
      tokenRequests.push(new URLSearchParams(String(init?.body ?? "")));
      return json({
        access_token: "own-access",
        refresh_token: "own-refresh",
        expires_in: 3600,
        scope: "https://www.googleapis.com/auth/youtube openid email",
      });
    }
    if (url.includes("/channels") && url.includes("mine=true")) {
      return json({ items: [{ id: CHANNEL, snippet: { title: "Свій проєкт" } }] });
    }
    throw new Error(`тест не чекав запиту до ${url}`);
  });
}

beforeAll(async () => {
  process.env.YOUTUBE_CLIENT_ID = "shared-client";
  process.env.YOUTUBE_CLIENT_SECRET = "shared-secret";
  api = await startApi();
}, 60_000);

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await api?.close();
});

describe("свій проєкт Google Cloud", () => {
  let consentUrl: URL;

  it("файл client_secret приймається як є — і назад іде лише посилання на згоду", async () => {
    const res = await api.send("POST", "/api/youtube/clients", { json: JSON.stringify(clientFile) });
    expect(res.status).toBe(200);

    const body = res.body as { clientId: string; project: string; url: string; redirectListed: boolean };
    expect(body.clientId).toBe(OWN_ID);
    expect(body.project).toBe(OWN_PROJECT);
    // Адреса повернення в файлі та сама, що в нас, — попереджати нема про що.
    expect(body.redirectListed).toBe(true);
    // Секрет назад не повертається ніколи.
    expect(JSON.stringify(res.body)).not.toContain("own-secret");

    consentUrl = new URL(body.url);
    expect(consentUrl.searchParams.get("client_id")).toBe(OWN_ID);
  });

  it("клієнт лягає в теку секретів, а панель бачить лише його id", async () => {
    const dir = path.join(process.env.YCB_SECRETS_DIR!, "youtube-clients");
    expect(readdirSync(dir)).toHaveLength(1);
    expect(readFileSync(path.join(dir, readdirSync(dir)[0]!), "utf8")).toContain("own-secret");

    const s = await status();
    expect(s.clients).toEqual([{ clientId: OWN_ID, project: OWN_PROJECT }]);
    expect(JSON.stringify(s)).not.toContain("own-secret");
  });

  it("код згоди міняється на токени тим самим клієнтом — і канал запам'ятовує проєкт", async () => {
    google();
    const res = await fetch(
      `${api.base}/api/youtube/callback?code=own-code&state=${consentUrl.searchParams.get("state")}`,
    );
    expect(res.status).toBe(200);

    expect(tokenRequests.at(-1)?.get("client_id")).toBe(OWN_ID);
    expect(tokenRequests.at(-1)?.get("client_secret")).toBe("own-secret");

    const channel = (await status()).channels.find((c) => c.id === CHANNEL);
    expect(channel?.client).toEqual({ own: true, project: OWN_PROJECT, clientId: OWN_ID });
  });

  it("витрата на підключення пішла в квоту свого проєкту, а не в спільну", async () => {
    const own = await quota(CHANNEL);
    expect(own.project).toBe(OWN_PROJECT);
    expect(own.spent).toBe(1);

    // Спільна квота — записи без проєкту — не зрушила.
    const shared = api.sqlite
      .prepare("SELECT coalesce(sum(cost), 0) AS n FROM youtube_quota WHERE project IS NULL")
      .get() as { n: number };
    expect(shared.n).toBe(0);
  });

  it("перепідключення без явного вибору лишає канал на його проєкті", async () => {
    const { body } = await api.send("POST", "/api/youtube/auth", { channel: CHANNEL });
    expect(new URL((body as { url: string }).url).searchParams.get("client_id")).toBe(OWN_ID);
  });

  it("а з client: null — веде через спільний", async () => {
    const { body } = await api.send("POST", "/api/youtube/auth", { channel: CHANNEL, client: null });
    expect(new URL((body as { url: string }).url).searchParams.get("client_id")).toBe("shared-client");
  });

  it("оновлення токена йде власним клієнтом — інший його не прийняв би", async () => {
    // Токен доступу прострочено: наступний запит мусить оновити його.
    api.sqlite
      .prepare("UPDATE youtube_channels SET tokens_json = json_set(tokens_json, '$.expiresAt', 0) WHERE id = ?")
      .run(CHANNEL);

    google();
    const res = await api.send("POST", `/api/youtube/channels/${CHANNEL}/refresh`);
    expect(res.status).toBe(200);
    expect(tokenRequests.at(-1)?.get("grant_type")).toBe("refresh_token");
    expect(tokenRequests.at(-1)?.get("client_id")).toBe(OWN_ID);
    expect((await quota(CHANNEL)).spent).toBe(2);
  });

  it("не client_secret — відмова словами, і нічого не записано", async () => {
    const res = await api.send("POST", "/api/youtube/clients", { json: "{\"hello\": 1}" });
    expect(res.status).toBe(400);
    expect(existsSync(path.join(process.env.YCB_SECRETS_DIR!, "youtube-clients"))).toBe(true);
    expect(readdirSync(path.join(process.env.YCB_SECRETS_DIR!, "youtube-clients"))).toHaveLength(1);
  });

  /*
   * Новий канал через свій проєкт, а в Google обрали акаунт каналу, що вже є.
   * Так людина бачила «Готово», вкладка закривалась, а нового каналу не було —
   * і старий мовчки переїжджав на чужий проєкт.
   */
  it("новий канал через інший проєкт, а Google віддав підключений — старий лишається на своєму", async () => {
    const other = { web: { ...clientFile.web, client_id: "666666666666-other.apps.googleusercontent.com" } };
    const { body } = await api.send("POST", "/api/youtube/clients", { json: JSON.stringify(other) });
    const state = new URL((body as { url: string }).url).searchParams.get("state");

    google();
    const res = await fetch(`${api.base}/api/youtube/callback?code=other-code&state=${state}`);
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("новий канал не додано");

    const s = await status();
    expect(s.channels).toHaveLength(1);
    expect(s.channels[0]?.client.clientId).toBe(OWN_ID);
  });

  it("новий канал через той самий проєкт, а Google віддав підключений — згода оновлена, вкладка не закривається", async () => {
    const { body } = await api.send("POST", "/api/youtube/auth", { channel: null, client: OWN_ID });
    const state = new URL((body as { url: string }).url).searchParams.get("state");

    google();
    const res = await fetch(`${api.base}/api/youtube/callback?code=same-code&state=${state}`);
    const page = await res.text();
    expect(page).toContain("Нового каналу не додано");
    expect(page).not.toContain("window.close");

    const s = await status();
    expect(s.channels).toHaveLength(1);
    expect(s.channels[0]?.client.clientId).toBe(OWN_ID);
  });
});
