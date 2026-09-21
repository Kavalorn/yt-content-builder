import { beforeAll, describe, expect, it, vi } from "vitest";
import { FROZEN } from "./frozen";
import { prepareDb } from "./harness";

/**
 * Скільки крок ПРАЦЮВАВ.
 *
 * Не «скільки минуло від початку до кінця»: крок із підтвердженням закінчується
 * тоді, коли людина натиснула «продовжити», і різниця буває нічною — у картці
 * колись стояло «959 хв» у кроку, який працював чотири. Тому час накопичується
 * при кожному ВИХОДІ зі стану «працює», а очікування в нього не входить.
 *
 * Перевірка окремим файлом, бо саме цей запит найлегше зіпсувати непомітно:
 * помилка тут не падає, а тихо псує прогноз і статистику.
 */

type Repo = typeof import("../src/contexts/production/infrastructure/persistence/jobs.repository");

let repo: Repo;

const MINUTE = 60_000;

/** Зсунути заморожений час уперед: тести говорять про тривалість. */
const advance = (ms: number) => vi.setSystemTime(new Date(Date.now() + ms));

beforeAll(async () => {
  await prepareDb(async (sqlite) => {
    const { STEP_KEYS } = await import("../src/platform/config");
    const { createJob } = await import(
      "../src/contexts/production/infrastructure/persistence/jobs.repository"
    );
    const modes = Object.fromEntries(STEP_KEYS.map((k) => [k, "auto"])) as Record<
      (typeof STEP_KEYS)[number],
      "auto"
    >;
    createJob({
      id: "job",
      title: "Задача",
      description: "",
      targetSec: 600,
      voice: "daniil",
      musicMode: "pick",
      musicTrack: null,
      musicDurationSec: null,
      modes,
    });
    void sqlite;
  });
  repo = await import("../src/contexts/production/infrastructure/persistence/jobs.repository");
});

describe("облік часу кроку", () => {
  it("починає з нуля", () => {
    const step = repo.getStep("job", "script")!;
    expect(step.worked_ms).toBe(0);
    expect(step.started_at).toBeNull();
    expect(step.status).toBe("pending");
  });

  it("зараховує час при виході з роботи, а не при вході", () => {
    repo.setStepStatus("job", "script", "running");
    expect(repo.getStep("job", "script")!.worked_ms).toBe(0);

    advance(20 * MINUTE);
    repo.setStepStatus("job", "script", "waiting");

    expect(repo.getStep("job", "script")!.worked_ms).toBe(20 * MINUTE);
  });

  it("очікування людини в роботу не зараховується", () => {
    advance(8 * 60 * MINUTE); // ніч біля екрана без людини
    repo.setStepStatus("job", "script", "waiting");

    expect(repo.getStep("job", "script")!.worked_ms).toBe(20 * MINUTE);
  });

  it("повторний запуск додається до попереднього часу", () => {
    repo.setStepStatus("job", "script", "running");
    advance(5 * MINUTE);
    repo.setStepStatus("job", "script", "done");

    expect(repo.getStep("job", "script")!.worked_ms).toBe(25 * MINUTE);
    expect(repo.getStep("job", "script")!.status).toBe("done");
  });

  it("мітка початку — про останній прогін, а не про перший", () => {
    // Це навмисно: `started_at` каже, коли крок почав працювати ЗАРАЗ, і на
    // ньому тримається лічильник у картці. Сума ж роботи живе окремо, у
    // `worked_ms`, — саме тому перезапуск не з'їдає вже зароблений час.
    const step = repo.getStep("job", "script")!;
    expect(step.started_at).toBeGreaterThan(FROZEN.getTime());
    expect(step.finished_at).toBe(Date.now());
    expect(step.worked_ms).toBe(25 * MINUTE);
  });

  it("скидання з кроку обнуляє його час і просить зробити заново", () => {
    repo.resetFrom("job", "script");

    const script = repo.getStep("job", "script")!;
    expect(script.worked_ms).toBe(0);
    expect(script.status).toBe("pending");
    expect(script.started_at).toBeNull();
    expect(script.redo).toBe(1);

    // І наступні кроки теж: переписаний сценарій міняє все, що з нього росте.
    expect(repo.getStep("job", "voice")!.redo).toBe(1);
  });

  it("правка задачі оновлює мітку часу, а не тільки поле", () => {
    const before = repo.getJob("job")!.updated_at;
    advance(MINUTE);
    repo.patchJob("job", { slug: "novyj-slug" });

    const after = repo.getJob("job")!;
    expect(after.slug).toBe("novyj-slug");
    expect(after.updated_at).toBeGreaterThan(before);
  });

  it("вартість додається і до кроку, і до задачі", () => {
    repo.addCost("job", "script", 0.42);
    repo.addCost("job", "script", 0.08);

    expect(repo.getJob("job")!.cost_usd).toBeCloseTo(0.5, 6);
    expect(repo.getStep("job", "script")!.cost_usd).toBeCloseTo(0.5, 6);
  });

  it("стан задачі зливається, а не заміщається", () => {
    repo.patchState("job", { videoNo: 17 });
    repo.patchState("job", { voiceSec: 940 });

    expect(repo.getState("job")).toMatchObject({ videoNo: 17, voiceSec: 940 });
  });
});
