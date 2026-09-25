import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Profile } from "@ycb/contracts";
import type { CallSpec } from "../src/contexts/assistant/domain/ports/model-engine.port";

/**
 * Переклад виклику в прапорці `claude`.
 *
 * Список зайвих інструментів переїхав зі кроку сцен у рушій — і це саме те
 * місце, де помилку не видно. Зайвий `Task` у дозволених коштує грошей на
 * кожному ході, а втрачений `Read` ламає крок мініатюри аж під час прогону.
 * Тому тут перевіряється не поведінка Claude, а рівно наш переклад.
 */

const claude = vi.hoisted(() => ({ runClaude: vi.fn() }));
vi.mock("../src/contexts/assistant/infrastructure/cli/claude-cli", () => claude);

type Engine = typeof import("../src/contexts/assistant/infrastructure/cli/cli.engine");
let CliEngine: Engine["CliEngine"];

const PROFILE: Profile = {
  provider: "anthropic",
  model: "sonnet",
  effort: "high",
  overridden: false,
};

const spec = (patch: Partial<CallSpec> = {}): CallSpec => ({
  prompt: "напиши щось",
  cwd: "F:/projects/video",
  tools: "none",
  ...patch,
});

/** Що саме поїхало в CLI на останньому виклику. */
async function optionsOf(patch: Partial<CallSpec> = {}) {
  claude.runClaude.mockClear();
  claude.runClaude.mockResolvedValue({
    result: "",
    costUsd: 0,
    durationMs: 0,
    sessionId: null,
    numTurns: 0,
    usage: { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 },
    model: null,
  });
  await new CliEngine().run(PROFILE, spec(patch));
  return claude.runClaude.mock.calls[0]![0] as {
    tools?: string[];
    settings?: Record<string, unknown>;
    allowedTools?: string[];
    disallowedTools: string[];
    model: string;
    effort?: string;
    strictMcpConfig: boolean;
  };
}

beforeAll(async () => {
  ({ CliEngine } = await import("../src/contexts/assistant/infrastructure/cli/cli.engine"));
});

describe("рушій CLI", () => {
  it("модель і глибина беруться з профілю", async () => {
    const opts = await optionsOf();
    expect(opts.model).toBe("sonnet");
    expect(opts.effort).toBe("high");
  });

  it("без інструментів — порожній дозвіл, а не «усі»", async () => {
    expect((await optionsOf({ tools: "none" })).allowedTools).toEqual([]);
  });

  /*
   * Порожній дозвіл інструментів не вимикає: у режимі `bypassPermissions`
   * дозволяти нема чого, і модель бачила б оболонку й запис на диск. Для
   * виклику з чужим текстом у промпті (стаття для короткого змісту) це різниця
   * між «вказівка на сторінці лишилась словами» і «виконалась на машині».
   */
  it("без інструментів — жодного інструмента в сесії взагалі", async () => {
    expect((await optionsOf({ tools: "none" })).tools).toEqual([]);
    expect((await optionsOf({ tools: "read-only" })).tools).toBeUndefined();
    expect((await optionsOf({ tools: "coding" })).tools).toBeUndefined();
  });

  /*
   * Окремого прапорця на міркування в CLI немає — лише налаштування. Заміряно
   * на Haiku: переказ статті з міркуваннями — сім тисяч токенів і хвилина,
   * без них — секунди.
   */
  it("без міркувань — налаштуванням на один виклик; інакше нічого не міняється", async () => {
    expect((await optionsOf({ thinking: false })).settings).toEqual({ alwaysThinkingEnabled: false });
    expect((await optionsOf()).settings).toBeUndefined();
    expect((await optionsOf({ thinking: true })).settings).toBeUndefined();
  });

  it("тільки читання — рівно `Read`", async () => {
    expect((await optionsOf({ tools: "read-only" })).allowedTools).toEqual(["Read"]);
  });

  it("повний набір нічого не звужує", async () => {
    expect((await optionsOf({ tools: "coding" })).allowedTools).toBeUndefined();
  });

  /*
   * Тринадцять тисяч токенів системного промпту на кожному ході — саме стільки
   * коштували інструменти, якими конвеєр не користується. Міряно.
   */
  it("шум вимкнений завжди, разом із підагентами", async () => {
    const opts = await optionsOf({ tools: "coding" });
    expect(opts.disallowedTools).toContain("Task");
    expect(opts.disallowedTools).toContain("NotebookEdit");
    expect(opts.strictMcpConfig).toBe(true);
  });

  it("веб вимкнений, поки крок його не попросив", async () => {
    const without = await optionsOf({ tools: "coding" });
    expect(without.disallowedTools).toContain("WebFetch");
    expect(without.disallowedTools).toContain("WebSearch");

    const withWeb = await optionsOf({ tools: "coding", web: true });
    expect(withWeb.disallowedTools).not.toContain("WebFetch");
    expect(withWeb.disallowedTools).not.toContain("WebSearch");
    // Решта шуму лишається вимкненою і тоді.
    expect(withWeb.disallowedTools).toContain("Task");
  });
});
