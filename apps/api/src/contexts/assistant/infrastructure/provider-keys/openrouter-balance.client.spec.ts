import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenRouterBalanceClient } from "./openrouter-balance.client";

/**
 * Баланс і безкоштовні запити OpenRouter — з двох сторінок. Лічильник
 * безкоштовних приходить у `/key` полем `free_model_daily_requests`; його немає
 * або він кривий — панель показує прочерк, а не «0 із 0».
 */

function google(key: Record<string, unknown> | null) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: string | URL | Request) => {
    const url = String(input);
    const json = (data: unknown) => new Response(JSON.stringify({ data }), { headers: { "content-type": "application/json" } });
    if (url.endsWith("/credits")) return json({ total_credits: 12, total_usage: 0.75 });
    if (url.endsWith("/key")) return key ? json(key) : new Response("", { status: 500 });
    throw new Error(`тест не чекав запиту до ${url}`);
  });
}

afterEach(() => vi.restoreAllMocks());

describe("баланс OpenRouter", () => {
  it("баланс, витрати за день і безкоштовні запити", async () => {
    google({ usage_daily: 0.01, free_model_daily_requests: { used: 25, limit: 1000, remaining: 975 } });
    expect(await new OpenRouterBalanceClient().balance("k")).toEqual({
      balance: 11.25,
      credits: 12,
      today: 0.01,
      free: { used: 25, limit: 1000 },
    });
  });

  it("без лічильника — `null`, а баланс є", async () => {
    google({ usage_daily: 0 });
    const value = await new OpenRouterBalanceClient().balance("k");
    expect(value.free).toBe(null);
    expect(value.balance).toBe(11.25);
  });

  it("`/key` упав — баланс однаково є", async () => {
    google(null);
    expect(await new OpenRouterBalanceClient().balance("k")).toMatchObject({ today: null, free: null });
  });

  it("криві числа й нульовий ліміт — не лічильник", () => {
    expect(OpenRouterBalanceClient.free({ free_model_daily_requests: { used: "x", limit: 50 } })).toBe(null);
    expect(OpenRouterBalanceClient.free({ free_model_daily_requests: { used: 0, limit: 0 } })).toBe(null);
    expect(OpenRouterBalanceClient.free({ free_model_daily_requests: { used: 3, limit: 50 } })).toEqual({ used: 3, limit: 50 });
  });
});
