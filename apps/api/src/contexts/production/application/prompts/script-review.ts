import { CHARS_PER_SEC } from "@ycb/contracts";
import { Timeline } from "../../domain/parse/timings";
import { ScriptBlocks } from "../../domain/script-blocks";
import { ScriptReviewReply, type ScriptIssue } from "../../domain/script-review";
import { ShortSentences } from "../../domain/short-sentences";
import { ScriptPrompt } from "./script";

/**
 * Оцінка сценарію як ролика для каналу — і переписування за нею.
 *
 * Це не фактчек: людина питає, чи добре текст написаний для YouTube, а не чи
 * правдиві цифри. Канал модель бачить через `CLAUDE.md` теки каналу — виклик іде
 * з неї.
 */

export type ReviewBrief = {
  title: string;
  /** Бриф, з якого писався текст. Порожньо — текст вставила людина. */
  description: string;
  targetSec: number;
  /** Блоки сценарію — так, як їх ріже чанкер озвучки. */
  blocks: string[];
};

export type FixBrief = {
  blocks: string[];
  /** Вибрані людиною зауваження з оцінки. */
  issues: ScriptIssue[];
};

/** Сценарій із номерами блоків — щоб зауваження могли на них посилатись. */
function numbered(blocks: string[]): string {
  return blocks.map((b, i) => `[Block ${i + 1}]\n${b}`).join(`\n\n${Timeline.BLOCK_MARK}\n\n`);
}

/** Довжина — як у чанкера: пара важить те, що прочитає голос. */
const charsOf = (blocks: string[]) => blocks.reduce((n, b) => n + ScriptBlocks.chars(b), 0);

/** Пари в тексті — не розмітка, яку варто прибрати, а запис для голосу й субтитрів разом. */
const PAIRS = `Curly-brace pairs {written|spoken} write one thing twice: the TTS voice reads only the
right half, the subtitles show only the left half — {1996|nineteen ninety-six}, {API|A P I}.`;

export class ScriptReviewPrompt {
  static review(b: ReviewBrief): string {
    const hook = Math.round(20 * CHARS_PER_SEC);
    const minutes = Math.round((charsOf(b.blocks) / CHARS_PER_SEC / 60) * 10) / 10;

    return `You are a YouTube script editor. Judge how well this narration script is written as a
video for this channel, and say what to improve.

CLAUDE.md in this folder describes the channel: its niche, its audience and its rules for
scripts. Judge the script against them.

TITLE: ${b.title}
BRIEF: ${b.description.trim() || "(none — the author wrote the script themselves)"}
TARGET LENGTH: ${Math.round(b.targetSec / 60)} minutes; the script runs about ${minutes} minutes
(${CHARS_PER_SEC} characters per second of narration).

The script is fed to a TTS model as is. Blocks are separated by a line ${Timeline.BLOCK_MARK}; each
block becomes one act of the video. The block labels below are added for you and are not
part of the text. ${PAIRS} They are not a flaw to report.

"""
${numbered(b.blocks)}
"""

This is NOT a fact-check: do not verify figures, names or claims against the world, and do
not open any files or pages. Do not judge visuals either — only the words.

What to judge, most important first:

1. The opening. Most of the audience a video loses, it loses in block 1, and the steepest
   part of that is the first twenty seconds (about ${hook} characters). Does the first
   sentence deliver what the TITLE promises — the news, the result, the claim — rather
   than background? Does the viewer know within twenty seconds why it matters to them?
   Is there throat-clearing? Is a question left open that a later block pays off?
2. The promise. Does the video deliver what the title and the opening promise? A hook
   that the body later undercuts or contradicts costs trust.
3. Listening, not reading. Sentence length, how many figures a listener can hold in one
   breath, jargon explained once and then plain words, long names repeated too often,
   anything that sounds written rather than spoken. A sentence under ${ShortSentences.MIN_WORDS} words is an
   issue: the channel's narration does not use fragments.
4. Structure and pacing. One idea per block, carried to a turn; momentum between blocks;
   a sagging middle; an ending that lands on a payoff instead of trailing off into a list.
5. The viewer. Why this channel's viewer should care, and whether that is said early and
   kept alive, not only at the end.
6. Filler and repetition: sentences that carry no information or tension.
7. Channel rules from CLAUDE.md. A call to like, subscribe or comment anywhere in the
   narration is an issue: the end card asks for that on screen, without words.

Rules for your answer:

- Write in Ukrainian. Quotes from the script stay verbatim, in the script's own language.
- Score 1-10 as an honest editor would: 5 is a passable video, 8 is strong, 10 is rare.
- Issues: 3 to 8, the most damaging first. Each must be fixable by rewriting the text —
  say exactly what to change and how, not "improve the pacing". If the script is strong,
  give fewer issues rather than invented ones.
- "quote" is a short exact excerpt from the script (under 200 characters) that the issue
  is about, or "" when the issue is about the whole script.
- "block" is the block number the issue is about, or null.
- Strengths: 2 to 4 short points, so a rewrite keeps them.

As the last thing in your reply output JSON and nothing after it:
{"score":7.5,"verdict":"one sentence","strengths":["..",".."],"issues":[{"title":"up to eight words","detail":"what is wrong and exactly what to rewrite","quote":"..","block":1}]}`;
  }

  static fix(b: FixBrief): string {
    const length = charsOf(b.blocks);
    const issues = b.issues
      .map((x, i) => {
        const where = x.block ? ` (block ${x.block})` : "";
        const quote = x.quote ? `\n   Quote: "${x.quote}"` : "";
        return `${i + 1}. ${x.title}${where}\n   ${x.detail}${quote}`;
      })
      .join("\n\n");

    return `You are editing the narration script of a YouTube video for this channel. An editor
reviewed it; the author picked the notes below. Rewrite the script so that every one of
them is fixed. CLAUDE.md in this folder describes the channel and its rules for scripts.

NOTES TO FIX:

${issues}

THE SCRIPT — blocks are separated by a line ${Timeline.BLOCK_MARK}; the block labels are added for
you and are not part of the text:

"""
${numbered(b.blocks)}
"""

Rules:

- Fix what the notes ask and leave the rest alone: a passage no note touches stays as it
  is, word for word. This is an edit, not a new script.
- Keep exactly ${b.blocks.length} blocks, in the same order, separated by a line containing only
  ${Timeline.BLOCK_MARK}. Each block stays the same act of the video. No block may exceed
  ${ScriptPrompt.MAX_BLOCK_CHARS} characters.
- Keep the total length within ten percent of the current ${length} characters, unless a
  note asks to cut or to expand.
- Keep the language of the script.
- Add no new facts, figures, names or quotes. Rephrase, reorder, cut or reuse what the
  script already says.
- It goes to a TTS model as is: plain prose, no headings, no markdown, no labels, no
  bracketed notes. No call to like, subscribe or comment anywhere.
- ${PAIRS} Keep every pair in a passage you leave alone exactly as it is. A number or a
  spelled-out acronym you add or move goes in such a pair too: the right half in words
  ("nineteen ninety-six", "A P I"), the left half as an article writes it.
- No sentence you write or rewrite is shorter than ${ShortSentences.MIN_WORDS} words: fold a short beat into
  the sentence next to it rather than leaving it on its own.

Output the whole revised script, without the block labels, between a line
${ScriptReviewReply.SCRIPT_OPEN} and a line ${ScriptReviewReply.SCRIPT_CLOSE}, and nothing after it.`;
  }
}
