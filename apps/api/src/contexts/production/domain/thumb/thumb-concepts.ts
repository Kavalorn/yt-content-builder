export type ThumbComposition = { top: string; bottom: string; prompt: string };

export type ThumbVerdict = {
  /** Індекс придатного кадру в пачці; `null` — жоден не годиться. */
  pick: number | null;
  reason: string;
  /** Виправлений промпт, якщо винен саме він. */
  promptFix: string | null;
};

type LooseConcept = { top?: unknown; bottom?: unknown; prompt?: unknown };

/** Відповіді моделі про мініатюру — вхід, який не контролюєш. */
export class ThumbConcepts {
  /**
   * `{"top","bottom","prompt"}` — один концепт, `{"concepts":[...]}` — кілька
   * для A/B-тесту. Менший набір — не помилка; концепт без промпта випадає.
   */
  static parse(text: string): ThumbComposition[] {
    const parsed = ThumbConcepts.firstObject<LooseConcept & { concepts?: unknown }>(text);
    if (!parsed) return [];
    const raw: LooseConcept[] = Array.isArray(parsed.concepts)
      ? parsed.concepts.filter((c): c is LooseConcept => Boolean(c) && typeof c === "object")
      : [parsed];
    const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    return raw.flatMap((c) => {
      const prompt = str(c.prompt);
      return prompt ? [{ top: str(c.top), bottom: str(c.bottom), prompt }] : [];
    });
  }

  /** Відповідь звужена до індексу: «оціни якість» дала б абзац, з якого однаково діставати одне число. */
  static verdict(text: string, files: number): ThumbVerdict {
    const parsed = ThumbConcepts.firstObject<Partial<ThumbVerdict>>(text);
    const pick = typeof parsed?.pick === "number" && parsed.pick >= 0 && parsed.pick < files ? parsed.pick : null;
    return {
      pick,
      reason: (parsed?.reason ?? "").trim() || "без пояснення",
      promptFix: (parsed?.promptFix ?? null) || null,
    };
  }

  /** Рядки напису з промпта людини — за тим самим правилом лапок, за яким їх ставить модель. */
  static quotedLines(prompt: string): string[] {
    return [...prompt.matchAll(/"([^"]{2,60})"/g)].map((m) => m[1]!.trim()).filter((s) => /[A-Za-z]/.test(s));
  }

  /** Модель майже завжди додає щось поза JSON. */
  private static firstObject<T>(text: string): T | null {
    const match = /\{[\s\S]*\}/.exec(text);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}
