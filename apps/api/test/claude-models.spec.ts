import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ClaudeCatalogState, ClaudeLoginState, ProfilesPayload } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Моделі підписки: маршрути звірки з Claude Code.
 *
 * У тестах живий CLI не питається (`YCB_NO_LIVE_CATALOG`), тож тут видно
 * поведінку до першої звірки: вбудований список, чесна відмова на «перевірити»
 * й «оновити» — і жодного запущеного `claude`.
 */

let api: Api;

const state = async () => (await api.ask("/api/models/claude")).body as ClaudeCatalogState;

beforeAll(async () => {
  api = await startApi();
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("моделі підписки Claude", () => {
  it("до першої звірки — вбудований список, оновлення самостійне ввімкнене", async () => {
    const s = await state();
    expect(s).toMatchObject({
      version: null,
      checkedAt: null,
      models: 3,
      waiting: [],
      autoUpdate: true,
      checking: false,
      updating: false,
      lastUpdate: null,
    });
  });

  it("вбудований список — псевдоніми з цінами реєстру: Sonnet 5 за $2/$10", async () => {
    const payload = (await api.ask("/api/defaults")).body as ProfilesPayload;
    const claude = payload.models.filter((m) => m.provider === "anthropic");
    expect(claude.map((m) => m.id).sort()).toEqual(["haiku", "opus", "sonnet"]);
    expect(claude.find((m) => m.id === "sonnet")!.price).toMatchObject({ input: 2, output: 10 });
    expect(claude.find((m) => m.id === "haiku")!.efforts).toEqual([]);
  });

  it("«перевірити» в тестах не запускає CLI, а каже чому", async () => {
    const res = await api.send("POST", "/api/models/claude/check");
    expect(res.status).toBe(201);
    const s = res.body as ClaudeCatalogState;
    expect(s.error).toContain("вимкнене");
    expect(s.checkedAt).toBeNull();
  });

  it("«оновити» — теж: оновлення не починається", async () => {
    const res = await api.send("POST", "/api/models/claude/update");
    const body = res.body as ClaudeCatalogState & { note?: string };
    expect(body.note).toContain("вимкнене");
    expect(body.updating).toBe(false);
    expect(body.lastUpdate).toBeNull();
  });

  it("вхід в акаунт — теж: `claude auth login` не запускається, і код без входу не приймається", async () => {
    const idle = (await api.ask("/api/models/claude/login")).body as ClaudeLoginState;
    expect(idle).toEqual({ phase: "idle", url: null, note: null, problem: null });

    const started = (await api.send("POST", "/api/models/claude/login")).body as ClaudeLoginState;
    expect(started.phase).toBe("failed");
    expect(started.note).toContain("вимкнений");
    expect(started.url).toBeNull();

    const code = await api.send("POST", "/api/models/claude/login/code", { code: "abc#def" });
    expect(code.status).toBe(400);

    const cancelled = (await api.send("DELETE", "/api/models/claude/login")).body as ClaudeLoginState;
    expect(cancelled.phase).toBe("failed");
  });

  it("самостійне оновлення вимикається й пам'ятається", async () => {
    const off = (await api.send("PATCH", "/api/models/claude", { autoUpdate: false })).body as ClaudeCatalogState;
    expect(off.autoUpdate).toBe(false);
    expect((await state()).autoUpdate).toBe(false);

    await api.send("PATCH", "/api/models/claude", { autoUpdate: true });
    expect((await state()).autoUpdate).toBe(true);
  });
});
