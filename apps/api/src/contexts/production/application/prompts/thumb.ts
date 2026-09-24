/**
 * Промпти мініатюри — обидва для режиму `авто`.
 *
 * У режимі `підтвердити` моделі тут немає взагалі: промпт пише людина й вона ж
 * дивиться на кадри. `Авто` означає, що дивитись нема кому, — і саме тому тут
 * два звернення, а не одне. Перше складає промпт для Krea, друге відкриває
 * готові кадри й каже, чи вийшли літери.
 *
 * Друге і є суттю: дифузійна модель малює текст добре, але не щоразу, і
 * дізнатись про зайву літеру в слові можна лише подивившись. Автомат без цих
 * очей публікував би на канал мініатюри з «BREKAS» замість «BREAKS».
 *
 * Текст промптів англійською, як і в решті кроків: на них ходять і чужі
 * моделі, а на англійській вони тримаються помітно краще.
 */

import type { Dialect } from "../../../assistant/public-api";

export type ThumbBrief = {
  title: string;
  description: string;
  /** Початок сценарію — з нього видно, про що відео насправді. */
  excerpt: string;
  width: number;
  height: number;
  /** Еталони стилю каналу: абсолютні шляхи до кількох готових мініатюр. */
  refs: string[];
  /**
   * Скільки концептів потрібно: головний і варіанти для A/B-тесту в YouTube
   * Studio. Один — лише головний, як було до тестів.
   */
  concepts: number;
  /**
   * Промпт головного кадру, уже написаний людиною. Тоді модель його не
   * переписує, а дописує до нього лише варіанти для тесту.
   */
  fixed?: string | null;
};

/**
 * Правила, які однакові для обох звернень.
 *
 * Винесені окремо не заради краси: суддя мусить перевіряти рівно те, що просив
 * автор промпта. Два списки вимог, які розійшлись на одне слово, дають
 * нескінченний цикл — кадр щоразу «не відповідає», хоч промпт виконано.
 */
const TEMPLATE = `THE CHANNEL THUMBNAIL TEMPLATE (mandatory):
- Exactly two lines of text: ONE ACROSS THE TOP and ONE ACROSS THE BOTTOM. No other text.
- The top line is the hook, in capitals, short (2-5 words). Often a question.
- The bottom line is the qualifier or the promise, sentence case, up to six words.
- Both lines in ENGLISH. The model mangles Cyrillic almost every time — that is a
  limitation, not a style choice.
- Between the lines goes what the video is about: a diagram, a device, a comparison, a
  chart. That is what fills the centre of the frame.

THE CHANNEL STYLE:
- Dark background — near black with a blue-green cast, often with faint circuit traces.
- One accent colour: mint turquoise (around #15F2D6). It lights the lines, the labels and
  the occasional word.
- Text is white, heavy, sans-serif; the accented word may be turquoise.
- No stock photography of people, no emoji, no "look at me" frames or borders.`;

/**
 * Що саме просимо: один промпт, кілька концептів для тесту чи варіанти до
 * промпта, який уже написала людина. І в якій формі чекаємо відповідь.
 *
 * Варіанти для тесту мусять відрізнятись гачком — іншим верхнім рядком і іншим
 * центром кадру. Той самий задум іншими словами YouTube покаже як «Performed
 * same», і тест пропаде даремно.
 */
function task(b: ThumbBrief): { ask: string; answer: string } {
  const one = `{"top": "the top line", "bottom": "the bottom line", "prompt": "the full prompt in English"}`;
  const many = (n: number) =>
    `{"concepts": [${Array.from({ length: n }, () => one).join(", ")}]}`;

  const differ = `They go into a YouTube A/B test (Test & Compare), where viewers see them side by side
in the feed and the one that holds attention wins. So every concept must differ from the
others in the HOOK — a different top line AND a different centre of the frame — not be
the same idea reworded. All of them follow the template and the style below.`;

  if (b.fixed) {
    const extra = Math.max(1, b.concepts - 1);
    return {
      ask: `The main thumbnail prompt is already written by a person, and it stays as it is:
"""
${b.fixed}
"""

Write ${extra} alternative concept${extra > 1 ? "s" : ""} to it. ${differ}`,
      answer: many(extra),
    };
  }

  if (b.concepts > 1) {
    return {
      ask: `Write ${b.concepts} concepts. The first is the main thumbnail — your best one. ${differ}`,
      answer: many(b.concepts),
    };
  }

  return { ask: "", answer: one };
}

/**
 * Перше звернення: скласти промпт для Krea 2 Turbo — або кілька, для A/B-тесту.
 *
 * Текст на кадрі модель мусить відтворити БУКВАЛЬНО, тому промпт зобов'язаний
 * містити обидва рядки в лапках — інакше дифузійна модель напише щось своє, а
 * суддя не матиме з чим звіряти.
 */
export function thumbComposePrompt(b: ThumbBrief, d: Dialect): string {
  const refs = b.refs.length
    ? `First OPEN these channel thumbnails with the ${d.read} tool and look at them — they are
the style reference:
${b.refs.map((r) => `- ${r}`).join("\n")}`
    : `There are no reference thumbnails on disk — hold the style from the description below.`;

  const { ask, answer } = task(b);

  return `You are writing a prompt for the Krea 2 Turbo diffusion model, which will draw the
YouTube thumbnail for this video. The frame is ${b.width}x${b.height}.

${refs}

The video:
- Title: ${b.title}
- Description: ${b.description || "—"}
${b.excerpt ? `- Opening of the script:\n${b.excerpt}` : ""}

${ask ? `${ask}\n\n` : ""}${TEMPLATE}

HOW TO WRITE THE PROMPT:
- In English, one paragraph, no bullet lists.
- Both lines of text go in double quotes, word for word as they must appear in the frame.
  Those quotes are exactly what the frame will be checked against afterwards.
- Describe what is in the centre, what the light is, what the composition is. Krea holds
  concrete detail well and abstractions like "beautiful" or "professional" badly.
- Do not ask for anything that does not belong in the frame: watermarks, artist
  signatures, borders.

Return ONLY JSON, with nothing before or after it:
${answer}`;
}

export type JudgeBrief = {
  /** Кадри цієї пачки — абсолютні шляхи, у тому ж порядку, що й індекси. */
  files: string[];
  /**
   * Точні рядки, які мають бути на кадрі, — якщо вони відомі.
   *
   * `null` буває, коли промпт написала людина й не взяла текст у лапки: дістати
   * його звідти нема звідки. Тоді звірка йде не з еталоном, а з самим промптом,
   * і вимога звужується до «слова написані правильно».
   */
  top: string | null;
  bottom: string | null;
  prompt: string;
  /** Котра це пачка й скільки їх дозволено — від цього залежить суворість. */
  round: number;
  rounds: number;
};

/**
 * Друге звернення: подивитись на кадри й сказати, чи вийшло.
 *
 * Головна вимога — буквальність. Модель схильна пробачати «майже правильно»,
 * а на мініатюрі саме «майже» і вбиває: глядач бачить не слово, а помилку.
 * Тому питання поставлене як звірка по літерах, а не як «чи гарно».
 */
export function thumbJudgePrompt(b: JudgeBrief, d: Dialect): string {
  const list = b.files.map((f, i) => `${i}: ${f}`).join("\n");

  // Еталон тексту буває невідомий: промпт міг написати чоловік і не взяти
  // рядки в лапки. Тоді звіряти нема з чим, і вимога звужується до правопису.
  const lines = [
    b.top ? `- top: "${b.top}"` : null,
    b.bottom ? `- bottom: "${b.bottom}"` : null,
  ].filter(Boolean);

  const wanted = lines.length
    ? `The text that MUST be in the frame, word for word:
${lines.join("\n")}`
    : `No exact text was given here — a person wrote the prompt. Check against the prompt
itself: the frame must carry the text it asks for.`;

  const letters =
    b.top || b.bottom
      ? `Read every word letter by letter and compare it against the reference above.`
      : `Read every word letter by letter and check that these are real words spelled
   correctly, not a pattern that merely looks like text.`;

  return `OPEN each of these frames with the ${d.read} tool and look at them carefully.
This is batch ${b.round} of ${b.rounds}, generated from one prompt with different seeds.

${list}

The prompt they were drawn from:
${b.prompt}

${wanted}

CHECK EVERY FRAME, in this order:
1. The letters. ${letters} An extra letter, a missing
   one, a flipped one, words run together, a line cropped at the edge — each of those is a
   reject. That is exactly how a diffusion model fails, and "almost right" does not count.
2. Both lines are present — one at the top, one at the bottom. No extra text nobody asked
   for (captions, watermarks, stray writing on objects).
3. It reads in the feed. Picture this frame 168 pixels wide: if the top line turns into a
   grey smear at that size, it is too long or too thin.
4. The channel style: dark background, turquoise accent, no people, no emoji.

A usable frame is one that passed all four points. If several passed, take the one that
reads best in the feed, not the one that looks best full screen.

Return ONLY JSON, with nothing before or after it:
{"pick": <index of the usable frame, or null>, "reason": "one sentence: why this one, or what is wrong with each", "promptFix": "<the corrected prompt, if the prompt itself is at fault — otherwise null>"}

About "promptFix": change the prompt only when the same fault repeats across every frame
and the cause is the wording — a line too long, too many words, text asked for where there
is nowhere to put it. If the frames were merely unlucky with their seeds, leave it null:
the next batch goes with the same prompt and different seeds.`;
}
