import { describe, expect, it } from "vitest";
import { createGpuLock } from "./gpu-lock";

/**
 * Черга до відеокарти — місце, де помилка не падає, а псує ніч: двоє
 * одночасно не працюють, вони обидва падають на нестачі пам'яті, і задача
 * зривається за годину після початку.
 *
 * Перевіряється те, заради чого вона написана: другий чекає, порядок чесний, а
 * впала задача чи ні — карта звільняється однаково.
 */
describe("черга до відеокарти", () => {
  it("вільна карта віддається одразу", async () => {
    const gpu = createGpuLock();
    expect(gpu.holder()).toBeNull();

    const release = await gpu.acquire("thumbs/draw");

    expect(gpu.holder()).toBe("thumbs/draw");
    expect(gpu.waiting()).toBe(0);
    release();
    expect(gpu.holder()).toBeNull();
  });

  it("другий чекає, поки перший не відпустить", async () => {
    const gpu = createGpuLock();
    const first = await gpu.acquire("tts/say");

    let second = false;
    const waiting = gpu.acquire("music/generate").then((release) => {
      second = true;
      return release;
    });

    await Promise.resolve();
    expect(second).toBe(false);
    expect(gpu.holder()).toBe("tts/say");
    expect(gpu.waiting()).toBe(1);

    first();
    await waiting;

    expect(second).toBe(true);
    expect(gpu.holder()).toBe("music/generate");
  });

  it("порядок чесний: хто став раніше, той і піде перший", async () => {
    const gpu = createGpuLock();
    const order: string[] = [];

    const first = await gpu.acquire("перший");

    const rest = ["другий", "третій", "четвертий"].map(async (who) => {
      const release = await gpu.acquire(who);
      order.push(who);
      release();
    });

    first();
    await Promise.all(rest);

    expect(order).toEqual(["другий", "третій", "четвертий"]);
  });

  it("задача впала — карта все одно звільняється", async () => {
    const gpu = createGpuLock();

    const work = async () => {
      const release = await gpu.acquire("thumbs/draw");
      try {
        throw new Error("модель не завантажилась");
      } finally {
        release();
      }
    };

    await expect(work()).rejects.toThrow("модель не завантажилась");
    expect(gpu.holder()).toBeNull();

    // Наступний заходить без затримки — ланцюжок не порвався.
    const release = await gpu.acquire("music/generate");
    expect(gpu.holder()).toBe("music/generate");
    release();
  });

  it("повторне відпускання нікого не пускає двічі", async () => {
    const gpu = createGpuLock();
    const release = await gpu.acquire("tts/say");

    release();
    release();

    const order: string[] = [];
    await Promise.all([
      gpu.acquire("другий").then((r) => {
        order.push("другий");
        r();
      }),
      gpu.acquire("третій").then((r) => {
        order.push("третій");
        r();
      }),
    ]);

    expect(order).toEqual(["другий", "третій"]);
  });
});
