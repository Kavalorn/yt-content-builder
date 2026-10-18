import { Injectable } from "@nestjs/common";
import { SubscriptionFeed } from "../../research/public-api";
import { TelegramText } from "../domain/telegram-text";
import { TelegramApi, TelegramError, type TelegramChat, type TelegramUpdate } from "../infrastructure/telegram/telegram.api";
import { TelegramDelivery } from "./telegram-delivery.service";
import { TelegramLinkService } from "./telegram-link.service";

const LINKED = "Готово ✓ Сюди приходитимуть нові пости й статті з дзвіночків і задачі, що чекають на вас.";
const PRIVATE = "Це приватний бот.";

/**
 * Що бот робить у відповідь: `/start <код>` прив'язує чат, кнопка під постом
 * перекладає його українською й назад. Чужим — одна фраза й нічого більше.
 */
@Injectable()
export class TelegramBot {
  constructor(
    private readonly link: TelegramLinkService,
    private readonly api: TelegramApi,
    private readonly delivery: TelegramDelivery,
    private readonly feed: SubscriptionFeed,
  ) {}

  async handle(update: TelegramUpdate): Promise<void> {
    const secrets = this.link.current();
    if (!secrets) return;

    const message = update.message;
    const start = message?.text ? /^\/start(?:@\w+)?(?:\s+(\S+))?/.exec(message.text.trim()) : null;
    if (message && start) {
      const chat = message.chat;
      if (secrets.chat?.id === chat.id) {
        await this.api.sendMessage(secrets.token, chat.id, "Уже підключено ✓", { preview: null });
      } else if (chat.type === "private" && start[1] && this.link.claim(start[1], { id: chat.id, title: titleOf(chat) })) {
        await this.api.sendMessage(secrets.token, chat.id, LINKED, { preview: null });
        // Задачі, що чекають просто зараз, — одразу, не чекаючи наступного проходу.
        void this.delivery.tick().catch(() => {});
      } else {
        await this.api.sendMessage(secrets.token, chat.id, PRIVATE, { preview: null });
      }
      return;
    }

    const query = update.callback_query;
    if (!query) return;
    if (!secrets.chat || query.message?.chat.id !== secrets.chat.id) {
      await this.api.answerCallbackQuery(secrets.token, query.id, PRIVATE);
      return;
    }

    const [action, owner = "", postId] = (query.data ?? "").split("|");
    const post = postId && (action === "tr" || action === "or") ? this.feed.post(owner, postId) : null;
    if (!post || !query.message) {
      await this.api.answerCallbackQuery(secrets.token, query.id, "поста вже немає");
      return;
    }

    const messageId = query.message.message_id;
    const show = async (translation: { text: string; quote: string | null } | null) => {
      const { text, options } = this.delivery.renderPost(owner, post, translation);
      try {
        await this.api.editMessageText(secrets.token, secrets.chat!.id, messageId, text, options);
      } catch (error) {
        // Двічі поспіль та сама кнопка — текст уже такий; Telegram на це сердиться, а ми ні.
        if (!(error instanceof TelegramError && /not modified/i.test(error.message))) throw error;
      }
    };

    if (action === "or") {
      await this.api.answerCallbackQuery(secrets.token, query.id);
      await show(null);
      return;
    }

    // Переклад складається секунди, а кнопка без відповіді крутиться — відповідаємо одразу.
    const ready = post.translation;
    await this.api.answerCallbackQuery(secrets.token, query.id, ready ? undefined : "перекладаю…");
    try {
      await show(ready ?? (await this.feed.translate(post.id)));
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      await this.api.sendMessage(secrets.token, secrets.chat.id, `Не вдалось перекласти: ${TelegramText.escape(why)}`, {
        preview: null,
      });
    }
  }
}

/** Як назвати чат у налаштуваннях: ім'я людини або @ім'я. */
function titleOf(chat: TelegramChat): string {
  const name = [chat.first_name, chat.last_name].filter(Boolean).join(" ");
  return name || (chat.username ? `@${chat.username}` : chat.title) || String(chat.id);
}
