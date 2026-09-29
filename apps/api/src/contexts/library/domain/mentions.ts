/** Що шукати: ключ (файл) і назви, за якими його впізнають. */
export type Mentionable = { key: string; aliases: string[] };

/** Скільки слів тексту може скластись в одну назву: «G P T», «Open A I». */
const WINDOW = 8;
/** Коротші назви збігаються з чим завгодно. */
const MIN_KEY = 2;
/** Множину («GPTs») пізнаємо лише в назв, довших за це: інакше «as» стане «a». */
const PLURAL_MIN = 3;

const TOKEN = /\p{L}+|\p{N}+/gu;
const UPPER = /^\p{Lu}/u;

/** Власник ключа: файл і чи назва в нього з великої літери. */
type Owner = { key: string; capital: boolean };

/**
 * Пошук згадок назв у тексті — без моделі, звичайним збігом.
 *
 * Порівнюються слова, а не рядки: і текст, і назва ріжуться на літери й цифри
 * окремо («Qwen3.5» → qwen 3 5), а назва склеюється в один ключ. Тоді збіг —
 * це кілька сусідніх слів тексту, що склеюються в той самий ключ. Так
 * «OpenAI», «Open AI» й озвучкове «Open A I» — одне й те саме, «GPT-5» і
 * «G P T» містять GPT, а «metadata» не містить «Meta».
 *
 * Регістр рахується лише в першої літери, лише тоді, коли назву так і
 * записано, і лише коли збіг — одне слово: «React» з великої не ловить «react
 * to», «Rust» — «rust». Назва з малої («vllm», ім'я файлу) ловить будь-яку, а
 * збіг із кількох слів — теж будь-який: озвучка пише «chat g p t» малими, а
 * випадково склеїтись у «chatgpt» кілька слів не можуть.
 */
export class MentionIndex {
  private readonly byKey = new Map<string, Owner[]>();

  constructor(items: readonly Mentionable[]) {
    for (const item of items) {
      for (const alias of item.aliases) {
        const key = MentionIndex.key(alias);
        if (key.length < MIN_KEY) continue;
        const capital = UPPER.test(alias.trim());
        const owners = this.byKey.get(key) ?? [];
        const known = owners.find((o) => o.key === item.key);
        // Та сама назва з малої — ширша: вона й лишається.
        if (known) known.capital &&= capital;
        else owners.push({ key: item.key, capital });
        this.byKey.set(key, owners);
      }
    }
  }

  get empty(): boolean {
    return this.byKey.size === 0;
  }

  static key(alias: string): string {
    return (alias.toLowerCase().match(TOKEN) ?? []).join("");
  }

  /**
   * Ключ → скільки разів згадано. Жадібно: з кожного місця береться найдовший
   * збіг, і слова, які він зайняв, далі не рахуються — «Chat GPT» у файлу з
   * назвами «ChatGPT» і «GPT» — одна згадка, а не дві.
   */
  count(text: string): Map<string, number> {
    const out = new Map<string, number>();
    if (this.empty) return out;
    const raw = text.match(TOKEN) ?? [];
    const tokens = raw.map((t) => t.toLowerCase());

    for (let i = 0; i < tokens.length; ) {
      const upper = UPPER.test(raw[i]!);
      let joined = "";
      let best: { end: number; owners: string[] } | null = null;
      for (let j = i; j < Math.min(tokens.length, i + WINDOW); j++) {
        joined += tokens[j];
        const owners = this.lookup(joined).filter((o) => upper || j > i || !o.capital);
        if (owners.length) best = { end: j, owners: owners.map((o) => o.key) };
      }
      if (!best) {
        i++;
        continue;
      }
      for (const owner of best.owners) out.set(owner, (out.get(owner) ?? 0) + 1);
      i = best.end + 1;
    }
    return out;
  }

  private lookup(joined: string): Owner[] {
    const exact = this.byKey.get(joined);
    if (exact) return exact;
    if (joined.length > PLURAL_MIN && joined.endsWith("s")) return this.byKey.get(joined.slice(0, -1)) ?? [];
    return [];
  }
}
