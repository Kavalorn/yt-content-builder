import { Inject, Injectable } from "@nestjs/common";
import type { ProviderId } from "@ycb/contracts";
import { ProviderKeyStore } from "../../domain/ports/provider-key-store.port";
import {
  PROVIDER_KEY_VERIFIERS,
  type KeyCheck,
  type ProviderKeyVerifier,
} from "../../domain/ports/provider-key-verifier.port";
import { InvalidProviderKeyError, ProviderKey } from "../../domain/provider/provider-key";

export type SaveResult = { saved: boolean; note: string };

/**
 * Ключ перевіряється в самого провайдера перед записом: ключ із зайвим
 * пробілом інакше виявився б непрацездатним аж на кроці сцен.
 */
@Injectable()
export class ProviderKeysService {
  constructor(
    private readonly store: ProviderKeyStore,
    @Inject(PROVIDER_KEY_VERIFIERS) private readonly verifiers: ProviderKeyVerifier[],
  ) {}

  /** Мережа могла й не відповісти — це не «поганий ключ». */
  async check(provider: ProviderId, key: string): Promise<KeyCheck> {
    const verifier = this.verifiers.find((v) => v.provider === provider);
    if (!verifier) return { ok: false, note: "Claude працює по підписці, без ключа" };
    try {
      return await verifier.verify(key);
    } catch (error) {
      return { ok: false, note: `не вдалося перевірити: ${error instanceof Error ? error.message : String(error)}` };
    }
  }

  /** Відмову провайдера поважаємо; мовчання мережі — ні: ключ зберігаємо й кажемо про це. */
  async save(provider: ProviderId, raw: string): Promise<SaveResult> {
    let key: ProviderKey;
    try {
      key = ProviderKey.parse(raw);
    } catch (error) {
      if (error instanceof InvalidProviderKeyError) return { saved: false, note: error.message };
      throw error;
    }

    const check = await this.check(provider, key.value);
    if (check.rejected) return { saved: false, note: check.note };

    this.store.save(provider, key.value);
    return { saved: true, note: check.ok ? check.note : `збережено, але ${check.note}` };
  }

  remove(provider: ProviderId): void {
    this.store.remove(provider);
  }
}
