import { networkInterfaces } from "node:os";
import { Injectable } from "@nestjs/common";
import type { PeoplePost } from "@ycb/contracts";
import { config, STEP_TITLES } from "../../../platform/config";
import { ChannelCatalog } from "../../publishing/public-api";
import { SubscriptionFeed } from "../../research/public-api";
import { TelegramText, type ChannelTag } from "../domain/telegram-text";
import { TelegramSentRepository } from "../infrastructure/persistence/telegram-sent.repository";
import { TelegramApi, TelegramError, type InlineButton, type MessageOptions } from "../infrastructure/telegram/telegram.api";
import { WaitingJobs } from "./ports/waiting-jobs.port";
import { TelegramLinkService } from "./telegram-link.service";

/** За один прохід — не більше: решта піде наступним, а чат не завалить зливою. */
const MAX_PER_TICK = 20;
/** Відправлене пам'ятаємо чотири місяці — пости живуть у базі три. */
const KEEP_MS = 120 * 86_400_000;
/** Telegram радить не частіше раза на секунду в один чат. Тести ставлять нуль. */
const pauseMs = () => {
  const raw = Number(process.env.YCB_TELEGRAM_PAUSE_MS ?? NaN);
  return Number.isFinite(raw) && raw >= 0 ? raw : 1100;
};
/** Кнопка несе до 64 байтів: дія, канал і пост. */
const CALLBACK_MAX = 64;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Outgoing = { key: string; text: string; options: MessageOptions };

/**
 * Доставка в Telegram: нове з дзвіночків і задачі, що чекають людину.
 *
 * Кожна подія — окремим повідомленням і один раз. З дзвіночків іде лише
 * побачене після прив'язки чату: прив'язати бота не означає отримати все, що
 * назбиралось. Задачі, навпаки, — стан, а не подія: та, що чекає просто зараз,
 * приходить, навіть якщо стала чекати раніше.
 */
@Injectable()
export class TelegramDelivery {
  private busy = false;

  constructor(
    private readonly link: TelegramLinkService,
    private readonly api: TelegramApi,
    private readonly sent: TelegramSentRepository,
    private readonly feed: SubscriptionFeed,
    private readonly jobs: WaitingJobs,
    private readonly channels: ChannelCatalog,
  ) {}

  /** Один прохід: зібрати невідправлене й відправити. Повертає, скільки пішло. */
  async tick(): Promise<number> {
    const secrets = this.link.current();
    if (this.busy || !secrets?.chat) return 0;
    this.busy = true;
    try {
      const outgoing = this.collect(secrets.chat.linkedAt, Date.now());
      const done = this.sent.sent(outgoing.map((o) => o.key));
      const queue = outgoing.filter((o) => !done.has(o.key)).slice(0, MAX_PER_TICK);

      let count = 0;
      for (const message of queue) {
        if (count > 0) await sleep(pauseMs());
        try {
          await this.api.sendMessage(secrets.token, secrets.chat.id, message.text, message.options);
          this.sent.mark(message.key);
          this.link.report(null);
          count += 1;
        } catch (error) {
          const problem = error instanceof Error ? error.message : String(error);
          // Сам лист не годиться (розмітка, довжина) — пропускаємо його, а не стаємо на ньому щоразу.
          if (error instanceof TelegramError && error.code === 400) {
            this.sent.mark(message.key);
            this.link.report(`повідомлення не пішло: ${problem}`);
            continue;
          }
          // Забагато, бот заблокований, мережа — решта почекає наступного проходу.
          this.link.report(problem);
          break;
        }
      }
      this.sent.prune(Date.now() - KEEP_MS);
      return count;
    } finally {
      this.busy = false;
    }
  }

  /** Пост — текстом і кнопкою перекладу; з перекладом — кнопкою назад до оригіналу. */
  renderPost(
    owner: string,
    post: PeoplePost,
    translation: { text: string; quote: string | null } | null = null,
  ): { text: string; options: MessageOptions } {
    const action = translation ? "or" : "tr";
    const data = `${action}|${owner}|${post.id}`;
    const buttons: InlineButton[] =
      Buffer.byteLength(data) <= CALLBACK_MAX
        ? [{ text: translation ? "оригінал" : "🇺🇦 українською", callback_data: data }]
        : [];
    return {
      text: TelegramText.post(post, { now: Date.now(), channel: this.tagOf(owner), translation }),
      // Картинка з поста — прев'ю; без неї прев'ю X лише засмічує повідомлення.
      options: { buttons, preview: post.media[0]?.thumb ?? null },
    };
  }

  private collect(since: number, now: number): Outgoing[] {
    const out: Outgoing[] = [];

    // Задачі першими: вони тримають відео, а пост почекає й хвилину.
    for (const w of this.jobs.waiting()) {
      out.push({
        key: `job:${w.jobId}:${w.step}:${w.since}`,
        text: TelegramText.waiting(
          { title: w.title, stepTitle: STEP_TITLES[w.step], status: w.status, url: `${webBase()}/jobs/${w.jobId}` },
          { channel: this.tagOf(w.channelId) },
        ),
        options: { preview: null },
      });
    }

    const owners = this.channels.apps().map((c) => c.id);
    for (const owner of owners.length ? owners : [""]) {
      for (const item of this.feed.arrivals(owner, since)) {
        if (item.kind === "post") {
          out.push({ key: `post:${owner}:${item.id}`, ...this.renderPost(owner, item.post) });
        } else {
          out.push({
            key: `story:${owner}:${item.id}`,
            text: TelegramText.story(item.story, { now, channel: this.tagOf(owner) }),
            options: {},
          });
        }
      }
    }
    return out;
  }

  /** Назва каналу — лише коли їх кілька: з одним каналом підпис нічого не каже. */
  private tagOf(owner: string | null): ChannelTag {
    const channels = this.channels.apps();
    if (channels.length < 2 || !owner) return null;
    return channels.find((c) => c.id === owner)?.title ?? null;
  }
}

/**
 * Адреса інтерфейсу для посилань у повідомленнях — у локальній мережі, бо їх
 * відкривають із телефона, а `localhost` там — сам телефон.
 */
function webBase(): string {
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === "IPv4" && !net.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(net.address)) {
        return `http://${net.address}:${config.port}`;
      }
    }
  }
  return `http://localhost:${config.port}`;
}
