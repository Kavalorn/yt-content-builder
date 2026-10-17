import { describe, expect, it } from "vitest";
import { JobStart, START_MAX_AHEAD_MS } from "./job-start";

const NOW = 1_790_000_000_000;

describe("час старту задачі", () => {
  it("без часу — одразу", () => {
    expect(JobStart.parse(undefined, NOW)).toEqual({ ok: true, value: null });
    expect(JobStart.parse(null, NOW)).toEqual({ ok: true, value: null });
  });

  it("майбутній час — він і є", () => {
    expect(JobStart.parse(NOW + 3_600_000, NOW)).toEqual({ ok: true, value: NOW + 3_600_000 });
  });

  it("минулий чи теперішній — одразу, а не відмова", () => {
    expect(JobStart.parse(NOW - 60_000, NOW)).toEqual({ ok: true, value: null });
    expect(JobStart.parse(NOW, NOW)).toEqual({ ok: true, value: null });
  });

  it("не число — відмова", () => {
    expect(JobStart.parse("завтра", NOW).ok).toBe(false);
    expect(JobStart.parse(Number.NaN, NOW).ok).toBe(false);
  });

  it("задалеко — відмова", () => {
    expect(JobStart.parse(NOW + START_MAX_AHEAD_MS, NOW).ok).toBe(true);
    expect(JobStart.parse(NOW + START_MAX_AHEAD_MS + 1, NOW).ok).toBe(false);
  });
});
