import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prepareDb } from "./harness";

/**
 * Черга: один слот, три смуги.
 *
 * Правила, заради яких вона написана, досі трималися лише на коментарі у
 * `queue.ts` — а ламаються вони тихо: не помилкою, а тим, що вночі пішла не та
 * задача. Тут вони перевіряються по одному.
 *
 * Сам прогін підмінено: `runJob` тут не робить нічого, поки його не відпустять.
 * Інакше тест пішов би писати сценарій моделлю й зайняв би відеокарту — тобто
 * перевіряв би не чергу, а конвеєр.
 */

const hold = { release: () => {}, started: [] as string[] };

vi.mock("../src/contexts/production/application/pipeline/run", () => ({
  STOPPED_BY_HAND: "зупинено вручну",
  runJob: vi.fn(
    (jobId: string) =>
      new Promise<void>((resolve) => {
        hold.started.push(jobId);
        hold.release = resolve;
      }),
  ),
}));

type Queue = typeof import("../src/contexts/production/application/queue");

let queue: Queue;

/** Чотири задачі, по одній на кожен стан, який впливає на місце в черзі. */
const fixture = async () => {
  const { STEP_KEYS } = await import("../src/platform/config");
  const { createJob } = await import(
    "../src/contexts/production/infrastructure/persistence/jobs.repository"
  );
  const { sqlite } = await import("../src/platform/database/connection");

  const modes = Object.fromEntries(STEP_KEYS.map((k) => [k, "auto"])) as Record<
    (typeof STEP_KEYS)[number],
    "auto"
  >;

  for (const id of ["blocker", "main-fresh", "main-started", "render", "tail"]) {
    createJob({
      id,
      title: id,
      description: "",
      targetSec: 600,
      voice: "daniil",
      musicMode: "pick",
      musicTrack: null,
      musicDurationSec: null,
      modes,
    });
  }

  const done = sqlite.prepare(
    "UPDATE job_steps SET status = 'done' WHERE job_id = ? AND idx <= ?",
  );
  // Позиція визначається першим НЕзробленим кроком: script→main, render→render,
  // thumb→tail. Тому кожній задачі закривається свій відрізок початку списку.
  done.run("main-started", 0); // зроблено сценарій → далі озвучка, смуга main
  done.run("render", 4); // зроблено все до рендеру → смуга render
  done.run("tail", 5); // зроблено й рендер → лишилась мініатюра, смуга tail
};

beforeAll(async () => {
  await prepareDb(fixture);
  queue = await import("../src/contexts/production/application/queue");

  // Слот займає перша задача — інакше кожен наступний виклик одразу забирав би
  // чергу собі, і перевіряти порядок було б ні на чому.
  queue.enqueue("blocker");
  await vi.waitFor(() => expect(hold.started).toContain("blocker"));
});

afterAll(() => {
  hold.release();
});

describe("черга задач", () => {
  it("зайнятий слот видно, і другий раз та сама задача не стає", () => {
    expect(queue.currentJob()).toBe("blocker");
    expect(queue.isRunning("blocker")).toBe(true);

    queue.enqueue("blocker");
    expect(queue.queued()).toEqual([]);
  });

  it("смуги йдуть у порядку «спершу доробити почате»", () => {
    // Ставимо навмисне в зворотному порядку: місце має вирішити смуга, а не
    // черга натискань.
    queue.enqueue("main-fresh");
    queue.enqueue("main-started");
    queue.enqueue("render");
    queue.enqueue("tail");

    expect(queue.queued()).toEqual(["tail", "render", "main-started", "main-fresh"]);
  });

  it("почата задача стоїть перед свіжою в тій самій смузі", () => {
    const started = queue.slotOf("main-started");
    const fresh = queue.slotOf("main-fresh");

    expect(started?.lane).toBe("main");
    expect(fresh?.lane).toBe("main");
    expect(started!.place).toBeLessThan(fresh!.place);
  });

  it("номер наскрізний, а не всередині смуги", () => {
    expect(queue.slotOf("tail")).toEqual({ lane: "tail", place: 1 });
    expect(queue.slotOf("render")).toEqual({ lane: "render", place: 2 });
    expect(queue.slotOf("main-started")).toEqual({ lane: "main", place: 3 });
    expect(queue.slotOf("main-fresh")).toEqual({ lane: "main", place: 4 });
    expect(queue.slotOf("blocker")).toEqual({ lane: "main", place: 0 });
  });

  it("службова робота стоїть за всіма задачами", () => {
    queue.enqueueChore({ id: "bench", title: "пісочниця", run: async () => {} });

    // Четверо чекають, один працює — пісочниця шоста.
    expect(queue.choreSlot("bench")).toEqual({ place: 6 });
    expect(queue.cancelChore("bench")).toBe(true);
    expect(queue.choreSlot("bench")).toBeNull();
  });

  it("зняття з черги прибирає задачу, не чіпаючи решту", () => {
    queue.cancel("render");

    expect(queue.slotOf("render")).toBeNull();
    expect(queue.queued()).toEqual(["tail", "main-started", "main-fresh"]);
    expect(queue.currentJob()).toBe("blocker");
  });

  it("слот звільнився — далі йде та, що ближча до кінця", async () => {
    hold.release();
    await vi.waitFor(() => expect(queue.currentJob()).toBe("tail"));
    expect(queue.queued()).toEqual(["main-started", "main-fresh"]);
  });
});
