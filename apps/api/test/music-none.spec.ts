import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Задача без музики: крок «Музика» йде сам, бо підтверджувати там нічого, а
 * невідомий режим — відмова, а не тихе «згенерувати» на години GPU.
 */

let api: Api;

const create = (body: Record<string, unknown>) =>
  api.send("POST", "/api/jobs", { title: "Без музики", targetSec: 600, ...body });

beforeAll(async () => {
  api = await startApi();
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("режим музики", () => {
  it("`none` — задача заводиться, крок музики без підтвердження", async () => {
    const res = await create({ musicMode: "none", modes: { music: "confirm" } });
    expect(res.status).toBe(201);
    const { job, steps } = res.body as JobDetail;
    expect(job.music_mode).toBe("none");
    expect(steps.find((s) => s.key === "music")?.mode).toBe("auto");
  });

  it("з музикою вибір режиму кроку лишається за людиною", async () => {
    const res = await create({ musicMode: "pick", modes: { music: "confirm" } });
    expect((res.body as JobDetail).steps.find((s) => s.key === "music")?.mode).toBe("confirm");
  });

  it("невідомий режим — 400 словами", async () => {
    const res = await create({ musicMode: "silence" });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("невідомий режим музики");
  });
});
