import { Injectable } from "@nestjs/common";
import type { ProviderId } from "@ycb/contracts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { secretsDir } from "../../../../platform/config";
import type { ProviderKeyStore } from "../../domain/ports/provider-key-store.port";

const ENVIRONMENT_VARIABLES: Record<ProviderId, string | null> = {
  anthropic: null,
  openrouter: "OPENROUTER_API_KEY",
  groq: "GROQ_API_KEY",
};

/**
 * Ключі в `.secrets/providers.json` (не в git) або в змінних середовища.
 * Файл перечитується на кожен запит: ключ, дописаний у роботі, діє без перезапуску.
 */
@Injectable()
export class FileProviderKeyStore implements ProviderKeyStore {
  /** Claude ходить по підписці через власний CLI — ключа в нього немає й не буде. */
  get(provider: ProviderId): string | null {
    if (provider === "anthropic") return null;
    return this.fromEnvironment(provider) || this.readAll()[provider] || null;
  }

  isFromEnvironment(provider: ProviderId): boolean {
    return Boolean(this.fromEnvironment(provider));
  }

  save(provider: ProviderId, key: string): void {
    this.writeAll({ ...this.readAll(), [provider]: key.trim() });
  }

  remove(provider: ProviderId): void {
    const { [provider]: _removed, ...rest } = this.readAll();
    this.writeAll(rest);
  }

  private fromEnvironment(provider: ProviderId): string {
    const variable = ENVIRONMENT_VARIABLES[provider];
    return (variable && process.env[variable]?.trim()) || "";
  }

  private readAll(): Record<string, string> {
    try {
      const raw = JSON.parse(readFileSync(this.file(), "utf8")) as Record<string, unknown>;
      return Object.fromEntries(
        Object.entries(raw)
          .filter((entry): entry is [string, string] => typeof entry[1] === "string" && !!entry[1].trim())
          .map(([key, value]) => [key, value.trim()]),
      );
    } catch {
      return {};
    }
  }

  private writeAll(keys: Record<string, string>): void {
    mkdirSync(secretsDir(), { recursive: true });
    writeFileSync(this.file(), `${JSON.stringify(keys, null, 2)}\n`, "utf8");
  }

  private file(): string {
    return path.join(secretsDir(), "providers.json");
  }
}
