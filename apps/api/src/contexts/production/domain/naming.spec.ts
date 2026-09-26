import { describe, expect, it } from "vitest";
import { VideoNaming } from "./naming";

/**
 * Імена — це не косметика: за slug названі тека композиції, тека кадрів і
 * тека ассетів, а ім'я композиції йде в `Root.tsx` як ідентифікатор React.
 * Помилка тут не падає, а тихо розводить файли по різних теках.
 */
describe("імена відео", () => {
  it("зводить назву до латиниці з дефісами", () => {
    expect(VideoNaming.slugify("Best TTS For Storytelling")).toBe("best-tts-for-storytelling");
  });

  it("не лишає дефісів по краях і подвоєнь усередині", () => {
    expect(VideoNaming.slugify("  $40 Million — Bet!!  ")).toBe("40-million-bet");
  });

  it("робить із slug ім'я компонента", () => {
    expect(VideoNaming.pascalCase("best-tts-for-storytelling")).toBe("BestTtsForStorytelling");
  });

  /*
   * Ім'я композиції — це рядок, яким її кличе `npx remotion render`, а не
   * ідентифікатор у коді. Тому цифра на початку тут законна: так уже вийшло
   * відео `17-000-tokens-a-second…`. Єдина вимога — жодних роздільників.
   */
  it("ім'я композиції лишається без дефісів і пробілів", () => {
    expect(VideoNaming.pascalCase("40-million-bet")).toBe("40MillionBet");
    expect(VideoNaming.pascalCase("best-tts-for-storytelling")).toMatch(/^[A-Za-z0-9]+$/);
  });

  it("тека відео називається за номером, а не за назвою", () => {
    expect(VideoNaming.dirName(17)).toBe("yt-video-17");
    expect(VideoNaming.assetsDir({ baseAssets: "/app/base_assets" }, 17).endsWith("yt-video-17")).toBe(true);
  });
});
