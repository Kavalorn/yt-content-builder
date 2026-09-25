import type { ProviderId } from "@ycb/contracts";

/** `rejected` — провайдер сказав «ні». Це не те саме, що «не вдалося спитати». */
export type KeyCheck = { ok: boolean; note: string; rejected?: boolean };

export abstract class ProviderKeyVerifier {
  abstract readonly provider: ProviderId;
  abstract verify(key: string): Promise<KeyCheck>;
}

export const PROVIDER_KEY_VERIFIERS = Symbol("PROVIDER_KEY_VERIFIERS");
