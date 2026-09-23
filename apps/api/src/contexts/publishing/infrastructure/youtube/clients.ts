import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { secretsDir } from "../../../../platform/config";
import type { Credentials } from "./youtube-api";

/**
 * Власні OAuth-клієнти каналів — по одному на проєкт Google Cloud.
 *
 * Навіщо каналу свій проєкт: квота YouTube належить проєкту, а не каналу.
 * Канали одного проєкту ділять ті самі десять тисяч одиниць на добу, тобто
 * шість вивантажень на всіх. Свій проєкт — свої шість.
 *
 * Лежать файлами в `.secrets/youtube-clients/`, поруч зі спільним
 * client_secret і так само поза git. Формат — рівно той, що віддає консоль
 * Google, з обгорткою `web` або `installed`: переписувати руками нічого не
 * треба. Назовні йде тільки id клієнта — він не секрет, його видно в адресі
 * згоди; сам секрет потрібен лише запиту до Google і нікуди більше не
 * потрапляє.
 */

const dir = (): string => path.join(secretsDir(), "youtube-clients");

/** Ім'я файла з id клієнта: у ньому крапки й дефіси, але не шляхи. */
const fileOf = (clientId: string): string =>
  path.join(dir(), `${clientId.replace(/[^\w.-]/g, "_")}.json`);

/**
 * Номер проєкту Google Cloud — з ним починається id клієнта.
 *
 * `123456789012-abc….apps.googleusercontent.com`: перша частина — номер
 * проєкту, і саме за ним рахується квота. Два клієнти одного проєкту дадуть
 * той самий номер — і ділитимуть квоту, як і в Google.
 */
export function projectOf(clientId: string): string {
  const head = /^(\d{4,})-/.exec(clientId)?.[1];
  return head ?? clientId;
}

type Parsed = { clientId: string; clientSecret: string; redirectUris: string[] };

/**
 * Розібрати файл із консолі.
 *
 * Приймається і файл цілком (`{"web": {...}}`), і голий блок — людина могла
 * скопіювати будь-який із них.
 */
export function parseClient(raw: unknown): Parsed | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const block = (record.web ?? record.installed ?? record) as {
    client_id?: unknown;
    client_secret?: unknown;
    redirect_uris?: unknown;
  };
  if (typeof block.client_id !== "string" || typeof block.client_secret !== "string") return null;
  const clientId = block.client_id.trim();
  const clientSecret = block.client_secret.trim();
  if (!clientId || !clientSecret) return null;
  return {
    clientId,
    clientSecret,
    redirectUris: Array.isArray(block.redirect_uris)
      ? block.redirect_uris.filter((u): u is string => typeof u === "string")
      : [],
  };
}

/** Записати клієнт. Той самий id перезаписується: консоль могла видати новий секрет. */
export function saveClient(parsed: Parsed): void {
  mkdirSync(dir(), { recursive: true });
  const body = {
    web: {
      client_id: parsed.clientId,
      client_secret: parsed.clientSecret,
      redirect_uris: parsed.redirectUris,
    },
  };
  writeFileSync(fileOf(parsed.clientId), JSON.stringify(body, null, 2));
}

/** Облікові дані власного клієнта. `null` — файла немає або він зіпсований. */
export function loadClient(clientId: string, redirectUri: string): Credentials | null {
  try {
    const parsed = parseClient(JSON.parse(readFileSync(fileOf(clientId), "utf8")));
    if (!parsed || parsed.clientId !== clientId) return null;
    return { clientId: parsed.clientId, clientSecret: parsed.clientSecret, redirectUri };
  } catch {
    return null;
  }
}

/** Які власні клієнти записані — лише id, без секретів. */
export function listClients(): string[] {
  try {
    return readdirSync(dir())
      .filter((name) => name.endsWith(".json"))
      .map((name) => {
        try {
          return parseClient(JSON.parse(readFileSync(path.join(dir(), name), "utf8")))?.clientId ?? null;
        } catch {
          return null;
        }
      })
      .filter((id): id is string => id !== null);
  } catch {
    return [];
  }
}
