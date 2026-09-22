import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ProviderId } from "@ycb/contracts";
import { REPO_ROOT } from "../../../../platform/config";

/**
 * Ключі чужих провайдерів.
 *
 * Лежать у `.secrets/providers.json` — поруч із client_secret Google і в тій
 * самій теці, якої немає в git. Перечитуються на кожен запит навмисно: файл
 * крихітний, а натомість ключ, дописаний у роботі, починає діяти одразу, без
 * перезапуску сервера.
 *
 * Назовні з цього модуля йде або відповідь «є / немає», або маска. Саме
 * значення потрібне рівно одному викликові — тому, що йде до провайдера, — і
 * нікуди більше не потрапляє: ні в HTTP, ні в журнал, ні в помилку.
 */

/** Тека секретів: у тестах підмінюється, щоб не чіпати робочі ключі. */
const secretsDir = (): string => process.env.YCB_SECRETS_DIR ?? path.join(REPO_ROOT, ".secrets");

const file = (): string => path.join(secretsDir(), "providers.json");

const ENV: Record<ProviderId, string | null> = {
  anthropic: null,
  openrouter: "OPENROUTER_API_KEY",
  groq: "GROQ_API_KEY",
};

function readAll(): Record<string, string> {
  try {
    const raw = JSON.parse(readFileSync(file(), "utf8")) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (typeof value === "string" && value.trim()) out[key] = value.trim();
    }
    return out;
  } catch {
    // Файлу може не бути зовсім — це нормальний стан, а не помилка.
    return {};
  }
}

/**
 * Ключ провайдера або `null`.
 *
 * Claude не має ключа й мати не повинен: він ходить по підписці через власний
 * CLI, і саме тому для нього тут завжди `null`.
 */
export function apiKey(provider: ProviderId): string | null {
  if (provider === "anthropic") return null;
  const env = ENV[provider];
  const fromEnv = env ? process.env[env]?.trim() : "";
  return fromEnv || readAll()[provider] || null;
}

export const hasKey = (provider: ProviderId): boolean =>
  provider === "anthropic" || apiKey(provider) !== null;

/** Звідки саме взявся ключ — файл правиться з панелі, змінна ні. */
export const fromEnv = (provider: ProviderId): boolean => {
  const env = ENV[provider];
  return Boolean(env && process.env[env]?.trim());
};

/**
 * Ключ, придатний до показу: початок і хвіст.
 *
 * Хвіст лишається навмисно — за ним видно, той самий це ключ чи вже інший.
 * Чотирьох символів для впізнавання досить, а для підбору — ні.
 */
export const maskKey = (key: string): string =>
  key.length <= 12 ? "•".repeat(key.length) : `${key.slice(0, 6)}…${key.slice(-4)}`;

export const maskedKey = (provider: ProviderId): string | null => {
  const key = apiKey(provider);
  return key ? maskKey(key) : null;
};

/** Записати ключ. Сусідні провайдери у файлі лишаються як були. */
export function saveKey(provider: ProviderId, key: string): void {
  const all = readAll();
  all[provider] = key.trim();
  mkdirSync(secretsDir(), { recursive: true });
  writeFileSync(file(), `${JSON.stringify(all, null, 2)}\n`, "utf8");
}

/** Прибрати ключ. Порожній файл лишається на місці — так видно, що він наш. */
export function dropKey(provider: ProviderId): void {
  const all = readAll();
  delete all[provider];
  mkdirSync(secretsDir(), { recursive: true });
  writeFileSync(file(), `${JSON.stringify(all, null, 2)}\n`, "utf8");
}

/** Де шукати ключ — щоб повідомлення про брак казало, куди його класти. */
export const keyHint = (provider: ProviderId): string =>
  `додайте ключ у налаштуваннях або в .secrets/providers.json (поле "${provider}")`;
