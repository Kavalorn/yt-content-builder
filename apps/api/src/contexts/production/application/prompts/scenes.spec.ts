import { describe, expect, it } from "vitest";
import type { Dialect } from "../../../assistant/public-api";
import { ScenesPrompts, type SceneAssetSet, type SceneBrief, type SceneFacts } from "./scenes";

const BRIEF: SceneBrief = {
  title: "GPT-6 is here",
  description: "",
  slug: "gpt-six",
  compositionId: "GptSix",
  videoDir: "yt-video-15",
  assetsDir: "/app/base_assets/yt-video-15",
  scriptPath: "/app/base_assets/yt-video-15/script-en.md",
  toonPath: "/app/base_assets/yt-video-15/voice.toon",
  timelineCsvPath: "/app/base_assets/yt-video-15/timeline.csv",
  srcDir: "/app/src/gpt-six",
  voiceStatic: "audio/gpt-six-voice.wav",
  bedStatic: "audio/gpt-six-bed.mp3",
  bedVolume: 0.1,
  voiceSec: 120,
  outroSec: 7,
};

const ACTS = [
  { id: 1, start: 0, end: 60, text: "Open A I just shipped it." },
  { id: 2, start: 60, end: 120, text: "And G P T six is fast." },
];

const LOGOS: SceneAssetSet = {
  name: "Логотипи",
  trigger: "mention",
  prompt: "Лого маленьке, поруч із назвою.",
  files: [
    { label: "OpenAI", staticPath: "resources/yt-video-15/logos/openai.svg", tone: "dark", times: [1.5, 72] },
    { label: "Anthropic", staticPath: "resources/yt-video-15/logos/anthropic.svg", tone: "light", times: [30] },
  ],
};

// Сусід бачиться лише через public-api, а там діалект — тип; інструментів вистачає цих.
const CLAUDE = { read: "Read", write: "Write", edit: "Edit", bash: "Bash", web: "WebFetch" } as unknown as Dialect;

const facts = (library: SceneAssetSet[]): SceneFacts => ({
  sentences: [],
  sharedApi: "",
  leftovers: [],
  kit: { example: "prev", plumbing: true, endCard: false, fileBound: ["Logo", "PhotoPlate"] },
  library,
});

describe("промпт сцен і бібліотека", () => {
  it("без бібліотеки — як було: файлів з диска немає", () => {
    const prompt = ScenesPrompts.compose(BRIEF, ACTS, facts([]), CLAUDE);
    expect(prompt).toContain("This video has NO downloaded assets");
    expect(prompt).toContain("Logo and PhotoPlate all read from public/resources/");
    expect(prompt).not.toContain("LIBRARY FILES");
  });

  it("з бібліотекою — точні шляхи, секунди згадок з актами, інструкція дослівно", () => {
    const prompt = ScenesPrompts.compose(BRIEF, ACTS, facts([LOGOS]), CLAUDE);
    expect(prompt).not.toContain("NO downloaded assets");
    expect(prompt).toContain("LIBRARY FILES");
    expect(prompt).toContain('OpenAI — staticFile("resources/yt-video-15/logos/openai.svg")');
    expect(prompt).toContain("said at 1.50s (act 1), 72.00s (act 2)");
    expect(prompt).toContain('"""\nЛого маленьке, поруч із назвою.\n"""');
    // Темний знак на темному тлі зникне — модель про це знає; світлий — без приміток.
    expect(prompt).toMatch(/OpenAI — [^\n]*a dark mark/);
    expect(prompt).not.toMatch(/Anthropic — [^\n]*dark mark/);
    expect(prompt).toContain("usable only if the path they build is exactly one of the files above");
  });

  it("без музики Main.tsx не бере підкладку — хоч би що було в прикладі", () => {
    const kits = [
      { example: "prev", plumbing: true },
      { example: "prev", plumbing: false },
      { example: null, plumbing: false },
    ] as const;
    for (const kit of kits) {
      const withBed = ScenesPrompts.compose(BRIEF, ACTS, { ...facts([]), kit: { ...facts([]).kit, ...kit } }, CLAUDE);
      expect(withBed).toContain("audio/gpt-six-bed.mp3");

      const silent = ScenesPrompts.compose(
        { ...BRIEF, bedStatic: null },
        ACTS,
        { ...facts([]), kit: { ...facts([]).kit, ...kit } },
        CLAUDE,
      );
      expect(silent).not.toContain("bed.mp3");
      expect(silent).not.toContain("null");
      expect(silent).toContain('staticFile("audio/gpt-six-voice.wav")');
      if (kit.example) expect(silent).toContain("This video has no background music");
      else expect(silent).not.toContain("BackgroundMusic");
    }
  });

  it("правка знає ті самі файли — і лише їх", () => {
    const req = { text: "add the logo in act 2", scenes: [], sentences: [], fileBound: ["Logo"], library: [LOGOS] };
    const withLib = ScenesPrompts.fix(BRIEF, ACTS, req, CLAUDE);
    expect(withLib).toContain('staticFile("resources/yt-video-15/logos/anthropic.svg")');
    expect(withLib).not.toContain("there is no public/resources/yt-video-15/");

    const bare = ScenesPrompts.fix(BRIEF, ACTS, { ...req, library: [] }, CLAUDE);
    expect(bare).toContain("there is no public/resources/yt-video-15/");
  });
});

describe("опис сцен від сценариста", () => {
  const NOTES = "## Block 1 — Open A I just shipped it\nData: 2 models\n\n## Block 2 — And G P T six\nData: 3x faster";

  it("є опис — він у промпті, і блок N — це акт N", () => {
    const prompt = ScenesPrompts.compose(BRIEF, ACTS, { ...facts([]), notes: NOTES }, CLAUDE);
    expect(prompt).toContain("SCENE NOTES from the scriptwriter");
    expect(prompt).toContain("Block N is act N.");
    expect(prompt).toContain(`"""\n${NOTES}\n"""`);
    expect(prompt).toContain("the narration wins");
  });

  it("розділів не стільки, скільки актів, — зіставляти за початком, а не за номером", () => {
    const one = "## Block 1 — Open A I just shipped it\nData: 2 models";
    const prompt = ScenesPrompts.compose(BRIEF, ACTS, { ...facts([]), notes: one }, CLAUDE);
    expect(prompt).toContain("The notes have 1 section for 2 acts");
    expect(prompt).not.toContain("Block N is act N.");
  });

  it("опису немає — промпт той самий, що й до нього", () => {
    const prompt = ScenesPrompts.compose(BRIEF, ACTS, facts([]), CLAUDE);
    expect(prompt).not.toContain("SCENE NOTES");
    expect(prompt).toBe(ScenesPrompts.compose(BRIEF, ACTS, { ...facts([]), notes: "" }, CLAUDE));
  });
});
