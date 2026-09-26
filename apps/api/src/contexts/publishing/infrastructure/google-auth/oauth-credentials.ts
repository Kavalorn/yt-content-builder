import path from "node:path";
import { Injectable } from "@nestjs/common";
import { config, REPO_ROOT, secretsDir } from "../../../../platform/config";
import { exists, readJson } from "../../../../platform/files";
import { YouTubeError } from "../youtube/youtube.error";
import type { Credentials } from "../youtube/youtube.types";
import { OAuthClientFiles } from "./oauth-client.files";

/**
 * Облікові дані застосунку: спільного клієнта (змінні оточення перекривають
 * файл із консолі) або власного проєкту каналу. `config.json` лежить у git,
 * тож секретів у ньому немає.
 */
@Injectable()
export class OAuthCredentials {
  constructor(private readonly clients: OAuthClientFiles) {}

  /** Має збігатись із записаним у консолі Google. */
  redirectUri(): string {
    return config.youtube?.redirectUri || `http://localhost:${config.port}/api/youtube/callback`;
  }

  /**
   * `.secrets/…` — це тека секретів, а її тести переносять у тимчасову
   * (`YCB_SECRETS_DIR`): інакше тест бачив би справжній client_secret машини.
   * У роботі це той самий файл, що й від кореня репозиторію.
   */
  path(): string {
    const raw = config.youtube?.credentialsFile || ".secrets/youtube-client.json";
    if (path.isAbsolute(raw)) return raw;
    const [head, ...rest] = raw.split(/[\\/]/);
    return head === ".secrets" ? path.join(secretsDir(), ...rest) : path.join(REPO_ROOT, raw);
  }

  async shared(): Promise<Credentials | null> {
    const idFromEnv = process.env.YOUTUBE_CLIENT_ID?.trim();
    const secretFromEnv = process.env.YOUTUBE_CLIENT_SECRET?.trim();
    if (idFromEnv && secretFromEnv) {
      return { clientId: idFromEnv, clientSecret: secretFromEnv, redirectUri: this.redirectUri() };
    }

    const file = this.path();
    if (!(await exists(file))) return null;
    try {
      const raw = (await readJson(file)) as Record<string, unknown>;
      const block = (raw.installed ?? raw.web ?? raw) as { client_id?: string; client_secret?: string };
      if (!block.client_id || !block.client_secret) return null;
      return { clientId: block.client_id, clientSecret: block.client_secret, redirectUri: this.redirectUri() };
    } catch {
      return null;
    }
  }

  /** Токен оновлення діє лише з клієнтом, що його видав: «якого-небудь» тут немає. */
  async of(clientId: string | null): Promise<Credentials | null> {
    return clientId ? this.clients.load(clientId, this.redirectUri()) : this.shared();
  }

  async require(clientId: string | null): Promise<Credentials> {
    const creds = await this.of(clientId);
    if (creds) return creds;
    throw new YouTubeError(
      clientId
        ? `немає файла клієнта ${clientId} — завантажте client_secret проєкту каналу ще раз`
        : `немає облікових даних застосунку: покладіть client_secret із Google Cloud у ${this.path()}`,
    );
  }
}
