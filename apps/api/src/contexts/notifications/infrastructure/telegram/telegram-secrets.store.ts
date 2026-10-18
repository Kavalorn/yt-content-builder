import { Injectable } from "@nestjs/common";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { secretsDir } from "../../../../platform/config";

/** Що лежить у `.secrets/telegram.json`: токен бота, хто він і куди писати. */
export type TelegramSecrets = {
  token: string;
  bot: { id: number; username: string; name: string };
  /** Чат, прив'язаний посиланням із налаштувань. `linkedAt` — звідки рахується «нове». */
  chat: { id: number; title: string; linkedAt: number } | null;
};

/**
 * Токен бота — поза git, поруч із ключами провайдерів. Файл перечитується на
 * кожен запит: прибраний руками токен перестає діяти без перезапуску.
 */
@Injectable()
export class TelegramSecretsStore {
  read(): TelegramSecrets | null {
    try {
      const raw = JSON.parse(readFileSync(this.file(), "utf8")) as Partial<TelegramSecrets>;
      if (typeof raw.token !== "string" || !raw.token.trim() || !raw.bot) return null;
      return { token: raw.token.trim(), bot: raw.bot, chat: raw.chat ?? null };
    } catch {
      return null;
    }
  }

  write(secrets: TelegramSecrets): void {
    mkdirSync(secretsDir(), { recursive: true });
    writeFileSync(this.file(), `${JSON.stringify(secrets, null, 2)}\n`, "utf8");
  }

  remove(): void {
    rmSync(this.file(), { force: true });
  }

  private file(): string {
    return path.join(secretsDir(), "telegram.json");
  }
}
