/** Машинне поле OpenRouter і його ж давня фраза словами — тримаємо обидві. */
const SHARED_POOL = /upstream_provider_shared_pool|temporarily rate-?limited upstream/i;
const TEXT_MAX_CHARS = 200;

/** «try again in 6s», «try again in 1m26.4s», «retry after 450ms», «retry in 30 seconds». */
const UNIT = String.raw`(?:ms|milliseconds?|seconds?|secs?|minutes?|mins?|hours?|h|m|s)`;
const WAIT_HINT = new RegExp(String.raw`(?:try again|retry)\s+(?:in|after)\s+((?:\d+(?:\.\d+)?\s*${UNIT}\s*)+)`, "i");
const WAIT_PART = new RegExp(String.raw`(\d+(?:\.\d+)?)\s*(${UNIT})`, "gi");

const unitMs = (unit: string): number => {
  const u = unit.toLowerCase();
  if (u === "ms" || u.startsWith("milli")) return 1;
  if (u.startsWith("h")) return 3_600_000;
  if (u.startsWith("m")) return 60_000;
  return 1000;
};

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

  /**
   * Скільки, за словами самого провайдера, чекати до наступної спроби.
   *
   * Groq на ліміті токенів за хвилину називає паузу з точністю до мілісекунд —
   * це надійніше за будь-яке наше подвоєння. `null` — провайдер не сказав.
   */
  static waitHint(raw: string): number | null {
    const hint = WAIT_HINT.exec(raw);
    if (!hint) return null;
    let ms = 0;
    for (const [, amount, unit] of hint[1]!.matchAll(WAIT_PART)) ms += Number(amount) * unitMs(unit!);
    return ms > 0 ? Math.ceil(ms) : null;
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
