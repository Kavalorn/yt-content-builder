import path from "node:path";
import type { Act } from "../parse/timings";

/**
 * Промпт єдиного виклику, який робить відео.
 *
 * Один виклик пише всю композицію: timeline, Main, реєстрацію в Root і всі сцени,
 * а потім сам себе перевіряє лінтом. Тут нема ні плану слайдів, ні поактових
 * підзадач, ні консолідації — все це були окремі звернення, а їх лишилось два
 * на відео.
 *
 * Стиль, палітра, реєстр спільних компонентів і правила монтажу живуть у
 * `my-video/CLAUDE.md`. Промпт їх не переказує — він відсилає до неї і додає те,
 * чого там бути не може: конкретні межі актів із реальної озвучки й шляхи файлів.
 */

export type SceneBrief = {
  title: string;
  description: string;
  slug: string;
  compositionId: string;
  /** `yt-video-N` — потрібен лише щоб назвати теку, якої немає. */
  videoDir: string;
  assetsDir: string;
  scriptPath: string;
  toonPath: string;
  timelineCsvPath: string;
  srcDir: string;
  voiceStatic: string;
  bedStatic: string;
  /** Гучність підкладки під начиткою. Дефолт `BackgroundMusic` і є 0.1. */
  bedVolume: number;
  voiceSec: number;
  outroSec: number;
};

/** Акти списком — межі з реальної озвучки й початок начитки, щоб було видно, який де. */
const actRows = (acts: Act[]): string =>
  acts
    .map(
      (a) =>
        `  Act ${a.id}: ${a.start.toFixed(2)}–${a.end.toFixed(2)}s ` +
        `(${(a.end - a.start).toFixed(0)}s) — ${a.text.slice(0, 100)}…`,
    )
    .join("\n");

export function scenesPrompt(b: SceneBrief, acts: Act[]): string {
  const rows = actRows(acts);

  return `Build the complete Remotion composition for a ${Math.round(b.voiceSec / 60)}-minute
video. The narration is already recorded; you are making the picture for it.

TITLE: ${b.title}
ABOUT: ${b.description}

Read CLAUDE.md first and follow it — it is the constitution of this repository, not a
suggestion. It carries the rules, the channel palette, and the registry of the shared
components in src/shared/. Everything about style comes from there.

Then read, in this order:
- ${b.scriptPath} — the narration, one block per act, blocks separated by ---
- ${b.timelineCsvPath} — the act boundaries, taken from the real audio
- ${b.toonPath} — sentence and word timings for the whole recording
- src/tts-storytelling/ — the most recent complete example and the pattern to follow

These are the acts. They come from the chunk boundaries of the actual audio, so they are
fixed and you cannot move them:

${rows}

Create:

1. src/${b.slug}/timeline.ts
   Same shape as src/tts-storytelling/timeline.ts: FPS = 30,
   AUDIO_DURATION = ${b.voiceSec.toFixed(2)}, OUTRO_DURATION = ${b.outroSec},
   TOTAL_DURATION, the sec/off/rel helpers, SceneDef, and the SCENES array.
   Every scene boundary must be a sentence start from ${b.toonPath}, so cuts land
   between phrases rather than over them. Act boundaries come from ${b.timelineCsvPath}.
   Group the scenes with // ── Act N · Title ── banners.

2. src/${b.slug}/scenes/ActN<Name>.tsx — the scene components themselves, one file per
   act. Aim for four to six scenes per act. Each takes { start }: the scene's absolute
   start in the recording, so use rel(start) from ../timeline to turn an absolute
   narration timestamp into a frame.

3. src/${b.slug}/Main.tsx
   Follow src/tts-storytelling/Main.tsx exactly:
   <Audio src={staticFile("${b.voiceStatic}")} />,
   <BackgroundMusic src="${b.bedStatic}" volume={${b.bedVolume}} />, <Bg />, the SCENES map
   wrapped in Sequence + Scene, and <Overlay /> last.
   Use exactly volume={${b.bedVolume}} — tts-storytelling sits at 0.16 for a reason written
   in its own comment (its bed was high-passed and lost 4.2 LUFS with the rumble), and that
   reason does not apply here.

4. Register the composition in src/Root.tsx as id="${b.compositionId}",
   1920x1080, fps 30, durationInFrames from TOTAL_DURATION — same style as the
   compositions already there.

5. Anything genuinely reusable that src/shared/ does not already have goes into
   src/shared/ and into the component registry table in CLAUDE.md (rule 1). Anything
   specific to this video stays in src/${b.slug}/components/.

6. Add this video to the ВІДЕО section of CLAUDE.md in the same style as the entries
   already there — composition id, resolution, fps, exact voice-over duration, asset
   paths, timeline file, the act list, and the colour logic. Newest first.

This video has NO downloaded assets. There is no public/resources/${b.videoDir}/ folder and
nothing will create one, so anything that loads a file off disk will fail at render:
Logo, PhotoPlate, SourceFrame, QuoteBlock and VramFormula all read from public/resources/
and are therefore off limits here. Everything on screen is drawn in code — type, shapes,
SVG you write yourself, and the shared components that need no files. The one exception is
the channel mark inside Overlay, which lives in public/brand/ and is always there.

Animation lands on the voice. If a bullet appears, it appears on the word that introduces
it, not on a round number of seconds. Motion is opacity, Y-translate and scaleX — no slow
zooms (rule 5). On-screen text must not duplicate the narration: a full line of text is
only justified when it is a quote with attribution, or something the voice does not say.

Before using anything from src/shared/, open the file and read the actual signature. Two
numeric arguments in the wrong order type-check cleanly and then blow up at render — that
is how \`useEnter(frame, 0)\` got written, when the hook reads the frame itself and the
second argument is a duration that must never be zero.

Finally, run \`npm run lint\` yourself and keep fixing until it passes. Fix the code, not
the types: no \`any\`, no ts-ignore, and do not delete a scene to make an error go away.
The composition has to build — a still frame gets rendered from it the moment you finish.`;
}

/**
 * Промпт лагодження композиції.
 *
 * Потрібен через те, що звернення до моделі буває обірване: скінчився ліміт
 * сесії, впав процес, людина зупинила прогін. Файли лишаються наполовину
 * написаними — timeline посилається на сцену, якої вже немає під тим ім'ям,
 * у щойно створеному акті висить невикористана змінна.
 *
 * Просити переписати все наново тут не можна: годину роботи вже зроблено, і
 * більшість файлів у порядку. Тому це виклик рівно про те, що не сходиться, з
 * доказом — виводом лінта.
 */
export function scenesRepairPrompt(b: SceneBrief, problem: string): string {
  return `The Remotion composition in ${b.srcDir} does not build. Fix it.

\`npm run lint\` (eslint + tsc over the whole repository) reports:
"""
${problem}
"""

A previous run may have been cut off in the middle — by a session limit, a crash or a
stop — so expect half-finished work rather than a clean codebase: a file that imports a
module nobody created, a scene renamed on one side of the import only, a variable left
over from an edit that never finished.

Read CLAUDE.md first, then ${b.timelineCsvPath} and the files the errors point at.

Rules for this pass:
- FIX, do not rewrite. Most of this composition is finished and correct; the work already
  done cost an hour. Change what the errors name and what those changes force.
- If an import points at a module that does not exist, decide which side is right — the
  file may have been renamed, or never written. If the scene is genuinely missing, write
  it, matching the neighbouring acts in structure and style.
- The composition must cover the whole timeline: every act in ${b.timelineCsvPath} plus
  the ${b.outroSec}s outro, with no gaps and no overlaps.
- Never silence an error instead of fixing it: no \`any\`, no ts-ignore, no eslint-disable,
  no deleting a variable that something actually needs.

Finally run \`npm run lint\` and keep going until it passes. A still gets rendered from this
composition the second you stop.`;
}

/**
 * Промпт правки руками.
 *
 * Не те саме, що лагодження: там композиція не збиралась, і доказом був вивід
 * лінта. Тут вона збирається, кадри відрендерені, людина їх подивилась — і
 * бачить одне конкретне місце, яке треба поправити. Тому головне в цьому
 * промпті не «що зробити», а «чого НЕ чіпати»: решту композиції вже прийняли,
 * і будь-яке непрохане покращення тут — це регрес.
 *
 * Слова людини йдуть дослівно, у лапках. Переказувати їх своїми — означає
 * втратити те єдине, заради чого цей виклик існує.
 */
export function scenesFixPrompt(b: SceneBrief, acts: Act[], request: string): string {
  return `The Remotion composition in ${b.srcDir} is finished and it builds: \`npm run lint\` passes
and a still frame has been rendered out of every act. Someone has now watched those frames
and the preview, and asks for one thing to be changed.

Their words, verbatim:
"""
${request}
"""

The acts, so that "act 3" means exactly one thing:

${actRows(acts)}

Read CLAUDE.md first — it is the constitution of this repository, not a suggestion. Then open
src/${b.slug}/timeline.ts and the scene files the request is about: they are
src/${b.slug}/scenes/ActN<Name>.tsx, one file per act. The narration is in ${b.scriptPath},
the act boundaries in ${b.timelineCsvPath}, the sentence and word timings in ${b.toonPath}.

Rules for this pass:
- Change what was asked and what that change forces — nothing else. Everything else in this
  composition has already been looked at and accepted by a person, so an improvement nobody
  asked for is a regression here.
- If the request does not say exactly where, find the place yourself: read the scenes of the
  act it names and match them against the narration.
- If it cannot be done as literally stated — it contradicts CLAUDE.md, or the thing it names
  is not there — do the nearest thing that honours the intent and say so in your final
  message. Do not do nothing, and do not do something else silently.
- Act boundaries in ${b.timelineCsvPath} are fixed: they come from the real audio. Scene
  boundaries inside an act may move, but they stay on sentence starts from ${b.toonPath},
  and the composition still has to cover the whole timeline — every act plus the
  ${b.outroSec}s outro, no gaps and no overlaps. AUDIO_DURATION stays
  ${b.voiceSec.toFixed(2)} and OUTRO_DURATION stays ${b.outroSec}.
- Nothing on screen may load a file off disk: there is no public/resources/${b.videoDir}/
  folder, so Logo, PhotoPlate, SourceFrame, QuoteBlock and VramFormula remain off limits.
  Everything is drawn in code.
- Before using anything from src/shared/, open the file and read the actual signature.
- Never silence an error instead of fixing it: no \`any\`, no ts-ignore, no eslint-disable,
  and never delete a scene to make an error go away.
- If this changes something CLAUDE.md records about this video — the colour logic, the act
  list — update that entry too.

Then run \`npm run lint\` yourself and keep going until it passes. Stills get re-rendered from
this composition the second you stop, and the person who asked is waiting to look at them.`;
}
