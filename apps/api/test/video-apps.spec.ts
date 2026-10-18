import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, videoAppAt } from "../src/platform/config";
import { RemotionProject } from "../src/contexts/media/public-api";
import { VideoAppDirectory } from "../src/contexts/production/infrastructure/video-apps/video-app.directory";
import { VideoAppInstaller } from "../src/contexts/production/infrastructure/video-apps/video-app.installer";
import { VideoAppScaffold } from "../src/contexts/production/infrastructure/video-apps/video-app.scaffold";
import { ScenesPrompts } from "../src/contexts/production/application/prompts/scenes";
import { VideoAppRules, type AppKit } from "../src/contexts/production/domain/video-app";

const apps = new VideoAppDirectory(new VideoAppInstaller());
const scaffold = new VideoAppScaffold();
const channels = process.env.YCB_CHANNELS_DIR!;

/**
 * Тека каналу й промпт сцен.
 *
 * Промпт писався під перший канал: з його прикладом, його фоном і оверлеєм.
 * Тепер у кожного каналу своя тека у відео-аппі, і нова — порожня.
 * Перевіряється, що промпт бачить, у чиїй теці працює: у першого — усе як
 * було, у порожньої — повна форма композиції й жодного слова про компоненти,
 * яких там немає.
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
    const text = prompt({ example: null, plumbing: false, endCard: false, fileBound: [] });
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
    const text = prompt({ example: "first-video", plumbing: false, endCard: false, fileBound: [] });
    expect(text).toContain("src/first-video/Main.tsx together with src/first-video/timeline.ts");
    expect(text).toContain("Follow src/first-video/Main.tsx exactly — the same layers");
    expect(text).not.toContain("<BackgroundMusic");
    expect(text).not.toContain("FIRST composition");
  });

  it("канал зі спільною заставкою — Outro кожного відео лише її рендерить", () => {
    const text = prompt({ example: "prev", plumbing: true, endCard: true, fileBound: [] });
    expect(text).toContain('import { EndCard } from "../../shared/EndCard";');
    expect(text).toContain("export const Outro: SceneComponent = () => <EndCard />;");
    // Без заставки про неї ані слова: Outro модель малює сама, як і досі.
    expect(prompt({ example: "prev", plumbing: true, endCard: false, fileBound: [] })).not.toContain("EndCard");
  });
});

describe("тека нового каналу", () => {
  it("заводиться порожньою: каркас є, прикладу, обв'язки й своїх залежностей немає", () => {
    const app = scaffold.create({ name: "kit-probe", title: "Проба", niche: "Кулінарія на швидку руку" });
    expect(app.root).toBe(path.join(channels, "kit-probe"));
    expect(app.entry).toBe(path.join(channels, "kit-probe", "src", "index.ts"));
    expect(apps.problem(app.rel)).toBe(null);
    expect(apps.kit(app)).toEqual({ example: null, plumbing: false, endCard: false, fileBound: [] });
    // Залежності й конфіг Remotion спільні — у корені відео-аппи.
    expect(existsSync(path.join(app.root, "package.json"))).toBe(false);
    expect(existsSync(path.join(app.root, "tsconfig.json"))).toBe(true);
    // Tailwind дивиться лише в свій канал: класи сусіда сюди не потрапляють.
    expect(readFileSync(path.join(app.src, "index.css"), "utf8")).toContain('source(".")');

    const constitution = readFileSync(app.claudeMd, "utf8");
    expect(constitution).toContain("Ніша й опис каналу: Кулінарія на швидку руку.");
    expect(constitution).toContain("Працюй лише в цій теці");
    // Скіли Remotion — довідка, а не стиль: їдуть з першого каналу.
    expect(constitution).toContain("Використовуй скіл remotion-best-practices.");
    expect(existsSync(path.join(app.root, ".claude", "skills"))).toBe(true);
  });

  it("після першого відео приклад — воно, а маніфест теки може назвати інший", () => {
    const app = videoAppAt(path.join(channels, "kit-probe"));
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

  it("у першого каналу приклад — той, що названо в маніфесті його теки", () => {
    const devlogic = videoAppAt("apps/video/channels/devlogic");
    const kit = apps.kit(devlogic);
    expect(kit.example).toBe("tts-storytelling");
    expect(kit.plumbing).toBe(true);
    expect(kit.endCard).toBe(true);
    expect(kit.fileBound).toEqual(["Logo", "PhotoPlate", "QuoteBlock", "SourceFrame", "VramFormula"]);
  });

  it("ім'я теки — латиниця без пробілів, і не чуже", () => {
    expect(() => scaffold.create({ name: "Друга тека", title: "", niche: "" })).toThrow(/латинських/);
    expect(() => scaffold.create({ name: "kit-probe", title: "", niche: "" })).toThrow(/уже є/);
  });

  it("тека поза channels/ — не тека каналу", () => {
    for (const target of ["apps/api", "..", "apps/video"]) expect(apps.problem(target), target).toMatch(/має лежати/);
  });
});

describe("тека для каналу", () => {
  it("на ім'я з @ручки; нічия з тим самим ім'ям — його ж: канал прибрали й підключили знову", () => {
    const own = scaffold.forChannel({ id: "UC-1", title: "Kit", handle: "@kit-probe", niche: "", taken: [] });
    expect(own.root).toBe(path.join(channels, "kit-probe"));
    // Відео, зроблені до того, лишились на місці.
    expect(existsSync(path.join(own.src, "first", "Main.tsx"))).toBe(true);
  });

  it("чужа — наступне ім'я, а не спільна тека", () => {
    const taken = [videoAppAt(path.join(channels, "kit-probe")).rel];
    const other = scaffold.forChannel({ id: "UC-2", title: "Kit", handle: "@kit-probe", niche: "", taken });
    expect(other.root).toBe(path.join(channels, "kit-probe-2"));
    expect(apps.kit(other).example).toBe(null);
  });

  it("кирилична назва без ручки латиниці не дає — теку зве id каналу", () => {
    expect(VideoAppRules.suggestName("Кухня", null, "UCabcDEF123")).toBe("ucabcdef123");
    expect(VideoAppRules.suggestName("Second Brain", null, "UC-x")).toBe("second-brain");
    expect(VideoAppRules.suggestName("Будь-що", "@devlogic-3.14", "UC-x")).toBe("devlogic-3-14");
  });
});

describe("Remotion — з кореня відео-аппи, канал — його точка входу", () => {
  it("точка входу й public/ — теки каналу, відносно кореня", () => {
    const devlogic = videoAppAt("apps/video/channels/devlogic");
    expect(RemotionProject.cwd).toBe(path.join(REPO_ROOT, "apps", "video"));
    expect(RemotionProject.args(devlogic)).toEqual({
      entry: "channels/devlogic/src/index.ts",
      publicDir: "--public-dir=channels/devlogic/public",
    });
  });

  it("промпт сцен дає моделі ту саму команду лінту, що й крок", () => {
    const text = ScenesPrompts.compose(
      brief,
      acts,
      { sentences: [], sharedApi: "", leftovers: [], kit: { example: null, plumbing: false, endCard: false, fileBound: [] }, library: [] },
      dialect,
    );
    expect(text).toContain(`\`${VideoAppRules.LINT}\``);
    expect(text).not.toContain("npm run lint");
  });
});
