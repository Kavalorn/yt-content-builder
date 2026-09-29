/** Промпт мініатюри — перевірка напису Клодом у режимі `авто`. */

import type { Dialect } from "../../../assistant/public-api";

export type JudgeBrief = {
  /** Кадри цієї пачки — абсолютні шляхи, у тому ж порядку, що й індекси. */
  files: string[];
  /** Точні рядки, які мають бути на кадрі, — якщо вони відомі. */
  top: string | null;
  bottom: string | null;
  prompt: string;
  /** Котра це пачка й скільки їх дозволено — від цього залежить суворість. */
  round: number;
  rounds: number;
};

export class ThumbPrompts {
  /**
   * Подивитись на кадри й сказати, чи вийшло. Промпт шаблону Клод не пише й
   * не править: він лише бере кадр, де напис без помилок, або відкидає пачку.
   */
  static judge(b: JudgeBrief, d: Dialect): string {
    const list = b.files.map((f, i) => `${i}: ${f}`).join("\n");

    // Еталон тексту буває невідомий: шаблон міг не взяти рядки в лапки. Тоді
    // звіряти нема з чим, і вимога звужується до правопису.
    const lines = [
      b.top ? `- top: "${b.top}"` : null,
      b.bottom ? `- bottom: "${b.bottom}"` : null,
    ].filter(Boolean);

    const wanted = lines.length
      ? `The text that MUST be in the frame, word for word:
${lines.join("\n")}`
      : `No exact text was given here — the prompt does not quote it. Check against the prompt
itself: the frame must carry the text it asks for.`;

    const letters =
      b.top || b.bottom
        ? `Read every word letter by letter and compare it against the reference above.`
        : `Read every word letter by letter and check that these are real words spelled
   correctly, not a pattern that merely looks like text.`;

    return `OPEN each of these frames with the ${d.read} tool and look at them carefully.
This is batch ${b.round} of ${b.rounds}, generated from one prompt.

${list}

The prompt they were drawn from:
${b.prompt}

${wanted}

CHECK EVERY FRAME, in this order:
1. The letters. ${letters} An extra letter, a missing
   one, a flipped one, words run together, a line cropped at the edge — each of those is a
   reject. That is exactly how an image model fails, and "almost right" does not count.
2. Both lines are present — one at the top, one at the bottom. No extra text nobody asked
   for (captions, watermarks, stray writing on objects).
3. It reads in the feed. Picture this frame 168 pixels wide: if the top line turns into a
   grey smear at that size, it is too long or too thin.
4. The channel style: dark background, turquoise accent, no people, no emoji.

A usable frame is one that passed all four points. If several passed, take the one that
reads best in the feed, not the one that looks best full screen.

Return ONLY JSON, with nothing before or after it:
{"pick": <index of the usable frame, or null>, "reason": "one sentence: why this one, or what is wrong with each"}`;
  }
}
