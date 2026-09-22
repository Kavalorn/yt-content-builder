import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ModelInfo, ProfilesPayload } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Застава від випадкових витрат — на рівні HTTP.
 *
 * Питання «це платна модель, ви впевнені?» ставить панель, але покладатись на
 * панель не можна: вкладка, відкрита зі вчора, не знає про сьогоднішні правила,
 * а запит можна надіслати й повз неї. Тому перевірка стоїть на сервері, і
 * перевіряється саме вона.
 *
 * Друга половина — придатність. Модель без картинок на кроці мініатюри не
 * «спрацює гірше», вона не спрацює зовсім: там треба подивитись на кадри. Такий
 * вибір має відхилятись при виборі, а не через годину в журналі кроку.
 *
 * Моделі беруться з каталогу живцем, а не вписані іменами: каталог приходить із
 * пакета pi й міняється з кожним його оновленням.
 */

let api: Api;
let catalog: ModelInfo[];

const find = (predicate: (m: ModelInfo) => boolean): ModelInfo => {
  const model = catalog.find(predicate);
  if (!model) throw new Error("у каталозі немає моделі для цієї перевірки");
  return model;
};

const job = (profiles: Record<string, unknown>, confirmPaid?: boolean) => ({
  title: "перевірка вибору",
  targetSec: 60,
  profiles,
  ...(confirmPaid === undefined ? {} : { confirmPaid }),
});

beforeAll(async () => {
  api = await startApi();
  catalog = ((await api.ask("/api/defaults")).body as ProfilesPayload).models;
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("вибір моделі через HTTP", () => {
  it("платна модель без підтвердження — відмова з ціною", async () => {
    const paid = find((m) => m.confirm);
    const { status, body } = await api.send(
      "POST",
      "/api/jobs",
      job({ publish: { provider: paid.provider, model: paid.id } }),
    );

    expect(status).toBe(409);
    expect(String((body as { error: string }).error)).toContain(`$${paid.price.input}`);
  });

  it("з підтвердженням — приймається", async () => {
    const paid = find((m) => m.confirm);
    const { status, body } = await api.send(
      "POST",
      "/api/jobs",
      job({ publish: { provider: paid.provider, model: paid.id } }, true),
    );

    expect(status).toBe(201);
    const id = (body as { job: { id: string } }).job.id;
    const profiles = (await api.ask(`/api/jobs/${id}/profiles`)).body as ProfilesPayload;
    expect(profiles.profiles.publish).toMatchObject({ provider: paid.provider, model: paid.id });
  });

  it("безкоштовна — без жодних питань", async () => {
    const free = find((m) => m.free && !m.confirm);
    const { status } = await api.send(
      "POST",
      "/api/jobs",
      job({ publish: { provider: free.provider, model: free.id } }),
    );
    expect(status).toBe(201);
  });

  it("модель без картинок не стає суддею мініатюр", async () => {
    const blind = find((m) => m.free && !m.vision);
    const { status, body } = await api.send(
      "POST",
      "/api/jobs",
      job({ thumb: { provider: blind.provider, model: blind.id } }),
    );

    expect(status).toBe(400);
    expect(String((body as { error: string }).error)).toContain("не приймає картинки");
  });

  it("вигадані провайдер і модель відхиляються", async () => {
    const wrongProvider = await api.send(
      "POST",
      "/api/jobs",
      job({ publish: { provider: "openai", model: "gpt-9" } }),
    );
    expect(wrongProvider.status).toBe(400);
    expect(String((wrongProvider.body as { error: string }).error)).toContain("невідомий провайдер");

    const wrongModel = await api.send(
      "POST",
      "/api/jobs",
      job({ publish: { provider: "groq", model: "нема-такої" } }),
    );
    expect(wrongModel.status).toBe(400);
    expect(String((wrongModel.body as { error: string }).error)).toContain("не знає моделі");
  });

  /*
   * Панель правки композиції надсилає одну модель на всі види виклику, без
   * провайдера. Якщо записати таку модель поверх старого провайдера, у базі
   * з'явиться пара, якої не існує, — і крок упаде вже під час прогону.
   */
  it("модель без провайдера не лягає поверх чужого", async () => {
    const free = find((m) => m.free && m.provider === "openrouter");
    const created = await api.send(
      "POST",
      "/api/jobs",
      job({ scenes: { provider: free.provider, model: free.id } }),
    );
    const id = (created.body as { job: { id: string } }).job.id;

    const { status, body } = await api.send("PATCH", `/api/jobs/${id}/profiles`, {
      model: "sonnet",
      effort: "low",
    });

    expect(status).toBe(200);
    const profiles = (body as { profiles: ProfilesPayload["profiles"] }).profiles;
    expect(profiles.scenes).toMatchObject({ provider: "anthropic", model: "sonnet", effort: "low" });
  });

  it("вибір по видах виклику лягає кожен у своє місце", async () => {
    const created = await api.send("POST", "/api/jobs", job({}));
    const id = (created.body as { job: { id: string } }).job.id;
    const free = find((m) => m.free && m.vision);

    const { body } = await api.send("PATCH", `/api/jobs/${id}/profiles`, {
      thumb: { provider: free.provider, model: free.id },
      scenes: { provider: "anthropic", model: "opus", effort: "high" },
    });

    const profiles = (body as { profiles: ProfilesPayload["profiles"] }).profiles;
    expect(profiles.thumb).toMatchObject({ provider: free.provider, model: free.id });
    expect(profiles.scenes).toMatchObject({ provider: "anthropic", model: "opus", effort: "high" });
    // Те, чого не чіпали, лишається типовим із конфігу.
    expect(profiles.publish?.overridden).toBe(false);
  });
});
