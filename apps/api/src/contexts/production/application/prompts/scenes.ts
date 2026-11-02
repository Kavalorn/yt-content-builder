import type { AssetTone, AssetTrigger } from "@ycb/contracts";
import type { Dialect } from "../../../assistant/public-api";
import type { Act } from "../../domain/parse/timings";
import type { Cue } from "../../domain/parse/toon";
import type { SceneProblem } from "../../domain/scene-problem";
import { ScriptFiles } from "../../domain/script-files";
import { VideoAppRules, type AppKit } from "../../domain/video-app";

/** Промпт єдиного виклику, який робить відео. */

/** Лінт теки каналу — та сама команда, що її потім ганяє крок. */
const LINT = VideoAppRules.LINT;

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
  /** `null` — відео без музики. */
  bedStatic: string | null;
  /** Гучність підкладки під начиткою. Дефолт `BackgroundMusic` і є 0.1. */
  bedVolume: number;
  voiceSec: number;
  outroSec: number;
};

/** Файл бібліотеки, уже покладений у `public/` відео. */
export type SceneAsset = {
  label: string;
  /** Шлях для `staticFile()`. */
  staticPath: string;
  tone: AssetTone | null;
  /** Секунди початку речень, де назву вимовлено. */
  times: number[];
};

/** Набір бібліотеки, з якого цьому відео щось дісталось. */
export type SceneAssetSet = {
  name: string;
  trigger: AssetTrigger;
  /** Інструкція набору від власника каналу — дослівно. */
  prompt: string;
  files: SceneAsset[];
};

/** Те, що раніше модель добувала з диска сама. */
export type SceneFacts = {
  sentences: Cue[];
  sharedApi: string;
  /** Що вже лежить у теці композиції від обірваної спроби. */
  leftovers: string[];
  /** Що вже є в теці каналу: приклад композиції, стандартна обв'язка, компоненти з файлами. */
  kit: AppKit;
  /** Файли бібліотеки, які сервер підібрав за згадками й поклав у `public/`. */
  library: SceneAssetSet[];
  /**
   * Опис сцен, який модель сценарію написала разом із текстом. Порожньо — його
   * немає (ручний сценарій, задача старша за опис), і сцени йдуть з начитки.
   */
  notes?: string;
  /** Пари сценарію `{як пишеться|як читається}`: начитка — права половина, екран — ліва. */
  pairs?: SpokenPair[];
};

export type SpokenPair = { written: string; spoken: string };

/** Акти списком — межі з реальної озвучки, щоб було видно, який де. */
const actRows = (acts: Act[]): string =>
  acts
    .map(
      (a) =>
        `  Act ${a.id}: ${a.start.toFixed(2)}–${a.end.toFixed(2)}s ` +
        `(${(a.end - a.start).toFixed(0)}s) — ${a.text.slice(0, 100)}…`,
    )
    .join("\n");

/** Начитка як таблиця: акт, а під ним його речення з часом початку. */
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

/**
 * Опис сцен від сценариста: що показати в кожному акті й на яких фактах.
 * Модель сцен джерел не бачила — точні цифри, імена й цитати приходять звідси.
 * Це план, а не наказ: начитка важить більше, а вигляд — з конституції.
 */
function notesBlock(notes: string | undefined, acts: Act[]): string {
  if (!notes) return "";
  const sections = ScriptFiles.sections(notes);
  const match =
    sections === acts.length
      ? "Block N is act N."
      : `The notes have ${sections} section${sections === 1 ? "" : "s"} for ${acts.length} acts — the audio chunker split or merged
a block — so match each section to its act by the opening words it quotes, not by number.`;

  return `SCENE NOTES from the scriptwriter, written together with the narration — one section
per script block. ${match} The scriptwriter read the sources you have not seen, so the
figures, names and quotes here are checked facts: build charts, labels and logos from them
instead of guessing. The "Visual" lines are a plan for each act's picture, not a script —
improve on them wherever a better idea serves the narration. Where a note disagrees with the
narration, the narration wins: it is what is actually said. How things look still comes
from CLAUDE.md.

"""
${notes}
"""`;
}

/** Спільний для всіх трьох промптів блок про те, чим правити файли. */
const editing = (d: Dialect) => `- Edit files with the ${d.write} and ${d.edit} tools. Never rewrite a file through the shell —
  no \`cat > file <<EOF\`, no \`sed -i\`, no \`python\` doing string replacement. Two reasons,
  both measured: a shell edit makes the whole file come back into your context as an
  attachment, which cost 78 KB on the last video for nine edits; and matching a literal
  block by hand fails on invisible whitespace, which cost a further round of debugging
  with \`od -c\`. Edit takes the same two strings and neither problem exists.`;

/** Начитка — партитура для рота, а не текст для екрана. */
const SCREEN_TEXT = `- The narration is a score for a TTS voice, not screen copy. Everything in it that is
  spelled for the mouth stays in the mouth: "A I", "G P T", "M I T", "V RAM" are
  pronunciation hints, and so are numbers written as words — "nineteen ninety-six",
  "zero point six billion", "Apache two point zero". On screen they are written the way a
  human writes them: AI, GPT, MIT, VRAM, 1996, 0.6B, Apache 2.0. This holds for every
  string that gets rendered — titles, labels, captions, chart axes, chips, lists. A
  spaced-out acronym or a spelled-out year on screen reads as a typo to every viewer.`;

/**
 * Ті самі розводки, але знайдені в НАШІЙ начитці. Сценарій із парами
 * `{як пишеться|як читається}` каже екранний запис сам — його й беремо; без пар
 * лишається здогад за розписаними літерами.
 */
function spelledOut(texts: string[], known: SpokenPair[] = []): string {
  const said = texts.join("\n");
  const found = new Map<string, string>();
  for (const p of known) {
    if (found.size < 24 && said.includes(p.spoken)) found.set(p.spoken, p.written);
  }
  for (const text of texts) {
    for (const m of text.matchAll(/\b(?:[A-Z] ){1,5}[A-Z]\b/g)) {
      if (found.size < 24 && ![...found.keys()].some((s) => s.includes(m[0]))) found.set(m[0], m[0].replaceAll(" ", ""));
    }
  }
  if (found.size === 0) return "";

  const pairs = [...found].map(([spoken, written]) => `"${spoken}" → ${written}`).join(" · ");

  return `The narration below spells these out for the voice. On screen they are written exactly like this:
${pairs}`;
}

/** І про кадри: моделі їх не знімати й не розглядати. */
const NO_STILLS = `- Do not render stills or video, and do not open any PNG. The render step makes the film
  after you stop; rendering pieces of it yourself repeats that work — one video spent
  sixteen \`remotion still\` runs on it — and reading an image back puts megabytes into a
  context that every later turn has to carry.`;

/** Слово моделі про те, що роботу завершено. */
const DONE_MARK = "SCENES-COMPLETE";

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

/** Скільки моментів згадки називати на файл: далі — лише число. */
const TIMES_MAX = 6;

/** Що сказати про тон знаку. Світлий і кольоровий на темному тлі видно — про них мовчимо. */
const TONE_NOTE: Partial<Record<AssetTone, string>> = {
  dark:
    "a dark mark: on the channel's dark background it disappears as it is — put it on a light " +
    "plate or invert it (CSS filter: invert(1))",
};

const actAt = (acts: Act[], t: number): number | null =>
  acts.find((a) => t >= a.start - 0.01 && t < a.end)?.id ?? null;

function assetLine(f: SceneAsset, acts: Act[], withTimes: boolean): string {
  const parts = [`${f.label} — staticFile("${f.staticPath}")`];
  const tone = f.tone ? TONE_NOTE[f.tone] : undefined;
  if (tone) parts.push(tone);
  if (withTimes && f.times.length) {
    const shown = f.times.slice(0, TIMES_MAX).map((t) => {
      const act = actAt(acts, t);
      return act === null ? `${t.toFixed(2)}s` : `${t.toFixed(2)}s (act ${act})`;
    });
    const more = f.times.length - shown.length;
    parts.push(`said at ${shown.join(", ")}${more > 0 ? ` and ${more} more time${more === 1 ? "" : "s"}` : ""}`);
  }
  return `  ${parts.join(" · ")}`;
}

/**
 * Набори бібліотеки: що в кожному, де файл лежить і коли його назву вимовлено.
 * Інструкцію власника каналу — дослівно: вона може бути іншою мовою, і
 * переказ загубив би саме те, що в ній важливо.
 */
function librarySets(sets: SceneAssetSet[], acts: Act[]): string {
  return sets
    .map((set) => {
      const how =
        set.trigger === "always"
          ? "these files are for the whole video; use them wherever they fit."
          : "each of these is named in the narration at the times listed. Put the file on screen " +
            "when it is said — at least the first time, and again wherever the scene is about it. " +
            "It belongs in the scene being built at that moment, next to what is being said, " +
            "rather than in a scene of its own.";
      const own = set.prompt
        ? `\nThe channel owner's instructions for this set, verbatim — where they differ from the line above, they win:\n"""\n${set.prompt}\n"""`
        : "";
      return `«${set.name}» — ${how}${own}\n${set.files.map((f) => assetLine(f, acts, true)).join("\n")}`;
    })
    .join("\n\n");
}

/** Про файли з диска: або їх немає зовсім, або є рівно файли бібліотеки. */
function assetsRule(b: SceneBrief, facts: SceneFacts, acts: Act[]): string {
  const bound = facts.kit.fileBound;
  if (facts.library.length === 0) {
    return `This video has NO downloaded assets. There is no public/resources/${b.videoDir}/ folder and
nothing will create one, so anything that loads a file off disk will fail at render${
      bound.length
        ? `:
${listed(bound)} ${bound.length === 1 ? "reads" : "all read"} from public/resources/
and ${bound.length === 1 ? "is" : "are"} therefore off limits here`
        : ""
    }. Everything on screen is drawn in code — type, shapes,
SVG you write yourself, and the shared components that need no files. ${
      facts.kit.plumbing
        ? `The one exception is
the channel mark inside Overlay, which lives in public/brand/ and is always there.`
        : `The one exception is
the channel's own brand files in public/brand/, if there are any.`
    }`;
  }

  return `LIBRARY FILES. The pipeline matched these files from the channel's library against this
video and copied them into public/resources/${b.videoDir}/ — they are on disk now. Load each
one with staticFile() at exactly the path given.

${librarySets(facts.library, acts)}

Nothing else exists in public/resources/${b.videoDir}/ and nothing else will be added there, so
any other file off disk fails at render${
    bound.length
      ? `. ${listed(bound)} ${bound.length === 1 ? "reads" : "all read"} from public/resources/:
${bound.length === 1 ? "it is" : "they are"} usable only if the path ${bound.length === 1 ? "it builds" : "they build"} is exactly one of the files above`
      : ""
  }. Everything else on screen is drawn in code — type, shapes, SVG you write yourself, and the
shared components that need no files. ${
    facts.kit.plumbing
      ? `The channel mark inside Overlay lives in public/brand/ and is always there too.`
      : `The channel's own brand files in public/brand/, if there are any, are there too.`
  }`;
}

/** Те саме правило для правки — коротше: набори вже показані в першому проході. */
function fixAssetsRule(b: SceneBrief, req: FixRequest): string {
  const bound = req.fileBound;
  const files = req.library.flatMap((set) => set.files);
  if (files.length === 0) {
    return `- Nothing on screen may load a file off disk: there is no public/resources/${b.videoDir}/
  folder${
    bound.length ? `, so ${listed(bound)} ${bound.length === 1 ? "remains" : "remain"} off limits` : ""
  }.
  Everything is drawn in code.`;
  }
  return `- The only files on disk for this video are the library files copied into
  public/resources/${b.videoDir}/. Load them with staticFile() at exactly these paths:
${files.map((f) => `  ${assetLine(f, [], false)}`).join("\n")}
  Nothing else may be loaded off disk${
    bound.length
      ? `; ${listed(bound)} ${bound.length === 1 ? "is" : "are"} usable only with one of these paths`
      : ""
  }. Everything else is drawn in code.`;
}

/** З чого модель бере форму композиції. */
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

/** Відео без музики: приклад каналу її має, тож сказати треба прямо, інакше модель скопіює й підкладку. */
const NO_MUSIC = `This video has no background music: leave out <BackgroundMusic> and any other music
   track, even though the example has one — there is no bed file for this video.`;

function mainItem(b: SceneBrief, kit: AppKit): string {
  if (kit.example && kit.plumbing) {
    const layers = b.bedStatic
      ? `<Audio src={staticFile("${b.voiceStatic}")} />,
   <BackgroundMusic src="${b.bedStatic}" volume={${b.bedVolume}} />, <Bg />, the SCENES map`
      : `<Audio src={staticFile("${b.voiceStatic}")} />, <Bg />, the SCENES map`;
    const level = b.bedStatic
      ? `Use exactly volume={${b.bedVolume}}, whatever the example uses: its level was set for its
   own track, for a reason written in its own comment, and that reason does not apply here.`
      : NO_MUSIC;
    return `3. src/${b.slug}/Main.tsx
   Follow src/${kit.example}/Main.tsx exactly:
   ${layers}
   wrapped in Sequence + Scene, and <Overlay /> last. Keep
   showInTimeline={showScenesInTimeline(SCENES.length)} on the Sequence: Studio rebuilds its
   timeline tree on every played frame, and on a film this long the scene rows alone halve
   the preview frame rate. The prop is Studio-only — the render never sees it.
   ${level}`;
  }

  if (kit.example) {
    const files = b.bedStatic
      ? `the narration staticFile("${b.voiceStatic}")
   and the background music "${b.bedStatic}" at exactly volume ${b.bedVolume}, whatever the
   example uses — its level was set for its own track.`
      : `the narration staticFile("${b.voiceStatic}").
   ${NO_MUSIC}`;
    return `3. src/${b.slug}/Main.tsx
   Follow src/${kit.example}/Main.tsx exactly — the same layers in the same order and the
   same components, with this video's files: ${files} Keep whatever the example does to
   hide scene rows from the Studio timeline on long films.`;
  }

  const music = b.bedStatic
    ? `
   - the background music "${b.bedStatic}" at volume ${b.bedVolume}, with a short fade-in and a
     fade-out that lands at the very end of the outro, so it never cuts off mid-note. Make it
     a reusable src/shared/BackgroundMusic.tsx — every later video needs the same thing;`
    : "";
  return `3. src/${b.slug}/Main.tsx — one <AbsoluteFill> with, in this order:
   - <Audio src={staticFile("${b.voiceStatic}")} /> (Audio from @remotion/media) — the
     narration, at full volume;${music}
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

/** Що саме не так — словами того, хто це побачив: лінта, перевірки реєстрації чи упалого кроку. */
function repairHead(b: SceneBrief, problem: SceneProblem): string {
  switch (problem.source) {
    case "lint":
      return `The Remotion composition in ${b.srcDir} does not build. Fix it.

\`${LINT}\` (eslint + tsc over this channel's folder) reports:
"""
${problem.text}
"""`;
    case "registry":
      return `The Remotion composition in ${b.srcDir} is not registered. Fix it.

\`${LINT}\` passes, but the pipeline's own check of src/Root.tsx reports:
"""
${problem.text}
"""`;
    case "error":
      return `The Remotion composition in ${b.srcDir} is broken. Fix it.

The last run of this step stopped with this error:
"""
${problem.text}
"""

Find the cause before you change anything: a composition id that src/Root.tsx does not
register, a file that throws while rendering, a static file that is not where the code
looks for it. \`${LINT}\` may well pass already — it does not render anything.`;
  }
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

/**
 * Заставка після начитки. Коли в каналу є спільна, модель її не малює: інакше
 * кожне відео закінчувалось би по-своєму, а власник каналу хоче одну.
 */
function outroItem(b: SceneBrief, kit: AppKit): string {
  if (!kit.endCard) return "";
  return `
   The outro, src/${b.slug}/scenes/Outro.tsx, is the channel's end card: the same card ends
   every film, so do not design an outro of your own and do not pass the card anything.
   Write exactly this file:
     import { EndCard } from "../../shared/EndCard";
     import type { SceneComponent } from "../timeline";

     export const Outro: SceneComponent = () => <EndCard />;`;
}

/** Які акти названі в замовленні. */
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

/** Файли композиції списком. */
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
  /** Спільні компоненти каналу, що читають файли з диска, — на цьому відео вони впадуть. */
  fileBound: string[];
  /** Файли бібліотеки, покладені для цього відео, — єдине, що можна брати з диска. */
  library: SceneAssetSet[];
  pairs?: SpokenPair[];
};

export class ScenesPrompts {
  static readonly DONE_MARK = DONE_MARK;

  static compose(b: SceneBrief, acts: Act[], facts: SceneFacts, d: Dialect): string {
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
line of it into a component as it stands. ${spelledOut(facts.sentences.map((s) => s.text), facts.pairs)}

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

${notesBlock(facts.notes, acts)}

${sharedBlock}

Create:

${timelineItem(b, facts.kit)}

2. src/${b.slug}/scenes/ActN<Name>.tsx — the scene components themselves, one file per
   act. Aim for four to six scenes per act. Each takes { start }: the scene's absolute
   start in the recording, so use rel(start) from ../timeline to turn an absolute
   narration timestamp into a frame.${outroItem(b, facts.kit)}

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

${assetsRule(b, facts, acts)}

Rules for this pass:
${editing(d)}
${NO_STILLS}
- Motion is opacity, Y-translate and scaleX — no slow zooms (rule 5). On-screen text must
  not duplicate the narration: a full line of text is only justified when it is a quote
  with attribution, or something the voice does not say.
${SCREEN_TEXT}
- Work act by act and finish each one before starting the next. Do not go back over an act
  you have already finished unless lint points at it.

Finally, run \`${LINT}\` yourself and keep fixing until it passes. Fix the code, not
the types: no \`any\`, no ts-ignore, and do not delete a scene to make an error go away.
The composition has to build — the film gets rendered from it after you finish.
${FINISHED}`;
  }

  /** Промпт лагодження композиції — за лінтом, за реєстрацією чи за помилкою минулого заходу. */
  static repair(b: SceneBrief, problem: SceneProblem, facts: SceneFacts, d: Dialect): string {
    const sharedBlock = facts.sharedApi
      ? `The signatures of everything in src/shared/, generated from the files themselves, so
that a "wrong argument" error can be settled without opening anything:

"""
${facts.sharedApi}
"""

`
      : "";

    return `${repairHead(b, problem)}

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
  the ${b.outroSec}s outro, with no gaps and no overlaps.${
    facts.kit.endCard
      ? `
- scenes/Outro.tsx renders the channel's <EndCard /> from src/shared/EndCard and nothing
  else. If it is missing or says anything more, write it back to exactly that.`
      : ""
  }
- src/Root.tsx must register this video as <Composition id="${b.compositionId}" …>,
  1920x1080, fps and durationInFrames from src/${b.slug}/timeline.ts, in the same style as
  the compositions already there. Registering is the last item of the original task, so a
  run cut off near the end leaves it undone — and lint does not notice. If it is missing,
  add it; change nothing else in Root.tsx.
- Never silence an error instead of fixing it: no \`any\`, no ts-ignore, no eslint-disable,
  no deleting a variable that something actually needs.
${SCREEN_TEXT}
${editing(d)}
${NO_STILLS}

Finally run \`${LINT}\` and keep going until it passes. The film gets rendered from this
composition after you stop.
${FINISHED}`;
  }

  /** Промпт правки руками. */
  static fix(b: SceneBrief, acts: Act[], req: FixRequest, d: Dialect): string {
    const named = mentionedActs(req.text, acts);
    const script = named.length > 0 ? narration(named, req.sentences) : "";

    const narrationBlock = script
      ? `THE NARRATION of the act${named.length > 1 ? "s" : ""} the request names — one sentence
per line, preceded by the second it starts at in the recording. Scene boundaries sit on
these starts, so this is also the timing you need.

It is spoken text and not screen copy. ${spelledOut(named.map((a) => a.text), req.pairs)}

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

    return `The Remotion composition in ${b.srcDir} is finished and it builds: \`${LINT}\` passes.
Someone has now watched it in the preview and asks for one thing to be changed.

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
${fixAssetsRule(b, req)}
- Before using anything from src/shared/, open that one file and read the actual signature.
- Never silence an error instead of fixing it: no \`any\`, no ts-ignore, no eslint-disable,
  and never delete a scene to make an error go away.
- If this changes something recorded about this video in src/${b.slug}/VIDEO.md — the colour
  logic, the act list — update that file too.
${SCREEN_TEXT}
${editing(d)}
${NO_STILLS}

Then run \`${LINT}\` — once, when the edits are done, not after each one: it runs eslint
and tsc over every video of this channel and takes minutes. Fix what it says about the files
you touched and keep going until those are clean. If it complains about a file you never
opened, that error was already there: leave it alone and name it in your final message. The
person who asked is waiting to look at the result.
${FINISHED}`;
  }
}
