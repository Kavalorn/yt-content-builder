import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { secretsDir } from "../../../../platform/config";
import type { Credentials } from "../youtube/youtube.types";

export type ParsedClient = { clientId: string; clientSecret: string; redirectUris: string[] };

/**
 * Власні OAuth-клієнти каналів — по одному на проєкт Google Cloud: квота
 * належить проєкту, і свій проєкт дає каналу свої шість вивантажень на добу.
 * Файли — як їх віддає консоль, поза git; назовні йде лише id клієнта.
 */
@Injectable()
export class OAuthClientFiles {
  /** `123456789012-abc….apps.googleusercontent.com` — номер проєкту на початку. */
  static projectOf(clientId: string): string {
    return /^(\d{4,})-/.exec(clientId)?.[1] ?? clientId;
  }

  /** `null` — спільний проєкт із конфігу. */
  static projectOfClient(clientId: string | null): string | null {
    return clientId ? OAuthClientFiles.projectOf(clientId) : null;
  }

  /** І файл цілком (`{"web": {...}}`), і голий блок. */
  static parse(raw: unknown): ParsedClient | null {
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

  /** Той самий id перезаписується: консоль могла видати новий секрет. */
  save(parsed: ParsedClient): void {
    mkdirSync(this.dir(), { recursive: true });
    const body = {
      web: { client_id: parsed.clientId, client_secret: parsed.clientSecret, redirect_uris: parsed.redirectUris },
    };
    writeFileSync(this.fileOf(parsed.clientId), JSON.stringify(body, null, 2));
  }

  /** `null` — файла немає або він зіпсований. */
  load(clientId: string, redirectUri: string): Credentials | null {
    try {
      const parsed = OAuthClientFiles.parse(JSON.parse(readFileSync(this.fileOf(clientId), "utf8")));
      if (!parsed || parsed.clientId !== clientId) return null;
      return { clientId: parsed.clientId, clientSecret: parsed.clientSecret, redirectUri };
    } catch {
      return null;
    }
  }

  /** Лише id, без секретів. */
  list(): string[] {
    try {
      return readdirSync(this.dir())
        .filter((name) => name.endsWith(".json"))
        .map((name) => this.clientIdIn(path.join(this.dir(), name)))
        .filter((id): id is string => id !== null);
    } catch {
      return [];
    }
  }

  private clientIdIn(file: string): string | null {
    try {
      return OAuthClientFiles.parse(JSON.parse(readFileSync(file, "utf8")))?.clientId ?? null;
    } catch {
      return null;
    }
  }

  private dir(): string {
    return path.join(secretsDir(), "youtube-clients");
  }

  private fileOf(clientId: string): string {
    return path.join(this.dir(), `${clientId.replace(/[^\w.-]/g, "_")}.json`);
  }
}
