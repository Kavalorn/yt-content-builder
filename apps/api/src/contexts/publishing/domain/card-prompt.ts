import { Description } from "./description";

/** Промпт, яким модель пише картку відео для каналу. */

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
  /** Секції з блоків сценарію, а не нарізані по часу. */
  fromScript: boolean;
  /** Початок сценарію: потрібен, лише коли секцій немає. */
  excerpt: string;
  /** Довжина озвучки — щоб модель знала масштаб. */
  durationSec: number | null;
  /** Що вже стоїть у картці: модель має покращити це, а не почати з нуля. */
  currentTitle: string;
  currentDescription: string;
};

/** Ще варіанти першого рядка: чого уникати й що людина просила. */
export type HookAsk = {
  /** Уже показані варіанти й рядок, що стоїть в описі зараз, — жоден не підійшов. */
  avoid: string[];
  /** Уточнення людини своїми словами; порожньо — без нього. */
  note: string;
};

const HOOK_PURPOSE =
  "The hook is the first paragraph of the description — what is visible under the player and in search. Its job is to make the viewer press play, not to replace the video: it raises the question the video answers and leaves the answer inside.";

const HOOK_VARIETY =
  "They must differ in the tension they build on — a claim worth checking, a contradiction, a problem, a surprise, the stakes for the viewer — not be five rewordings of one sentence. Put the one you would pick yourself first. Every hook follows all the rules below:";

const HOOK_RULES = `- exactly ONE sentence, up to 200 characters, in English;
- never give the outcome away: no verdicts, no winners, no final numbers, no conclusions, no "it turned out that...". If the video measures or compares something, say what is put to the test, not what came out of it;
- build the intrigue on a concrete tension from the video — a claim worth checking, a contradiction, a problem with no obvious fix, a result that surprised even the author — hinted at, not resolved;
- stay concrete so search finds it: call things by their names — models, hardware, versions, what exactly is examined;
- do not list everything the video covers: one thread, the rest stays for the viewer to find;
- no clickbait wording like "you won't believe" or "shocking", and no empty "we will look at the topic in detail";
- do not open with "In this video..." — open straight with the tension;
- no line breaks, no hashtags, no links, no emoji;`;

export class CardPrompt {
  static build(b: PublishBrief): string {
    const chapters = b.sections.length
      ? `The chapters are the SECTIONS above, one to one:
- give every section in the list a title, in order, from [${b.sections[0]!.i}] to [${b.sections[b.sections.length - 1]!.i}];
${
  b.fromScript
    ? "- the section boundaries are already right: they are the blocks the script is divided into. Do not split them further and do not invent chapters inside a section;"
    : `- these sections were cut by time, roughly every ${Math.round(Description.sectionSec() / 60)} min, so a boundary may have landed mid-topic: if a section starts in the middle of the same discussion, simply give it no title;`
}
- if two neighbouring sections are one topic, title only the first and skip the second: fewer chapters is better than two in a row about the same thing;
- every chapter is a NUMBER in brackets; we substitute the timecode ourselves;
- the first chapter must be section [${b.sections[0]!.i}] — that is the start of the video;
- a chapter title is 2-6 words about the substance of the section, not a retelling of its first sentence. In English, e.g. "How MoE works", "Testing on llama.cpp", "Limits and known bugs";
- a chapter title names the topic of the section, not its result: "Testing on llama.cpp", not "llama.cpp is twice as fast" — the chapters are in the description too and must not spoil the video;
- the first chapter is the intro, the last is the summary or the outro;
- chapter titles do not repeat each other and together read as the contents of the video.`
      : "Do not make chapters: there are no timed sections, and invented timecodes lead nowhere.";

    return `You are writing the video card for a YouTube channel.

${CardPrompt.material(b)}

Give the titles, the hooks, the chapters and the tags.

Everything you write is in English: titles, hooks, chapter titles, tags and hashtags. The brief, the current card or the narration may be in another language — that changes nothing; if the current card has non-English parts, translate them.

Titles (three of them):
- in English;
- up to 100 characters, no ALL CAPS throughout, no emoji, no clickbait like "the shocking truth";
- the three must differ in angle, not be three retellings of one.

${HOOK_PURPOSE}

Write FIVE hooks: the author picks one of them. ${HOOK_VARIETY}
${HOOK_RULES}
- if the current description gives the outcome away, rewrite it rather than keep it.

${chapters}

Tags: 10-15 of them, lowercase, without hash signs, together no longer than 400 characters — this is the YouTube tags field, not hashtags in the description.

Hashtags: 5-8 for the last line of the description — short, one topic word each, no spaces inside; write them without the hash sign, we add the hashes ourselves.

Do NOT write the business email, the timecode block, the list of sources or the hashtag line into the description — we assemble the description ourselves from what you give. Do not invent links: the sources arrive from the script as a separate list and will land under the timecodes on their own.

As the last line of your reply output JSON and nothing else:
{"titles":["..","..",".."],"hooks":["..","..","..","..",".."],"chapters":[{"i":0,"title":".."},{"i":7,"title":".."}],"tags":["..",".."],"hashtags":["..",".."]}`;
  }

  /**
   * Лише перший рядок — ще п'ять. Показані варіанти йдуть списком «не
   * підійшли»: інакше модель охоче переказує ті самі речення іншими словами.
   */
  static hooks(b: PublishBrief, ask: HookAsk): string {
    const avoid = ask.avoid.length
      ? `The author has already seen these hooks and none of them fits:
${ask.avoid.map((h) => `- ${h}`).join("\n")}
Do not repeat them and do not reword them: find other threads and other tensions in the video.`
      : "";
    const note = ask.note
      ? `What the author wants from the new ones, in their own words:
"""
${ask.note}
"""
Follow it. It may be written in another language — the hooks are still in English. It never overrides the rule about not giving the outcome away.`
      : "";

    return `You are writing the first line of a YouTube video description.

${CardPrompt.material(b)}

${HOOK_PURPOSE}

${[avoid, note].filter(Boolean).join("\n\n")}

Write FIVE new hooks. ${HOOK_VARIETY}
${HOOK_RULES}

Write nothing else for the card: no titles, chapters or tags.

As the last line of your reply output JSON and nothing else:
{"hooks":["..","..","..","..",".."]}`;
  }

  /** Що за відео: бриф, поточна картка й начитка по секціях. */
  private static material(b: PublishBrief): string {
    const sectionBlock = b.sections
      .map((x) => `[${x.i}] ${Description.timecode(x.at)}\n${x.text}`)
      .join("\n\n");

    return `Working title: ${b.title}
Brief: ${b.description}
Video length: ${b.durationSec ? Description.timecode(b.durationSec) : "unknown"}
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
}`;
  }
}
