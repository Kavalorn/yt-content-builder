import { randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type { TelegramState } from "@ycb/contracts";
import { TelegramSentRepository } from "../infrastructure/persistence/telegram-sent.repository";
import { TelegramSecretsStore, type TelegramSecrets } from "../infrastructure/telegram/telegram-secrets.store";
import { TelegramApi, TelegramError } from "../infrastructure/telegram/telegram.api";

/** Посилання для прив'язки живе пів години — довше воно лише ризик. */
const LINK_MS = 30 * 60_000;

/** Токен від @BotFather: `<id бота>:<секрет>`. */
const TOKEN_RE = /^\d{5,}:[A-Za-z0-9_-]{30,}$/;

export class TelegramSetupError extends Error {}

/**
 * Бот і чат: який токен, куди писати, як прив'язати.
 *
 * Прив'язка — одноразовим посиланням `t.me/<бот>?start=<код>`. Знайти бота
 * за іменем може будь-хто, і без коду першим «підписаним» став би той, хто
 * натиснув Start раніше за власника.
 */
@Injectable()
export class TelegramLinkService {
  private link: { code: string; expiresAt: number } | null = null;
  /** Остання невдача доставки — у стан, щоб її видно було в налаштуваннях. */
  private problem: string | null = null;

  constructor(
    private readonly secrets: TelegramSecretsStore,
    private readonly api: TelegramApi,
    private readonly sent: TelegramSentRepository,
  ) {}

  current(): TelegramSecrets | null {
    return this.secrets.read();
  }

  state(now = Date.now()): TelegramState {
    const secrets = this.secrets.read();
    const link = this.link && this.link.expiresAt > now && secrets && !secrets.chat ? this.link : null;
    return {
      bot: secrets ? { username: secrets.bot.username, name: secrets.bot.name } : null,
      chat: secrets?.chat ? { title: secrets.chat.title, linkedAt: secrets.chat.linkedAt } : null,
      link: link && secrets ? { url: `https://t.me/${secrets.bot.username}?start=${link.code}`, expiresAt: link.expiresAt } : null,
      problem: secrets ? this.problem : null,
      sent: this.sent.stats(),
    };
  }

  /** Токен перевіряється в Telegram до запису: хибний не лягає. Інший бот — чат прив'язується заново. */
  async setToken(raw: unknown): Promise<TelegramState> {
    const token = typeof raw === "string" ? raw.trim() : "";
    if (!TOKEN_RE.test(token)) throw new TelegramSetupError("це не схоже на токен від @BotFather — він виглядає як 123456789:AA…");
    let me: { id: number; username: string; first_name: string };
    try {
      me = await this.api.getMe(token);
    } catch (error) {
      throw new TelegramSetupError(
        error instanceof TelegramError && error.code === 401 ? "Telegram не знає такого токена" : String((error as Error).message),
      );
    }
    const before = this.secrets.read();
    this.secrets.write({
      token,
      bot: { id: me.id, username: me.username, name: me.first_name },
      chat: before?.bot.id === me.id ? before.chat : null,
    });
    this.link = null;
    this.problem = null;
    return this.state();
  }

  removeToken(): TelegramState {
    this.secrets.remove();
    this.link = null;
    this.problem = null;
    return this.state();
  }

  /** Нове посилання для прив'язки; попереднє перестає діяти. */
  startLink(now = Date.now()): TelegramState {
    if (!this.secrets.read()) throw new TelegramSetupError("спершу збережіть токен бота");
    this.link = { code: randomBytes(9).toString("base64url"), expiresAt: now + LINK_MS };
    return this.state(now);
  }

  /** Код із `/start` — чинний і саме цей. Підходить один раз. */
  claim(code: string, chat: { id: number; title: string }, now = Date.now()): boolean {
    const secrets = this.secrets.read();
    if (!secrets || !this.link || this.link.expiresAt <= now || code !== this.link.code) return false;
    this.secrets.write({ ...secrets, chat: { id: chat.id, title: chat.title, linkedAt: now } });
    this.link = null;
    this.problem = null;
    return true;
  }

  unlink(): TelegramState {
    const secrets = this.secrets.read();
    if (secrets) this.secrets.write({ ...secrets, chat: null });
    this.problem = null;
    return this.state();
  }

  report(problem: string | null): void {
    this.problem = problem;
  }

  async test(): Promise<void> {
    const secrets = this.secrets.read();
    if (!secrets?.chat) throw new TelegramSetupError("чат ще не прив'язано");
    await this.api.sendMessage(secrets.token, secrets.chat.id, "Перевірка зв'язку ✓", { preview: null });
  }
}
