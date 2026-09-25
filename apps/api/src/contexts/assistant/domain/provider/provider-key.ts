import type { ProviderId } from "@ycb/contracts";

/** У заголовку HTTP живуть лише друковані символи ASCII. */
const HEADER_SAFE = /^[!-~]+$/;
const SHORT_KEY_CHARS = 12;

export class InvalidProviderKeyError extends Error {
  override name = "InvalidProviderKeyError";
}

/** Ключ провайдера. Назовні він іде лише маскою: початок і хвіст. */
export class ProviderKey {
  private constructor(readonly value: string) {}

  static parse(raw: string): ProviderKey {
    const value = raw.trim();
    if (!value) throw new InvalidProviderKeyError("порожній ключ");
    if (!HEADER_SAFE.test(value)) {
      throw new InvalidProviderKeyError("ключ не прийнято: у ньому є символи, яких у ключі не буває");
    }
    return new ProviderKey(value);
  }

  /** Чотирьох символів хвоста досить, щоб упізнати ключ, і замало, щоб підібрати. */
  static mask(value: string): string {
    return value.length <= SHORT_KEY_CHARS ? "•".repeat(value.length) : `${value.slice(0, 6)}…${value.slice(-4)}`;
  }

  static hint(provider: ProviderId): string {
    return `додайте ключ у налаштуваннях або в .secrets/providers.json (поле "${provider}")`;
  }
}
