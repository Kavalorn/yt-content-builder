import { describe, expect, it } from "vitest";
import { validTrackName } from "./tracks";

/**
 * Ім'я треку стає іменем файлу на диску, а потім — аргументом ffmpeg. Тому
 * перевірка тут не про охайність каталогу, а про те, щоб перейменування не
 * вивело за межі теки виходів.
 */
describe("ім'я треку", () => {
  it("прибирає пробіли й розширення, яке допишеться саме", () => {
    expect(validTrackName("  ambient-dark.wav ")).toBe("ambient-dark");
  });

  it("дозволяє літери будь-якої мови, цифри й прості роздільники", () => {
    expect(validTrackName("нічний ефір_2")).toBe("нічний ефір_2");
  });

  it("не пускає шлях назовні", () => {
    expect(validTrackName("../secrets")).toBeNull();
    expect(validTrackName("a/b")).toBeNull();
    expect(validTrackName(".hidden")).toBeNull();
  });

  it("не пускає порожнє й надто довге", () => {
    expect(validTrackName("   ")).toBeNull();
    expect(validTrackName("x".repeat(81))).toBeNull();
  });
});
