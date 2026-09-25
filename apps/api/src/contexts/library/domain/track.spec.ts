import { describe, expect, it } from "vitest";
import { TrackName } from "./track";

/**
 * Ім'я треку стає іменем файлу на диску, а потім — аргументом ffmpeg. Тому
 * перевірка тут не про охайність каталогу, а про те, щоб перейменування не
 * вивело за межі теки виходів.
 */
describe("ім'я треку", () => {
  it("прибирає пробіли й розширення, яке допишеться саме", () => {
    expect(TrackName.validate("  ambient-dark.wav ")).toBe("ambient-dark");
  });

  it("дозволяє літери будь-якої мови, цифри й прості роздільники", () => {
    expect(TrackName.validate("нічний ефір_2")).toBe("нічний ефір_2");
  });

  it("не пускає шлях назовні", () => {
    expect(TrackName.validate("../secrets")).toBeNull();
    expect(TrackName.validate("a/b")).toBeNull();
    expect(TrackName.validate(".hidden")).toBeNull();
  });

  it("не пускає порожнє й надто довге", () => {
    expect(TrackName.validate("   ")).toBeNull();
    expect(TrackName.validate("x".repeat(81))).toBeNull();
  });
});
