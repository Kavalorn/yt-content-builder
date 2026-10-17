import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail, JobSummary } from "@ycb/contracts";
import { ScheduledStarts } from "../src/contexts/production/application/jobs/scheduled-starts.service";
import { startApi, type Api } from "./harness";

/**
 * Відкладений старт: задачу заводять зараз, а в чергу вона стає о призначеній
 * годині — зазвичай коли скинеться п'ятигодинне вікно Claude.
 *
 * Перевіряється те, що інакше з'ясувалось би вранці: задача не пішла раніше
 * (і не впала на ліміті), пішла, коли настав час, і її можна запустити чи
 * спинити, не чекаючи.
 */

let api: Api;

const HOUR = 3_600_000;

const create = async (body: Record<string, unknown>) =>
  api.send("POST", "/api/jobs", { title: "Відкладене", targetSec: 600, ...body });

const created = async (body: Record<string, unknown>): Promise<JobDetail["job"]> => {
  const res = await create(body);
  expect(res.status).toBe(201);
  return (res.body as JobDetail).job;
};

const summary = async (id: string): Promise<JobSummary> =>
  ((await api.ask("/api/jobs")).body as JobSummary[]).find((j) => j.id === id)!;

beforeAll(async () => {
  api = await startApi();
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("відкладений старт задачі", () => {
  it("з часом у майбутньому — заведена, але не в черзі", async () => {
    const startAt = Date.now() + 2 * HOUR;
    const job = await created({ startAt });

    expect(job.status).toBe("scheduled");
    expect(job.state.startAt).toBe(startAt);
    const row = await summary(job.id);
    expect(row.startAt).toBe(startAt);
    expect(row.queue).toBeNull();
  });

  it("минулий час — одразу в черзі", async () => {
    const job = await created({ startAt: Date.now() - HOUR });
    expect(job.status).toBe("pending");
    expect((await summary(job.id)).startAt).toBeNull();
  });

  it("кривий чи задалекий час — відмова словами", async () => {
    expect((await create({ startAt: "завтра" })).status).toBe(400);
    const far = await create({ startAt: Date.now() + 31 * 24 * HOUR });
    expect(far.status).toBe(400);
    expect((far.body as { error: string }).error).toContain("30 днів");
  });

  it("вартовий ставить у чергу тих, чия година настала, і не чіпає решту", async () => {
    const soon = await created({ startAt: Date.now() + HOUR });
    const later = await created({ startAt: Date.now() + 3 * HOUR });

    api.get(ScheduledStarts).startDue(Date.now() + HOUR);

    const started = await summary(soon.id);
    expect(started.status).toBe("pending");
    expect(started.startAt).toBeNull();
    expect((await summary(later.id)).status).toBe("scheduled");
  });

  it("«продовжити» на запланованій — старт одразу", async () => {
    const job = await created({ startAt: Date.now() + HOUR });
    const res = await api.send("POST", `/api/jobs/${job.id}/resume`);
    expect(res.status).toBe(200);
    const after = (res.body as JobDetail).job;
    expect(after.status).toBe("pending");
    expect(after.state.startAt).toBeUndefined();
  });

  it("спинена запланована сама вже не піде", async () => {
    const job = await created({ startAt: Date.now() + HOUR });
    const res = await api.send("POST", `/api/jobs/${job.id}/cancel`);
    const after = (res.body as JobDetail).job;
    expect(after.status).toBe("cancelled");
    expect(after.state.startAt).toBeUndefined();

    api.get(ScheduledStarts).startDue(Date.now() + 2 * HOUR);
    expect((await summary(job.id)).status).toBe("cancelled");
  });
});
