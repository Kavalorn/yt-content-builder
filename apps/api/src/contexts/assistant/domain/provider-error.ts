/**
 * Що саме сказав провайдер, коли відмовив.
 *
 * Відмова приїжджає одним рядком, у якому змішані код, слова шлюзу й метадані
 * постачальника: `429: {"message":"Provider returned error","metadata":{…}}`.
 * Обрізати його по двохстах символах — рівно те, що робив журнал, — означає
 * показати людині початок JSON і викинути єдине речення, яке пояснює причину.
 *
 * Розрізняти тут треба одне: відмовила наша квота чи спільний котел. У
 * безкоштовних моделей OpenRouter один постачальник роздає модель усім охочим
 * разом, і його «зайнято» не має до нас жодного стосунку — наш добовий ліміт
 * при цьому цілий і навіть не меншає, бо відбиті запити в нього не рахуються.
 * Це різні події, і поводитись із ними треба по-різному: свою квоту перечікують
 * відступаючи, чужий котел — навпаки, частими спробами впіймати вікно.
 */

export type ProviderFault = {
  /** Пояснення людською мовою — те, що піде в журнал кроку. */
  text: string;
  /** Зайнятий спільний котел, а не наша квота. */
  sharedPool: boolean;
};

/**
 * Прикмети спільного котла.
 *
 * Перша — машинне поле OpenRouter, друга — його ж фраза словами. Тримаємо
 * обидві: поле з'явилось недавно, а фраза стара, і покладатись на одну з них
 * означало б проґавити відмову там, де другої не буде.
 */
const SHARED_POOL = /upstream_provider_shared_pool|temporarily rate-?limited upstream/i;

export const isSharedPool = (raw: string): boolean => SHARED_POOL.test(raw);

type Meta = { provider_name?: unknown; raw?: unknown };

/** Метадані постачальника з рядка, у якому десь усередині є JSON. */
function metaOf(raw: string): Meta | null {
  const from = raw.indexOf("{");
  const to = raw.lastIndexOf("}");
  if (from < 0 || to <= from) return null;
  try {
    const body = JSON.parse(raw.slice(from, to + 1)) as {
      metadata?: Meta;
      error?: { metadata?: Meta };
    };
    return body.metadata ?? body.error?.metadata ?? null;
  } catch {
    // Не кожна відмова — JSON. Тоді просто немає метаданих, і це не помилка.
    return null;
  }
}

const said = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const LIMIT = 200;

/** Коротко й по суті: що сталося в провайдера. */
export function explainProviderError(raw: string): ProviderFault {
  const meta = metaOf(raw);

  if (isSharedPool(raw)) {
    const who = said(meta?.provider_name);
    return {
      sharedPool: true,
      text: `спільний безкоштовний пул ${who ? `у ${who}` : "постачальника"} зайнятий — це не наша квота`,
    };
  }

  // Поза котлом найзмістовніше — речення постачальника; шлюз переказує його
  // гірше, ніж він сам.
  const plain = said(meta?.raw) ?? raw.trim();
  return { sharedPool: false, text: plain.slice(0, LIMIT) };
}
