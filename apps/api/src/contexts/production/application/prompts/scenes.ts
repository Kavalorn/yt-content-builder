import type { Dialect } from "../../../assistant/public-api";
import type { Act } from "../../domain/parse/timings";
import type { Cue } from "../../domain/parse/toon";
import type { AppKit } from "../../domain/video-app";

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
 * Стиль, палітра й правила монтажу лишаються в `CLAUDE.md` відео-аппи каналу: вона
 * конституція репозиторію, і переказувати її тут не треба.
 *
 * Аппи в каналів різні, і промпт питає аппу, що в ній уже є (`AppKit`). Є готове
 * відео — форма береться з нього; є стандартна обв'язка першої аппи — вона
 * названа поіменно. Немає нічого — це перше відео порожньої аппи, і форма
 * композиції розписана тут цілком, а стиль каналу модель складає сама й
 * записує в конституцію.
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
  /**
   * Що вже лежить у теці композиції від обірваної спроби.
   *
   * Крок агентний і йде годину; його обриває і ліміт, і перезапуск сервера, і
   * межа часу. Наступний запуск починає з чистого промпта — і модель, не
   * знаючи про зроблене, пише ті самі файли наново. У журналі це виглядає так,
   * ніби вона забуває: «write: timeline.ts» після кожної тиші.
   *
   * Порожньо — коли теки ще немає, і тоді промпт мовчить про це зовсім.
   */
  leftovers: string[];
  /** Що вже є в аппі: приклад композиції, стандартна обв'язка, компоненти з файлами. */
  kit: AppKit;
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
const editing = (d: Dialect) => `- Edit files with the ${d.write} and ${d.edit} tools. Never rewrite a file through the shell —
  no \`cat > file <<EOF\`, no \`sed -i\`, no \`python\` doing string replacement. Two reasons,
  both measured: a shell edit makes the whole file come back into your context as an
  attachment, which cost 78 KB on the last video for nine edits; and matching a literal
  block by hand fails on invisible whitespace, which cost a further round of debugging
  with \`od -c\`. Edit takes the same two strings and neither problem exists.`;

/**
 * Начитка — партитура для рота, а не текст для екрана.
 *
 * Промпт сценарію просить розводити абревіатури пробілами («A I», «G P T»,
 * «V RAM») і писати числа словами («nineteen ninety-six»): інакше чанкер
 * qwen3-tts читає «AI» як слово, а «1996» — як «one nine nine six». Ці ж рядки
 * приїжджають сюди начиткою, і модель, яка робить підпис із фрази начитки,
 * переносить розводку на екран. У готовому відео це виглядало як помилка друку:
 * `label="A I RESEARCH ITSELF"`, «the A I is out of control».
 *
 * Правило одне на всі три промпти: на екрані слова пишуться так, як їх пишуть
 * люди, і збіг із начиткою тут не потрібен — глядач чує одне, читає інше, і це
 * норма монтажу.
 */
const SCREEN_TEXT = `- The narration is a score for a TTS voice, not screen copy. Everything in it that is
  spelled for the mouth stays in the mouth: "A I", "G P T", "M I T", "V RAM" are
  pronunciation hints, and so are numbers written as words — "nineteen ninety-six",
  "zero point six billion", "Apache two point zero". On screen they are written the way a
  human writes them: AI, GPT, MIT, VRAM, 1996, 0.6B, Apache 2.0. This holds for every
  string that gets rendered — titles, labels, captions, chart axes, chips, lists. A
  spaced-out acronym or a spelled-out year on screen reads as a typo to every viewer.`;

/**
 * Ті самі розводки, але знайдені в НАШІЙ начитці.
 *
 * Правило вище загальне, а це — список того, що модель побачить у себе перед
 * очима через десять рядків. Коштує рядок тексту, і саме він робить різницю між
 * «я знаю правило» і «я бачу, що ось це саме той випадок».
 *
 * Ловимо тільки ряди з двох і більше одиночних великих літер: «V RAM» сюди не
 * потрапить, зате й «A NASA report» не перетвориться на «ANASA».
 */
function spelledOut(texts: string[]): string {
  const found = new Set<string>();
  for (const text of texts) {
    for (const m of text.matchAll(/\b(?:[A-Z] ){1,5}[A-Z]\b/g)) found.add(m[0]);
  }
  if (found.size === 0) return "";

  const pairs = [...found]
    .slice(0, 12)
    .map((s) => `"${s}" → ${s.replaceAll(" ", "")}`)
    .join(" · ");

  return `The narration below spells these out for the voice. On screen they are written normally:
${pairs}`;
}

/** І про кадри: їх знімає крок, а не модель. */
const NO_STILLS = `- Do not render stills, and do not open any PNG. The pipeline renders one still per act
  plus the outro the moment you stop, and shows them to a person who then asks for changes
  in words. Rendering them yourself repeats work that is about to happen anyway — the last
  video spent sixteen \`remotion still\` runs on it — and reading them back puts two
  megabytes of image into a context that every later turn has to carry.`;

/**
 * Слово моделі про те, що роботу завершено.
 *
 * Потрібне через те, як виглядає кінець ліміту зовні. Виклик, який упрів у
 * ліміт, і виклик, який усе доробив і аж тоді впрів, повертають однакову
 * помилку — і крок досі вважав обидва обривом. Другий випадок коштував
 * найдорожче: композиція вже написана, а конвеєр після відновлення ліміту йшов
 * кликати модель знову.
 *
 * Мітку модель друкує САМА й лише коли справді закінчила. Вірити їй на слово
 * все одно ніхто не збирається — крок після цього перевіряє файли на диску й
 * ганяє лінт, — але це те єдине, чого з диска не видно: чи модель вважає
 * роботу закінченою, чи її обірвали на півдорозі.
 */
export const DONE_MARK = "SCENES-COMPLETE";

const FINISHED = `
When the work of this pass is done and lint passes, end your reply with this line, alone,
with nothing after it:

${DONE_MARK}

Print it only when it is true. It tells the pipeline you are finished, so that a session
limit hit one second later is not mistaken for work cut in half — and so nobody pays for
calling you again to redo what is already on disk. If you stop early for any reason, do
not print it: say what is left instead.`;

/**
 * Те, що вже написано, — не чернетка, а зроблена робота.
 *
 * Просити «продовж» замість «напиши» тут принципово: години роботи й гроші вже
 * витрачені, а переписування з нуля ще й міняє те, що вже перевірили.
 */
function leftoverBlock(b: SceneBrief, files: string[]): string {
  if (files.length === 0) return "";
  return `
A previous attempt at this composition was interrupted — by a provider limit, a timeout,
or a server restart. Its work is still on disk in ${b.srcDir}:

${files.map((f) => `  ${f}`).join("\n")}

Read these before you write anything. Continue from them: keep what is already right,
finish what is missing, fix what is wrong. Do not start the composition over and do not
overwrite a finished file just to write it your way — that work is paid for already.
`;
}

/** «A, B and C» — так, як ці імена читались у промпті досі. */
const listed = (names: string[]): string =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/**
 * З чого модель бере форму композиції.
 *
 * Готове відео тієї ж аппи — найдешевший і найточніший спосіб: два файли
 * замість сторінки опису, і стиль там уже той, що треба. Коли відео ще немає,
 * відкривати нічого — і тоді конституція каже, що в стилі ще не вирішено.
 */
function exampleIntro(kit: AppKit): string {
  const constitution = `Read CLAUDE.md first and follow it — it is the constitution of this repository, not a
suggestion. It carries the rules and the channel palette. Everything about style comes
from there.`;

  if (kit.example) {
    return `${constitution}

Everything else you need is in this message. The one thing still worth opening is
src/${kit.example}/Main.tsx together with src/${kit.example}/timeline.ts: that is the
most recent complete example and the pattern to follow. Read those two files, not the
whole folder.`;
  }

  return `${constitution}

This repository has no finished video yet: you are building its FIRST composition. There
is no example to copy, so the structure is spelled out below in full — follow it exactly,
the pipeline depends on it. The look of the channel is yours to establish: CLAUDE.md says
what is still undecided (palette, fonts, the persistent background and the overlay) and
asks you to write your decisions back into it, so that every later video keeps them.
Everything else you need is in this message; src/ holds nothing but Root.tsx and index.ts,
so there is nothing to explore.`;
}

function timelineItem(b: SceneBrief, kit: AppKit): string {
  if (kit.example) {
    return `1. src/${b.slug}/timeline.ts
   Same shape as src/${kit.example}/timeline.ts: FPS = 30,
   AUDIO_DURATION = ${b.voiceSec.toFixed(2)}, OUTRO_DURATION = ${b.outroSec},
   TOTAL_DURATION, the sec/off/rel helpers, SceneDef, and the SCENES array.
   Group the scenes with // ── Act N · Title ── banners.`;
  }

  return `1. src/${b.slug}/timeline.ts — exactly these exports, all times in seconds:
     export const FPS = 30;
     export const AUDIO_DURATION = ${b.voiceSec.toFixed(2)};
     export const OUTRO_DURATION = ${b.outroSec};
     export const TOTAL_DURATION = AUDIO_DURATION + OUTRO_DURATION;
     export const sec = (s: number) => Math.round(s * FPS);
     export type SceneProps = { start: number };
     export type SceneComponent = React.FC<SceneProps>;
     // seconds from the scene's own start → frames
     export const off = (t: number) => Math.round(t * FPS);
     // absolute narration timestamp → frame inside a scene that starts at \`start\`
     export const rel = (start: number) => (t: number) => Math.round((t - start) * FPS);
     export type SceneDef = { id: string; start: number; end: number; Component: SceneComponent };
     export const SCENES: SceneDef[] = [ … ];
   Import every act file as a namespace — import * as A1 from "./scenes/Act1<Name>" — and
   the outro as import * as OutroScene from "./scenes/Outro". The preview reads these
   relative imports to check that every scene file exists, so keep them in this form.
   Group the scenes with // ── Act N · Title ── banners. The outro is the last scene, from
   AUDIO_DURATION to TOTAL_DURATION.`;
}

function mainItem(b: SceneBrief, kit: AppKit): string {
  if (kit.example && kit.plumbing) {
    return `3. src/${b.slug}/Main.tsx
   Follow src/${kit.example}/Main.tsx exactly:
   <Audio src={staticFile("${b.voiceStatic}")} />,
   <BackgroundMusic src="${b.bedStatic}" volume={${b.bedVolume}} />, <Bg />, the SCENES map
   wrapped in Sequence + Scene, and <Overlay /> last. Keep
   showInTimeline={showScenesInTimeline(SCENES.length)} on the Sequence: Studio rebuilds its
   timeline tree on every played frame, and on a film this long the scene rows alone halve
   the preview frame rate. The prop is Studio-only — the render never sees it.
   Use exactly volume={${b.bedVolume}}, whatever the example uses: its level was set for its
   own track, for a reason written in its own comment, and that reason does not apply here.`;
  }

  if (kit.example) {
    return `3. src/${b.slug}/Main.tsx
   Follow src/${kit.example}/Main.tsx exactly — the same layers in the same order and the
   same components, with this video's files: the narration staticFile("${b.voiceStatic}")
   and the background music "${b.bedStatic}" at exactly volume ${b.bedVolume}, whatever the
   example uses — its level was set for its own track. Keep whatever the example does to
   hide scene rows from the Studio timeline on long films.`;
  }

  return `3. src/${b.slug}/Main.tsx — one <AbsoluteFill> with, in this order:
   - <Audio src={staticFile("${b.voiceStatic}")} /> (Audio from @remotion/media) — the
     narration, at full volume;
   - the background music "${b.bedStatic}" at volume ${b.bedVolume}, with a short fade-in and a
     fade-out that lands at the very end of the outro, so it never cuts off mid-note. Make it
     a reusable src/shared/BackgroundMusic.tsx — every later video needs the same thing;
   - the persistent background of the channel (src/shared/, CLAUDE.md rule 15);
   - SCENES.map(...), each scene in <Sequence from={sec(scene.start)}
     durationInFrames={sec(scene.end) - sec(scene.start)} layout="none"
     showInTimeline={SCENES.length <= 20}>. The showInTimeline prop matters: Studio rebuilds
     its timeline on every played frame, and on a long film the scene rows alone halve the
     preview frame rate. It is Studio-only — the render never sees it. A cross-fade wrapper
     for the scenes, if you want one, is another reusable component for src/shared/;
   - the channel overlay last: the channel logo from public/brand/ if there is one there,
     and a thin progress bar of the whole film.`;
}

function rootItem(b: SceneBrief, kit: AppKit): string {
  if (kit.example) {
    return `4. Register the composition in src/Root.tsx as id="${b.compositionId}",
   1920x1080, fps 30, durationInFrames from TOTAL_DURATION — same style as the
   compositions already there.`;
  }

  return `4. Register the composition in src/Root.tsx. Root is still an empty fragment — replace
   the fragment with the composition, keep import "./index.css" first, and import what you
   need from ./${b.slug}/Main and ./${b.slug}/timeline under aliases, so the next video
   can be registered next to this one without a clash:
     <Composition id="${b.compositionId}" component={…Main} width={1920} height={1080}
       fps={…FPS} durationInFrames={…sec(…TOTAL_DURATION)} />
   Composition comes from "remotion".`;
}

export function scenesPrompt(b: SceneBrief, acts: Act[], facts: SceneFacts, d: Dialect): string {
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

It is spoken text, written to be pronounced, and it is not screen copy: never paste a
line of it into a component as it stands. ${spelledOut(facts.sentences.map((s) => s.text))}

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
${leftoverBlock(b, facts.leftovers)}
${exampleIntro(facts.kit)}

These are the acts. They come from the chunk boundaries of the actual audio, so they are
fixed and you cannot move them:

${rows}

${narrationBlock}

${sharedBlock}

Create:

${timelineItem(b, facts.kit)}

2. src/${b.slug}/scenes/ActN<Name>.tsx — the scene components themselves, one file per
   act. Aim for four to six scenes per act. Each takes { start }: the scene's absolute
   start in the recording, so use rel(start) from ../timeline to turn an absolute
   narration timestamp into a frame.

${mainItem(b, facts.kit)}

${rootItem(b, facts.kit)}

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
nothing will create one, so anything that loads a file off disk will fail at render${
    facts.kit.fileBound.length
      ? `:
${listed(facts.kit.fileBound)} ${facts.kit.fileBound.length === 1 ? "reads" : "all read"} from public/resources/
and ${facts.kit.fileBound.length === 1 ? "is" : "are"} therefore off limits here`
      : ""
  }. Everything on screen is drawn in code — type, shapes,
SVG you write yourself, and the shared components that need no files. ${
    facts.kit.plumbing
      ? `The one exception is
the channel mark inside Overlay, which lives in public/brand/ and is always there.`
      : `The one exception is
the channel's own brand files in public/brand/, if there are any.`
  }

Rules for this pass:
${editing(d)}
${NO_STILLS}
- Motion is opacity, Y-translate and scaleX — no slow zooms (rule 5). On-screen text must
  not duplicate the narration: a full line of text is only justified when it is a quote
  with attribution, or something the voice does not say.
${SCREEN_TEXT}
- Work act by act and finish each one before starting the next. Do not go back over an act
  you have already finished unless lint points at it.

Finally, run \`npm run lint\` yourself and keep fixing until it passes. Fix the code, not
the types: no \`any\`, no ts-ignore, and do not delete a scene to make an error go away.
The composition has to build — a still frame gets rendered from it the moment you finish.
${FINISHED}`;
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
export function scenesRepairPrompt(b: SceneBrief, problem: string, facts: SceneFacts, d: Dialect): string {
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
${SCREEN_TEXT}
${editing(d)}
${NO_STILLS}

Finally run \`npm run lint\` and keep going until it passes. A still gets rendered from this
composition the second you stop.
${FINISHED}`;
}

/**
 * Які акти названі в замовленні.
 *
 * Таблетка в панелі дописує в поле «Акт 3 (0:12–1:05): », тож номер у тексті є
 * майже завжди — а з нього видно, який шматок начитки й який файл сцени класти
 * в промпт. Не знайшли номера — промпт просто не звужується, і правка йде як
 * раніше, за пошуком по файлах.
 */
function mentionedActs(request: string, acts: Act[]): Act[] {
  const ids = new Set<number>();
  // Межа слова тут своя: `\b` вважає словом лише латиницю, і «Акт 2» повз неї
  // проходив мовчки. Тому спереду стоїть «будь-що, тільки не літера» — воно ж
  // рятує від «факт 3».
  for (const m of request.matchAll(/(?:^|[^\p{L}])(?:act|акт[\p{L}]*)\s*№?\s*(\d{1,2})/giu)) {
    ids.add(Number(m[1]));
  }
  // Півдесятка названих актів — це вже не правка, а перебирання відео: начитка
  // на них важить майже стільки ж, скільки на все, тож звуження втрачає сенс.
  const named = acts.filter((a) => ids.has(a.id));
  return named.length > 0 && named.length <= 4 ? named : [];
}

/**
 * Файли композиції списком.
 *
 * Дешевий спосіб зняти з правки ходи на пошук: `ls`, `glob`, «а як називається
 * сцена третього акта». Рядок на файл, півтора десятка рядків на відео — і
 * модель одразу відкриває той єдиний файл, який їй потрібен.
 */
function fileMap(b: SceneBrief, scenes: string[], named: Act[]): string {
  if (scenes.length === 0) return "";

  const want = new Set(named.map((a) => a.id));
  const rows = scenes.map((name) => {
    const m = /^Act(\d+)/i.exec(name);
    const id = m ? Number(m[1]) : null;
    const mark = id !== null && want.has(id) ? "   ← the request is about this one" : "";
    return `  src/${b.slug}/scenes/${name}${mark}`;
  });

  return `The files of this composition, so that nothing has to be searched for:

  src/${b.slug}/timeline.ts
  src/${b.slug}/Main.tsx
${rows.join("\n")}`;
}

/** Замовлення на правку: слова людини й усе, що ми зібрали для них наперед. */
export type FixRequest = {
  /** Слова людини, дослівно. */
  text: string;
  /** Знімок екрана, якщо його додали. Моделі йде шлях, відкриває вона сама. */
  shot?: string | null;
  /** Імена файлів у `src/<slug>/scenes/` — щоб їх не шукали командою. */
  scenes: string[];
  /** Речення з таймінгами: у промпт піде лише названий акт. */
  sentences: Cue[];
  /** Спільні компоненти аппи, що читають файли з диска, — на цьому відео вони впадуть. */
  fileBound: string[];
};

/**
 * Промпт правки руками.
 *
 * Не те саме, що лагодження: там композиція не збиралась, і доказом був вивід
 * лінта. Тут вона збирається, кадри відрендерені, людина їх подивилась — і
 * бачить одне конкретне місце, яке треба поправити. Тому головне в цьому
 * промпті не «що зробити», а «чого НЕ чіпати»: решту композиції вже прийняли,
 * і будь-яке непрохане покращення тут — це регрес.
 *
 * Друге головне — ціна. Правка одного акта вийшла в 41 хід і 2,6 млн токенів
 * прочитаного контексту: модель відкривала CLAUDE.md, яку їй і так підкладають
 * на кожному ході, шукала файл сцени командами, читала сценарій, timeline.csv і
 * `.toon` — три копії одних і тих самих слів на ВСЕ відео заради одного акта.
 * Правило «ціна факту — це його розмір, помножений на число ходів, які
 * лишились» тут працює так само, як у великому промпті, тільки навпаки: класти
 * наперед треба не все, а рівно названий акт.
 *
 * Тому: начитка — лише тих актів, які названі в замовленні; список файлів —
 * готовий; великі файли на диску — під прямою забороною. Коли номера акта в
 * словах немає, промпт повертається до старої поради шукати самому: гірше, але
 * робоче.
 *
 * Слова людини йдуть дослівно, у лапках. Переказувати їх своїми — означає
 * втратити те єдине, заради чого цей виклик існує.
 *
 * Рядок про знімок стоїть одразу після слів людини й перед списком актів
 * навмисно — картинка тут уточнює саме слова («ось це місце»), а не правила.
 */
export function scenesFixPrompt(b: SceneBrief, acts: Act[], req: FixRequest, d: Dialect): string {
  const named = mentionedActs(req.text, acts);
  const script = named.length > 0 ? narration(named, req.sentences) : "";

  const narrationBlock = script
    ? `THE NARRATION of the act${named.length > 1 ? "s" : ""} the request names — one sentence
per line, preceded by the second it starts at in the recording. Scene boundaries sit on
these starts, so this is also the timing you need.

It is spoken text and not screen copy. ${spelledOut(named.map((a) => a.text))}

"""
${script}
"""

That is everything those acts say, so do NOT open ${b.scriptPath}, ${b.timelineCsvPath}
or ${b.toonPath}: they hold the same words again for the whole video, and the .toon holds
every word of it twice over. If the request turns out to be about a different act, read
that act's scene file — not those three.`
    : `The request does not name an act, so find the place yourself: read the scene files that
look right and match them against what is on screen. ${b.timelineCsvPath} has the act
boundaries and ${b.toonPath} the sentence timings — open them only if the change is about
timing, and even then look only at the act you are changing. Both cover the whole video
and are large.`;

  return `The Remotion composition in ${b.srcDir} is finished and it builds: \`npm run lint\` passes
and a still frame has been rendered out of every act. Someone has now watched those frames
and the preview, and asks for one thing to be changed.

Their words, verbatim:
"""
${req.text}
"""
${
  req.shot
    ? `
They also attached a screenshot of the problem: ${req.shot}
Open it with the ${d.read} tool before you touch anything — it is a picture of the thing they are
describing, and it says which element and which frame they mean. Where the picture and the
words disagree, the picture is the evidence and the words are the request.
`
    : ""
}
The acts, so that "act 3" means exactly one thing:

${actRows(acts)}

${narrationBlock}

${fileMap(b, req.scenes, named)}

Rules for this pass:
- CLAUDE.md is the constitution of this repository and it is ALREADY in your context —
  it is loaded as project memory before your first turn. Do not open it: reading it
  again buys nothing, and every later turn of this call then carries a second copy.
- Read as little as you can. This is one small change, and everything you open stays in the
  context of every turn that follows it. A one-act fix opens that act's scene file, the entry
  in src/${b.slug}/timeline.ts if the timing moves, and nothing else — no walking through the
  other acts, no reading src/shared/ end to end, no listing the folder.
- Change what was asked and what that change forces — nothing else. Everything else in this
  composition has already been looked at and accepted by a person, so an improvement nobody
  asked for is a regression here.
- If it cannot be done as literally stated — it contradicts CLAUDE.md, or the thing it names
  is not there — do the nearest thing that honours the intent and say so in your final
  message. Do not do nothing, and do not do something else silently.
- Act boundaries in ${b.timelineCsvPath} are fixed: they come from the real audio. Scene
  boundaries inside an act may move, but they stay on sentence starts, and the composition
  still has to cover the whole timeline — every act plus the ${b.outroSec}s outro, no gaps
  and no overlaps. AUDIO_DURATION stays ${b.voiceSec.toFixed(2)} and OUTRO_DURATION stays
  ${b.outroSec}.
- Nothing on screen may load a file off disk: there is no public/resources/${b.videoDir}/
  folder${
    req.fileBound.length
      ? `, so ${listed(req.fileBound)} ${req.fileBound.length === 1 ? "remains" : "remain"} off limits`
      : ""
  }.
  Everything is drawn in code.
- Before using anything from src/shared/, open that one file and read the actual signature.
- Never silence an error instead of fixing it: no \`any\`, no ts-ignore, no eslint-disable,
  and never delete a scene to make an error go away.
- If this changes something recorded about this video in src/${b.slug}/VIDEO.md — the colour
  logic, the act list — update that file too.
${SCREEN_TEXT}
${editing(d)}
${NO_STILLS}

Then run \`npm run lint\` — once, when the edits are done, not after each one: it runs eslint
and tsc over every video in the repository and takes minutes. Fix what it says about the files
you touched and keep going until those are clean. If it complains about a file you never
opened, that error was already there: leave it alone and name it in your final message. Stills
get re-rendered from this composition the second you stop, and the person who asked is waiting
to look at them.
${FINISHED}`;
}
