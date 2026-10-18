import type { NewsStory, PeoplePost } from "@ycb/contracts";

/**
 * Повідомлення для Telegram — HTML-розміткою, якою бот пише в чат.
 *
 * Telegram приймає до 4096 знаків разом із розміткою, тож текст поста
 * ріжеться із запасом: довгі лонгріди X бувають на десятки тисяч знаків, а
 * повністю їх однаково відкривають за посиланням.
 */

/** Скільки знаків тексту поста лишається в повідомленні. */
const POST_MAX = 3000;
/** Процитоване — довідка, а не друге читання. */
const QUOTE_MAX = 280;

/** Чий канал — лише коли каналів кілька; `null` — не підписувати. */
export type ChannelTag = string | null;

/** Що чекає людину в задачі: назва кроку вже людською мовою. */
export type WaitingLine = {
  title: string;
  stepTitle: string;
  /** `awaiting_input` — крок не піде, доки щось не оберуть; `waiting` — готовий результат на підтвердження. */
  status: "waiting" | "awaiting_input";
  url: string;
};

export class TelegramText {
  static escape(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /** Обрізати до межі слова, з трикрапкою. */
  static clip(text: string, max: number): string {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const space = cut.lastIndexOf(" ");
    return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
  }

  /** «щойно», «3 год», «2 дн.» — від виходу до відправки. */
  static age(publishedAt: number, now: number): string {
    const hours = Math.max(0, (now - publishedAt) / 3_600_000);
    if (hours < 1) return "щойно";
    if (hours < 24) return `${Math.round(hours)} год`;
    return `${Math.round(hours / 24)} дн.`;
  }

  /**
   * Пост людини. `translation` — показати переклад замість оригіналу (кнопкою
   * під повідомленням); процитоване тоді теж перекладене, якщо модель його дала.
   */
  static post(
    post: PeoplePost,
    opts: { now: number; channel?: ChannelTag; translation?: { text: string; quote: string | null } | null },
  ): string {
    const e = TelegramText.escape;
    const body = opts.translation?.text ?? post.text;
    const lines = [
      `${TelegramText.channel(opts.channel)}<b>${e(post.name)}</b> @${e(post.handle)}`,
      "",
      e(TelegramText.clip(body, POST_MAX)),
    ];
    if (post.quote) {
      const quote = opts.translation?.quote ?? post.quote.text;
      lines.push(
        "",
        `↪ <i>${e(post.quote.name)} @${e(post.quote.handle)}: ${e(TelegramText.clip(quote.replace(/\s+/g, " "), QUOTE_MAX))}</i>`,
      );
    }
    lines.push(
      "",
      [
        `<a href="${e(post.url)}">на X</a>`,
        TelegramText.age(post.publishedAt, opts.now),
        opts.translation ? "переклад" : null,
      ]
        .filter(Boolean)
        .join(" · "),
    );
    return lines.join("\n");
  }

  /** Матеріал джерела: назва посиланням, звідки, вік і бали. */
  static story(story: NewsStory, opts: { now: number; channel?: ChannelTag }): string {
    const e = TelegramText.escape;
    const units = story.sourceKind === "github" ? "зірок" : "балів";
    const meta = [
      e(story.sourceTitle),
      TelegramText.age(story.publishedAt, opts.now),
      story.score !== null ? `${story.score} ${units}` : null,
      story.comments !== null ? `💬 ${story.comments}` : null,
      story.discussion ? `<a href="${e(story.discussion)}">обговорення</a>` : null,
    ].filter(Boolean);
    return [
      `${TelegramText.channel(opts.channel)}📰 <b><a href="${e(story.url)}">${e(story.title)}</a></b>`,
      meta.join(" · "),
    ].join("\n");
  }

  /**
   * Задача чекає людину. Адреса — простим текстом, а не посиланням у розмітці:
   * вона в локальній мережі, і Telegram такі в посиланнях не завжди приймає.
   */
  static waiting(job: WaitingLine, opts: { channel?: ChannelTag }): string {
    const e = TelegramText.escape;
    const what = job.status === "awaiting_input" ? "чекає на вибір" : "чекає підтвердження";
    return [
      `${TelegramText.channel(opts.channel)}⏸ <b>${e(job.title)}</b>`,
      `${e(job.stepTitle)} — ${what}`,
      e(job.url),
    ].join("\n");
  }

  private static channel(tag: ChannelTag | undefined): string {
    return tag ? `<i>${TelegramText.escape(tag)}</i> · ` : "";
  }
}
