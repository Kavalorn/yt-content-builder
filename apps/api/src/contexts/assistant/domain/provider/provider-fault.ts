/** Машинне поле OpenRouter і його ж давня фраза словами — тримаємо обидві. */
const SHARED_POOL = /upstream_provider_shared_pool|temporarily rate-?limited upstream/i;
const TEXT_MAX_CHARS = 200;

type Metadata = { provider_name?: unknown; raw?: unknown };

/**
 * Що саме сказав провайдер, коли відмовив.
 *
 * Розрізняти треба одне: відмовила наша квота чи спільний безкоштовний пул
 * постачальника. Свою квоту перечікують, відступаючи; зайнятий пул — навпаки,
 * частими спробами впіймати вікно.
 */
export class ProviderFault {
  private constructor(
    readonly text: string,
    readonly sharedPool: boolean,
  ) {}

  static isSharedPool(raw: string): boolean {
    return SHARED_POOL.test(raw);
  }

  static explain(raw: string): ProviderFault {
    const meta = ProviderFault.metadataOf(raw);

    if (ProviderFault.isSharedPool(raw)) {
      const who = ProviderFault.said(meta?.provider_name);
      return new ProviderFault(
        `спільний безкоштовний пул ${who ? `у ${who}` : "постачальника"} зайнятий — це не наша квота`,
        true,
      );
    }

    const plain = ProviderFault.said(meta?.raw) ?? raw.trim();
    return new ProviderFault(plain.slice(0, TEXT_MAX_CHARS), false);
  }

  private static metadataOf(raw: string): Metadata | null {
    const from = raw.indexOf("{");
    const to = raw.lastIndexOf("}");
    if (from < 0 || to <= from) return null;
    try {
      const body = JSON.parse(raw.slice(from, to + 1)) as { metadata?: Metadata; error?: { metadata?: Metadata } };
      return body.metadata ?? body.error?.metadata ?? null;
    } catch {
      return null;
    }
  }

  private static said(value: unknown): string | null {
    return typeof value === "string" && value.trim() ? value.trim() : null;
  }
}
