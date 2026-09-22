import { sectionSec, timecode } from "../domain/description";

/**
 * Промпт, яким модель пише картку відео для каналу.
 *
 * Модель тут не складає опис цілком — вона дає чотири речі окремо: три назви,
 * обіцянку на перші рядки, назви розділів і теги. Склеює їх наш код, і саме в
 * цьому вся суть. Таймкодів у відповіді немає взагалі: модель називає номер
 * секції, а час підставляється з реальної озвучки. Вигаданий таймкод веде в
 * порожнечу, а один невдалий рядок ламає блок розділів цілком — YouTube мовчки
 * не показує жодного, якщо перший не нульовий.
 *
 * Секції — це блоки сценарію, розділені `<--->`: автор поділив ними відео сам,
 * озвучка зробила з кожного окремий чанк, і в `timeline.csv` у них є справжній
 * час. Тобто межі розділів не вибираються й не вгадуються — вони вже є, і від
 * моделі потрібна лише назва до кожної. Це й рятує від дрібноти: розділів рівно
 * стільки, скільки в сценарії блоків.
 *
 * Сам промпт англійською, як і в інших кроках: на нього ходять і чужі моделі.
 * Мова відповіді від цього не міняється — вона задана окремим правилом і
 * дорівнює мові начитки.
 */

/** Секція відео: блок сценарію з часом і текстом. */
export type Section = {
  /** Номер у списку — саме його модель повертає замість таймкоду. */
  i: number;
  /** Секунда початку. Моделі показується як таймкод. */
  at: number;
  text: string;
};

export type PublishBrief = {
  /** Робоча назва задачі — те, з чого починалось відео. */
  title: string;
  /** Бриф, з якого писався сценарій. */
  description: string;
  /** Секції відео по порядку. Вони ж — увесь текст начитки. */
  sections: Section[];
  /**
   * Секції з блоків сценарію, а не нарізані по часу.
   *
   * Різниця для промпта не косметична: блокам можна довіряти як межам тем і
   * просити назву до кожного, а нарізаному по хвилинах — ні, там межа може
   * впасти посеред думки.
   */
  fromScript: boolean;
  /** Початок сценарію: потрібен, лише коли секцій немає. */
  excerpt: string;
  /** Довжина озвучки — щоб модель знала масштаб. */
  durationSec: number | null;
  /** Що вже стоїть у картці: модель має покращити це, а не почати з нуля. */
  currentTitle: string;
  currentDescription: string;
};

export function publishPrompt(b: PublishBrief): string {
  const sectionBlock = b.sections
    .map((x) => `[${x.i}] ${timecode(x.at)}\n${x.text}`)
    .join("\n\n");

  const chapters = b.sections.length
    ? `The chapters are the SECTIONS above, one to one:
- give every section in the list a title, in order, from [${b.sections[0]!.i}] to [${b.sections[b.sections.length - 1]!.i}];
${
  b.fromScript
    ? "- the section boundaries are already right: they are the blocks the script is divided into. Do not split them further and do not invent chapters inside a section;"
    : `- these sections were cut by time, roughly every ${Math.round(sectionSec() / 60)} min, so a boundary may have landed mid-topic: if a section starts in the middle of the same discussion, simply give it no title;`
}
- if two neighbouring sections are one topic, title only the first and skip the second: fewer chapters is better than two in a row about the same thing;
- every chapter is a NUMBER in brackets; we substitute the timecode ourselves;
- the first chapter must be section [${b.sections[0]!.i}] — that is the start of the video;
- a chapter title is 2-6 words about the substance of the section, not a retelling of its first sentence. In the language of the narration, e.g. "Як працює MoE", "Тести на llama.cpp", "Обмеження й відомі баги";
- the first chapter is the intro, the last is the summary or the outro;
- chapter titles do not repeat each other and together read as the contents of the video.`
    : "Do not make chapters: there are no timed sections, and invented timecodes lead nowhere.";

  return `You are writing the video card for a YouTube channel.

Working title: ${b.title}
Brief: ${b.description}
Video length: ${b.durationSec ? timecode(b.durationSec) : "unknown"}
Current title in the card: ${b.currentTitle}
Current description:
"""
${b.currentDescription || "(empty)"}
"""

${
  b.sections.length
    ? `The sections of the video — the section number in brackets, then its time and the narration text:
"""
${sectionBlock}
"""`
    : `The opening of the script:
"""
${b.excerpt}
"""`
}

Give the titles, the hook, the chapters and the tags.

Titles (three of them):
- in the same language as the narration;
- up to 100 characters, no ALL CAPS throughout, no emoji, no clickbait like "the shocking truth";
- the three must differ in angle, not be three retellings of one.

The hook is the first paragraph of the description — what is visible under the player and in search:
- 1-3 sentences, 200-400 characters, in the same language as the narration;
- concrete detail from the video itself: what exactly is examined, whose it is, what it was tested on, what came out of it;
- call things by their names — models, hardware, versions, the numbers from the narration;
- one solid paragraph, no line breaks, no hashtags, no links, no emoji;
- opening with "In this video..." is allowed, but concrete detail must follow immediately, not "we will look at the topic in detail".

${chapters}

Tags: 10-15 of them, lowercase, without hash signs, together no longer than 400 characters — this is the YouTube tags field, not hashtags in the description.

Hashtags: 5-8 for the last line of the description — short, one topic word each, no spaces inside; write them without the hash sign, we add the hashes ourselves.

Do NOT write the business email, the timecode block, the list of sources or the hashtag line into the description — we assemble the description ourselves from what you give. Do not invent links: the sources arrive from the script as a separate list and will land under the timecodes on their own.

As the last line of your reply output JSON and nothing else:
{"titles":["..","..",".."],"hook":"..","chapters":[{"i":0,"title":".."},{"i":7,"title":".."}],"tags":["..",".."],"hashtags":["..",".."]}`;
}
