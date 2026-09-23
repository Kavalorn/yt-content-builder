import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ProfilePreset, ProfilesPayload } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Набори моделей: заводяться, правляться, прибираються й обираються.
 *
 * Поки їх не правили, список — з `config.json`. З першої правки він живе в
 * базі, і прибраний набір не воскресає з конфігу. Вибір моделей у наборі
 * перевіряється тим самим правилом, що й у панелі задачі: набір, який ніде не
 * застосується, у список не потрапляє.
 */

let api: Api;

const presets = async () => (await api.ask("/api/presets")).body as ProfilePreset[];

const choice = (model: string, effort: string | null = "high") => ({ provider: "anthropic", model, effort });

beforeAll(async () => {
  api = await startApi();
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("набори моделей", () => {
  let fromConfig: string[] = [];

  it("поки не правили — ті, що в config.json, розгорнуті на всі чотири види", async () => {
    const list = await presets();
    fromConfig = list.map((p) => p.id);
    expect(fromConfig.length).toBeGreaterThan(0);
    for (const preset of list) {
      expect(Object.keys(preset.profiles).sort()).toEqual(["publish", "scenes", "script", "thumb"]);
    }
  });

  it("новий набір заводиться в кінець списку", async () => {
    const res = await api.send("POST", "/api/presets", {
      label: "Sonnet test",
      note: "перевірка",
      profiles: {
        script: choice("sonnet"),
        scenes: choice("opus", "max"),
        thumb: choice("sonnet", "medium"),
        publish: choice("haiku", "low"),
      },
    });
    expect(res.status).toBe(201);

    const list = res.body as ProfilePreset[];
    const made = list.at(-1)!;
    expect(made.id).toBe("sonnet-test");
    expect(made.label).toBe("Sonnet test");
    expect(made.note).toBe("перевірка");
    expect(made.profiles.scenes).toEqual({ provider: "anthropic", model: "opus", effort: "max" });
  });

  it("з'являється там же, звідки набори бере панель вибору моделі", async () => {
    const payload = (await api.ask("/api/defaults")).body as ProfilesPayload;
    expect(payload.presets.map((p) => p.id)).toContain("sonnet-test");
  });

  it("правка міняє назву, не чіпаючи моделей", async () => {
    const res = await api.send("PATCH", "/api/presets/sonnet-test", { label: "Перейменований" });
    expect(res.status).toBe(200);
    const made = (res.body as ProfilePreset[]).find((p) => p.id === "sonnet-test")!;
    expect(made.label).toBe("Перейменований");
    expect(made.profiles.publish?.model).toBe("haiku");
  });

  it("модель, якої немає, у набір не записується", async () => {
    const res = await api.send("PATCH", "/api/presets/sonnet-test", {
      profiles: { script: choice("no-such-model") },
    });
    expect(res.status).toBe(400);
    const made = (await presets()).find((p) => p.id === "sonnet-test")!;
    expect(made.profiles.script?.model).toBe("sonnet");
  });

  it("без назви чи без жодної моделі — відмова", async () => {
    expect((await api.send("POST", "/api/presets", { profiles: { script: choice("sonnet") } })).status).toBe(400);
    expect((await api.send("POST", "/api/presets", { label: "Порожній", profiles: {} })).status).toBe(400);
  });

  it("прибраний набір із конфігу не воскресає", async () => {
    const first = fromConfig[0]!;
    const res = await api.send("DELETE", `/api/presets/${first}`);
    expect(res.status).toBe(200);
    expect((await presets()).map((p) => p.id)).not.toContain(first);

    // Нове читання — те саме: список уже живе в базі, а не в конфігу.
    expect((await presets()).map((p) => p.id)).not.toContain(first);
  });

  it("невідомий набір — 404, а не тиха удача", async () => {
    expect((await api.send("DELETE", "/api/presets/nope")).status).toBe(404);
    expect((await api.send("PATCH", "/api/presets/nope", { label: "x" })).status).toBe(404);
  });

  it("«Скасувати» після прибирання ставить набір туди, звідки прибрали", async () => {
    const before = await presets();
    // Із середини списку й лише на підписці: каталог Claude є завжди, а крайній
    // набір повернувся б на місце й без номера.
    const at = before.findIndex(
      (p, i) =>
        i > 0 &&
        i < before.length - 1 &&
        Object.values(p.profiles).every((c) => c.provider === "anthropic"),
    );
    expect(at).toBeGreaterThan(0);
    const gone = before[at]!;

    expect((await api.send("DELETE", `/api/presets/${gone.id}`)).status).toBe(200);
    const res = await api.send("POST", "/api/presets", {
      label: gone.label,
      note: gone.note,
      profiles: gone.profiles,
      at,
    });
    expect(res.status).toBe(201);

    const list = res.body as ProfilePreset[];
    expect(list.map((p) => p.label)).toEqual(before.map((p) => p.label));
    expect(list[at]!.profiles).toEqual(gone.profiles);
  });

  it("місце в списку — лише ціле число від нуля", async () => {
    const res = await api.send("POST", "/api/presets", {
      label: "Не туди",
      profiles: { script: choice("sonnet") },
      at: -1,
    });
    expect(res.status).toBe(400);
    expect((await presets()).map((p) => p.label)).not.toContain("Не туди");
  });
});
