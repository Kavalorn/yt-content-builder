import { Injectable } from "@nestjs/common";

/**
 * Bot API Telegram — ті кілька методів, якими бот читає й пише.
 *
 * Сервер працює на домашній машині без публічної адреси, тож вебхука немає:
 * оновлення бот забирає сам довгим опитуванням (`getUpdates`).
 */

const BASE = "https://api.telegram.org";
/** Звичайний виклик — секунди; довше — мережа лягла. */
const CALL_MS = 20_000;

export type TelegramChat = { id: number; type: string; title?: string; first_name?: string; last_name?: string; username?: string };

export type TelegramMessage = { message_id: number; chat: TelegramChat; text?: string };

export type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: { id: string; data?: string; message?: TelegramMessage };
};

export type InlineButton = { text: string; callback_data: string };

/** Як показати повідомлення: кнопки під ним і чи тягнути прев'ю посилання. */
export type MessageOptions = {
  buttons?: InlineButton[];
  /** `null` — без прев'ю; рядок — прев'ю саме цієї адреси; не вказано — як вирішить Telegram. */
  preview?: string | null;
};

/** Відмова Telegram — з кодом і, коли просить почекати, скільки секунд. */
export class TelegramError extends Error {
  constructor(
    message: string,
    readonly code: number,
    readonly retryAfter: number | null = null,
  ) {
    super(message);
  }
}

@Injectable()
export class TelegramApi {
  getMe(token: string): Promise<{ id: number; username: string; first_name: string }> {
    return this.call(token, "getMe");
  }

  /** Довге опитування: відповідь — щойно щось прийшло або за `timeout` секунд порожньою. */
  getUpdates(token: string, offset: number, timeout: number, signal?: AbortSignal): Promise<TelegramUpdate[]> {
    return this.call(
      token,
      "getUpdates",
      { offset, timeout, allowed_updates: ["message", "callback_query"] },
      signal ?? AbortSignal.timeout((timeout + 15) * 1000),
    );
  }

  sendMessage(token: string, chatId: number, text: string, options: MessageOptions = {}): Promise<TelegramMessage> {
    return this.call(token, "sendMessage", { chat_id: chatId, text, parse_mode: "HTML", ...TelegramApi.extras(options) });
  }

  editMessageText(
    token: string,
    chatId: number,
    messageId: number,
    text: string,
    options: MessageOptions = {},
  ): Promise<unknown> {
    return this.call(token, "editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: "HTML",
      ...TelegramApi.extras(options),
    });
  }

  answerCallbackQuery(token: string, id: string, text?: string): Promise<unknown> {
    return this.call(token, "answerCallbackQuery", { callback_query_id: id, ...(text ? { text } : {}) });
  }

  private static extras(options: MessageOptions): Record<string, unknown> {
    return {
      ...(options.buttons?.length ? { reply_markup: { inline_keyboard: [options.buttons] } } : {}),
      ...(options.preview === null
        ? { link_preview_options: { is_disabled: true } }
        : options.preview
          ? { link_preview_options: { url: options.preview, prefer_small_media: true } }
          : {}),
    };
  }

  private async call<T>(token: string, method: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${BASE}/bot${token}/${method}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body ?? {}),
        signal: signal ?? AbortSignal.timeout(CALL_MS),
      });
    } catch (error) {
      throw new TelegramError(`Telegram недоступний: ${error instanceof Error ? error.message : String(error)}`, 0);
    }
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      result?: T;
      description?: string;
      error_code?: number;
      parameters?: { retry_after?: number };
    } | null;
    if (!data?.ok) {
      throw new TelegramError(
        data?.description ?? `Telegram відповів ${res.status}`,
        data?.error_code ?? res.status,
        data?.parameters?.retry_after ?? null,
      );
    }
    return data.result as T;
  }
}
