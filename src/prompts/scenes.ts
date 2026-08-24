import type { Act } from "../parse/timings";
import type { Cue } from "../parse/toon";

/**
 * Промпт єдиного виклику, який робить відео.
 *
 * Один виклик пише всю композицію: timeline, Main, реєстрацію в Root і всі сцени,
 * а потім сам себе перевіряє лінтом.
 *
 * Головне правило цього файлу — **факти їдуть у промпті, а не лежать на диску**.
 * Раніше тут були шляхи: «прочитай сценарій, прочитай timeline.csv, прочитай
 * .toon, подивись src/shared/». Виглядало ощадливо — кілька рядків замість
 * кілобайтів, — а коштувало вчетверо дорожче, і ось чому.
 *
 * Кожне звернення до моделі перечитує ВЕСЬ контекст, що набіг доти. На кроці
 * сцен таких звернень півтори сотні, і контекст росте з 44K токенів до 356K.
 * Тому ціна будь-якого факту — не його розмір, а розмір, помножений на число
 * ходів, які лишились. Факт, доданий на першому ході, коштує один раз: він
 * лягає в кеш промпту й далі читається як кеш. Факт, добутий на сороковому
 * ході трьома командами, коштує три повні перечитування контексту по 120K —
 * і потім усе одно лежить у контексті до кінця.
 *
 * Заміряно на «Top MLOps tools in 2026»: пошук фактів по диску — це 128 КБ
 * начитки (сценарій, timeline.csv і .toon містять ОДИН І ТОЙ САМИЙ текст у
 * трьох виглядах), 50 КБ вичитаного `src/shared/` і близько тридцяти п'яти
 * зайвих ходів. Ті самі факти, зібрані нами наперед, — 38 КБ і нуль ходів.
 *
 * Стиль, палітра й правила монтажу лишаються в `my-video/CLAUDE.md`: вона
 * конституція репозиторію, і переказувати її тут не треба.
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

/**
 * Те, що раніше модель добувала з диска сама.
 *
 * `sentences` — розібраний `.toon`. `sharedApi` — підписи `src/shared/`,
 * зібрані розбором. Обидва можуть бути порожні: якщо файл не читається,
 * промпт повертається до старої поради «відкрий і подивись», і крок працює —
 * просто дорожче.
 */
export type SceneFacts = {
  sentences: Cue[];
  sharedApi: string;
};

/** Акти списком — межі з реальної озвучки, щоб було видно, який де. */
const actRows = (acts: Act[]): string =>
  acts
    .map(
      (a) =>
        `  Act ${a.id}: ${a.start.toFixed(2)}–${a.end.toFixed(2)}s ` +
        `(${(a.end - a.start).toFixed(0)}s) — ${a.text.slice(0, 100)}…`,
    )
    .join("\n");

/**
 * Начитка як таблиця: акт, а під ним його речення з часом початку.
 *
 * Це і сценарій, і межі актів, і таймінги — усе, заради чого раніше читалися
 * три файли. Начитку модель отримує рівно один раз замість чотирьох (сценарій,
 * текст у timeline.csv, речення в .toon і слова в .toon — усе це одні й ті самі
 * слова), а час початку речення стоїть просто перед ним, тож рахувати межу
 * сцени більше не треба нізвідки.
 *
 * Кінця речення тут немає свідомо: наступний рядок і є кінцем, а зайва колонка
 * на дві з половиною сотні рядків — це кілобайти на кожному з півтори сотні
 * ходів.
 */
function narration(acts: Act[], sentences: Cue[]): string {
  if (sentences.length === 0) return "";

  const blocks = acts.map((a) => {
    // Речення належить акту за початком: у кінця межа розмита на паузу між
    // чанками, і речення на стику інакше потрапляло б у обидва акти.
    const inside = sentences.filter((s) => s.start >= a.start - 0.01 && s.start < a.end);
    const rows = inside.map((s) => `  ${s.start.toFixed(2)}  ${s.text}`).join("\n");
    return `Act ${a.id} · ${a.start.toFixed(2)}–${a.end.toFixed(2)}s · ${inside.length} sentences\n${rows}`;
  });

  return blocks.join("\n\n");
}

/** Спільний для всіх трьох промптів блок про те, чим правити файли. */
const EDITING = `- Edit files with the Write and Edit tools. Never rewrite a file through the shell —
  no \`cat > file <<EOF\`, no \`sed -i\`, no \`python\` doing string replacement. Two reasons,
  both measured: a shell edit makes the whole file come back into your context as an
  attachment, which cost 78 KB on the last video for nine edits; and matching a literal
  block by hand fails on invisible whitespace, which cost a further round of debugging
  with \`od -c\`. Edit takes the same two strings and neither problem exists.`;

/** І про кадри: їх знімає крок, а не модель. */
const NO_STILLS = `- Do not render stills, and do not open any PNG. The pipeline renders one still per act
  plus the outro the moment you stop, and shows them to a person who then asks for changes
  in words. Rendering them yourself repeats work that is about to happen anyway — the last
  video spent sixteen \`remotion still\` runs on it — and reading them back puts two
  megabytes of image into a context that every later turn has to carry.`;

export function scenesPrompt(b: SceneBrief, acts: Act[], facts: SceneFacts): string {
  const rows = actRows(acts);
  const script = narration(acts, facts.sentences);

  /*
   * Коли розбір не вдався, повертаємось до шляхів. Це гірше, але робоче:
   * краще дорогий прогін, ніж крок, який не стартує через кривий `.toon`.
   */
  const narrationBlock = script
    ? `THE NARRATION, act by act. Each line is one sentence, preceded by the second it
starts at in the recording. This is the whole script and the whole timing information
you need, so do not open ${b.scriptPath}, ${b.timelineCsvPath} or ${b.toonPath} — they
contain these same words again and nothing more.

Scene boundaries go on the start of a sentence from this list, so cuts land between
phrases rather than over them. When something appears on screen, it appears on the
sentence that introduces it.

"""
${script}
"""`
    : `Read ${b.scriptPath} for the narration, ${b.timelineCsvPath} for the act boundaries
and ${b.toonPath} for sentence timings. Every scene boundary must be a sentence start.`;

  const sharedBlock = facts.sharedApi
    ? `THE SHARED COMPONENTS in src/shared/, with their real signatures. Use this instead of
opening the files: it is generated from them, so it cannot drift. Note the argument order —
\`useEnter(delay, duration)\` reads the frame itself, and a duration of zero is never valid.

"""
${facts.sharedApi}
"""`
    : `Before using anything from src/shared/, open the file and read the actual signature:
two numeric arguments in the wrong order type-check cleanly and then blow up at render.`;

  return `Build the complete Remotion composition for a ${Math.round(b.voiceSec / 60)}-minute
video. The narration is already recorded; you are making the picture for it.

TITLE: ${b.title}
ABOUT: ${b.description}

Read CLAUDE.md first and follow it — it is the constitution of this repository, not a
suggestion. It carries the rules and the channel palette. Everything about style comes
from there.

Everything else you need is in this message. The one thing still worth opening is
src/tts-storytelling/Main.tsx together with src/tts-storytelling/timeline.ts: that is the
most recent complete example and the pattern to follow. Read those two files, not the
whole folder.

These are the acts. They come from the chunk boundaries of the actual audio, so they are
fixed and you cannot move them:

${rows}

${narrationBlock}

${sharedBlock}

Create:

1. src/${b.slug}/timeline.ts
   Same shape as src/tts-storytelling/timeline.ts: FPS = 30,
   AUDIO_DURATION = ${b.voiceSec.toFixed(2)}, OUTRO_DURATION = ${b.outroSec},
   TOTAL_DURATION, the sec/off/rel helpers, SceneDef, and the SCENES array.
   Group the scenes with // ── Act N · Title ── banners.

2. src/${b.slug}/scenes/ActN<Name>.tsx — the scene components themselves, one file per
   act. Aim for four to six scenes per act. Each takes { start }: the scene's absolute
   start in the recording, so use rel(start) from ../timeline to turn an absolute
   narration timestamp into a frame.

3. src/${b.slug}/Main.tsx
   Follow src/tts-storytelling/Main.tsx exactly:
   <Audio src={staticFile("${b.voiceStatic}")} />,
   <BackgroundMusic src="${b.bedStatic}" volume={${b.bedVolume}} />, <Bg />, the SCENES map
   wrapped in Sequence + Scene, and <Overlay /> last. Keep
   showInTimeline={showScenesInTimeline(SCENES.length)} on the Sequence: Studio rebuilds its
   timeline tree on every played frame, and on a film this long the scene rows alone halve
   the preview frame rate. The prop is Studio-only — the render never sees it.
   Use exactly volume={${b.bedVolume}} — tts-storytelling sits at 0.16 for a reason written
   in its own comment (its bed was high-passed and lost 4.2 LUFS with the rumble), and that
   reason does not apply here.

4. Register the composition in src/Root.tsx as id="${b.compositionId}",
   1920x1080, fps 30, durationInFrames from TOTAL_DURATION — same style as the
   compositions already there.

5. Anything genuinely reusable that src/shared/ does not already have goes into
   src/shared/ and gets **one row** in the component registry table in CLAUDE.md (rule 1):
   the file path and what the thing is, on a single line. The argument for why it exists
   rather than one of its neighbours goes in the component's own JSDoc, next to the code —
   that is where it is useful and where it costs nothing. Anything specific to this video
   stays in src/${b.slug}/components/.

6. Write this video's entry as src/${b.slug}/VIDEO.md — composition id, resolution, fps,
   exact voice-over duration, asset paths, timeline file, the act list, and the colour
   logic. Nothing about this video goes into CLAUDE.md: that file is loaded on every single
   turn of every future video, so a page pasted into it today is paid for by every video
   after this one, forever. CLAUDE.md has no ВІДЕО section any more — do not recreate one.

This video has NO downloaded assets. There is no public/resources/${b.videoDir}/ folder and
nothing will create one, so anything that loads a file off disk will fail at render:
Logo, PhotoPlate, SourceFrame, QuoteBlock and VramFormula all read from public/resources/
and are therefore off limits here. Everything on screen is drawn in code — type, shapes,
SVG you write yourself, and the shared components that need no files. The one exception is
the channel mark inside Overlay, which lives in public/brand/ and is always there.

Rules for this pass:
${EDITING}
${NO_STILLS}
- Motion is opacity, Y-translate and scaleX — no slow zooms (rule 5). On-screen text must
  not duplicate the narration: a full line of text is only justified when it is a quote
  with attribution, or something the voice does not say.
- Work act by act and finish each one before starting the next. Do not go back over an act
  you have already finished unless lint points at it.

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
export function scenesRepairPrompt(b: SceneBrief, problem: string, facts: SceneFacts): string {
  const sharedBlock = facts.sharedApi
    ? `The signatures of everything in src/shared/, generated from the files themselves, so
that a "wrong argument" error can be settled without opening anything:

"""
${facts.sharedApi}
"""

`
    : "";

  return `The Remotion composition in ${b.srcDir} does not build. Fix it.

\`npm run lint\` (eslint + tsc over the whole repository) reports:
"""
${problem}
"""

A previous run may have been cut off in the middle — by a session limit, a crash or a
stop — so expect half-finished work rather than a clean codebase: a file that imports a
module nobody created, a scene renamed on one side of the import only, a variable left
over from an edit that never finished.

Read CLAUDE.md first, then the files the errors point at. The act boundaries are in
${b.timelineCsvPath} and the sentence timings in ${b.toonPath}; open them only if an error
is actually about timing.

${sharedBlock}Rules for this pass:
- FIX, do not rewrite. Most of this composition is finished and correct; the work already
  done cost an hour. Change what the errors name and what those changes force.
- If an import points at a module that does not exist, decide which side is right — the
  file may have been renamed, or never written. If the scene is genuinely missing, write
  it, matching the neighbouring acts in structure and style.
- The composition must cover the whole timeline: every act in ${b.timelineCsvPath} plus
  the ${b.outroSec}s outro, with no gaps and no overlaps.
- Never silence an error instead of fixing it: no \`any\`, no ts-ignore, no eslint-disable,
  no deleting a variable that something actually needs.
${EDITING}
${NO_STILLS}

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
 * Начитки таблицею тут навмисно немає, хоч у великому промпті вона є. Правка
 * стосується одного акта й займає десяток ходів, тож двадцять три кілобайти
 * тексту на всі п'ятнадцять актів коштували б тут дорожче, ніж два прицільні
 * читання файлу. Правило «ціна факту — це його розмір, помножений на число
 * ходів» працює в обидва боки.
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
the act boundaries in ${b.timelineCsvPath}, the sentence and word timings in ${b.toonPath} —
open those only for the act the request is about, not for the whole video.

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
- If this changes something recorded about this video in src/${b.slug}/VIDEO.md — the colour
  logic, the act list — update that file too.
${EDITING}
${NO_STILLS}

Then run \`npm run lint\` yourself and keep going until it passes. Stills get re-rendered from
this composition the second you stop, and the person who asked is waiting to look at them.`;
}
