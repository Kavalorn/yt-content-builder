import { Timeline } from "../../domain/parse/timings";
import { SCENE_NOTES_RULES, SCENE_NOTES_SECTION } from "./script";

/**
 * Опис сцен для готового тексту — того, що прийшов без опису: вставленого
 * руками. Той самий формат, що пише сценарист, але без джерел: факти — лише з
 * начитки. Канал модель бачить через `CLAUDE.md` теки каналу — виклик іде з неї.
 */

export type StoryboardBrief = {
  title: string;
  /** Бриф задачі. Порожньо — текст вставила людина. */
  description: string;
  /** Блоки сценарію — так, як їх ріже чанкер озвучки. */
  blocks: string[];
};

/** Сценарій із номерами блоків — щоб розділи опису йшли за ними. */
function numbered(blocks: string[]): string {
  return blocks.map((b, i) => `[Block ${i + 1}]\n${b}`).join(`\n\n${Timeline.BLOCK_MARK}\n\n`);
}

export class StoryboardPrompt {
  static build(b: StoryboardBrief): string {
    const n = b.blocks.length;
    return `Write the scene notes for a YouTube video whose narration is already written and voiced.

TITLE: ${b.title}
BRIEF: ${b.description.trim() || "(none — the author wrote the script themselves)"}

The scene notes are the brief the scene builder will work from when it turns this narration
into motion graphics. The builder sees the narration and the channel's style rules; the
notes tell it what each block is really about and what to put on screen. They are never
spoken.

The narration is below. Blocks are separated by a line ${Timeline.BLOCK_MARK}; each block becomes one act of
the video. The block labels are added for you and are not part of the text.

"""
${numbered(b.blocks)}
"""

Write one section per block, in the same order — ${n} section${n === 1 ? "" : "s"}:

${SCENE_NOTES_SECTION}

- Only facts that are in the narration. Do not add figures, dates, names or quotes it does
  not state: a chart drawn from a number you are not sure of is worse than no chart.
${SCENE_NOTES_RULES}

Reply with the notes and nothing else: start with "## Block 1", no preamble, no closing
remarks, no code fences.`;
  }
}
