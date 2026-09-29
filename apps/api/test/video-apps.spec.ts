import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { videoAppAt } from "../src/platform/config";
import { VideoAppDirectory } from "../src/contexts/production/infrastructure/video-apps/video-app.directory";
import { VideoAppInstaller } from "../src/contexts/production/infrastructure/video-apps/video-app.installer";
import { VideoAppScaffold } from "../src/contexts/production/infrastructure/video-apps/video-app.scaffold";
import { ScenesPrompts } from "../src/contexts/production/application/prompts/scenes";
import type { AppKit } from "../src/contexts/production/domain/video-app";

const apps = new VideoAppDirectory(new VideoAppInstaller());
const scaffold = new VideoAppScaffold();

/**
 * Відео-аппа й промпт сцен.
 *
 * Промпт писався під першу аппу: з її прикладом, її фоном і оверлеєм. Тепер
 * аппи в каналів різні, і нова — порожня. Перевіряється, що промпт бачить,
 * у якій аппі працює: у першої — усе як було, у порожньої — повна форма
 * композиції й жодного слова про компоненти, яких там немає.
 */

const brief = {
  title: "Test video",
  description: "About things",
  slug: "test-video",
  compositionId: "TestVideo",
  videoDir: "yt-video-99",
  assetsDir: "/app/base_assets/yt-video-99",
  scriptPath: "/app/base_assets/yt-video-99/script-en.md",
  toonPath: "/app/base_assets/yt-video-99/x.toon",
  timelineCsvPath: "/app/base_assets/yt-video-99/timeline.csv",
  srcDir: "/app/src/test-video",
  voiceStatic: "audio/test-video-voice.wav",
  bedStatic: "audio/test-video-bed.mp3",
  bedVolume: 0.1,
  voiceSec: 300,
  outroSec: 7,
};
const acts = [
  { id: 1, start: 0, end: 150, text: "First act" },
  { id: 2, start: 150, end: 300, text: "Second act" },
];
const dialect = { read: "Read", write: "Write", edit: "Edit", bash: "Bash", web: "WebFetch" };

const prompt = (kit: AppKit) =>
  ScenesPrompts.compose(brief, acts, { sentences: [], sharedApi: "", leftovers: [], kit, library: [] }, dialect);

describe("промпт сцен бачить свою аппу", () => {
  it("перша аппа — приклад, фон і оверлей поіменно, компоненти з файлами під забороною", () => {
    const text = prompt({
      example: "tts-storytelling",
      plumbing: true,
      fileBound: ["Logo", "PhotoPlate", "QuoteBlock", "SourceFrame", "VramFormula"],
    });
    expect(text).toContain("src/tts-storytelling/Main.tsx together with src/tts-storytelling/timeline.ts");
    expect(text).toContain('<BackgroundMusic src="audio/test-video-bed.mp3" volume={0.1} />, <Bg />');
    expect(text).toContain("showInTimeline={showScenesInTimeline(SCENES.length)}");
    expect(text).toContain("Logo, PhotoPlate, QuoteBlock, SourceFrame and VramFormula all read from public/resources/");
    expect(text).toContain("the channel mark inside Overlay");
  });

  it("порожня аппа — повна форма композиції, і жодного чужого компонента", () => {
    const text = prompt({ example: null, plumbing: false, fileBound: [] });
    expect(text).toContain("FIRST composition");
    expect(text).toContain("export const FPS = 30;");
    expect(text).toContain("export const AUDIO_DURATION = 300.00;");
    expect(text).toContain("Root is still an empty fragment");
    expect(text).toContain("src/shared/BackgroundMusic.tsx");
    // Про чужу аппу — ані слова.
    for (const foreign of ["tts-storytelling", "<Overlay />", "<Bg />", "showScenesInTimeline", "VramFormula"]) {
      expect(text).not.toContain(foreign);
    }
    expect(text).toContain("the channel's own brand files in public/brand/");
  });

  it("аппа з першим своїм відео — приклад уже є, а обв'язки першої аппи немає", () => {
    const text = prompt({ example: "first-video", plumbing: false, fileBound: [] });
    expect(text).toContain("src/first-video/Main.tsx together with src/first-video/timeline.ts");
    expect(text).toContain("Follow src/first-video/Main.tsx exactly — the same layers");
    expect(text).not.toContain("<BackgroundMusic");
    expect(text).not.toContain("FIRST composition");
  });
});

describe("нова аппа", () => {
  it("заводиться порожньою: каркас є, прикладу й обв'язки немає", () => {
    const app = scaffold.create({ name: "kit-probe", title: "Проба", niche: "Кулінарія на швидку руку", skills: false });
    expect(app.root).toBe(path.join(process.env.YCB_APPS_DIR!, "video-kit-probe"));
    expect(apps.problem(app.rel)).toBe(null);
    expect(apps.kit(app)).toEqual({ example: null, plumbing: false, fileBound: [] });

    const constitution = readFileSync(app.claudeMd, "utf8");
    expect(constitution).toContain("Ніша й опис каналу: Кулінарія на швидку руку.");
    expect(constitution).toContain("Скілів Remotion у цій аппі немає");
    expect(existsSync(path.join(app.root, ".claude"))).toBe(false);
  });

  it("після першого відео приклад — воно, а маніфест аппи може назвати інший", () => {
    const app = videoAppAt(path.join(process.env.YCB_APPS_DIR!, "video-kit-probe"));
    for (const slug of ["first", "second"]) {
      mkdirSync(path.join(app.src, slug), { recursive: true });
      writeFileSync(path.join(app.src, slug, "timeline.ts"), "export const FPS = 30;\n");
      writeFileSync(path.join(app.src, slug, "Main.tsx"), "export const Main = () => null;\n");
    }
    expect(["first", "second"]).toContain(apps.kit(app).example);

    writeFileSync(path.join(app.root, "ycb.json"), JSON.stringify({ example: "first" }));
    expect(apps.kit(app).example).toBe("first");

    // Маніфест, що називає відео, якого немає, не зсуває приклад у порожнечу.
    writeFileSync(path.join(app.root, "ycb.json"), JSON.stringify({ example: "gone" }));
    expect(["first", "second"]).toContain(apps.kit(app).example);
  });

  it("у першої аппи приклад — той, що названо в її маніфесті", () => {
    const devlogic = videoAppAt("apps/video-devlogic");
    const kit = apps.kit(devlogic);
    expect(kit.example).toBe("tts-storytelling");
    expect(kit.plumbing).toBe(true);
    expect(kit.fileBound).toEqual(["Logo", "PhotoPlate", "QuoteBlock", "SourceFrame", "VramFormula"]);
  });

  it("ім'я аппи — латиниця без пробілів, і не чуже", () => {
    expect(() => scaffold.create({ name: "Друга аппа", title: "", niche: "", skills: false })).toThrow(/латинських/);
    expect(() => scaffold.create({ name: "kit-probe", title: "", niche: "", skills: false })).toThrow(/уже є/);
  });
});
