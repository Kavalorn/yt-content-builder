import type { ProviderId } from "@ycb/contracts";

/** Ключі чужих провайдерів. Саме значення потрібне лише викликові до провайдера. */
export abstract class ProviderKeyStore {
  abstract get(provider: ProviderId): string | null;
  abstract isFromEnvironment(provider: ProviderId): boolean;
  abstract save(provider: ProviderId, key: string): void;
  abstract remove(provider: ProviderId): void;
}
