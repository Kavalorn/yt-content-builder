export type ThumbVerdict = {
  /** Індекс придатного кадру в пачці; `null` — жоден не годиться. */
  pick: number | null;
  reason: string;
};

/** Відповіді моделі про мініатюру — вхід, який не контролюєш. */
export class ThumbConcepts {
  /** Відповідь звужена до індексу: «оціни якість» дала б абзац, з якого однаково діставати одне число. */
  static verdict(text: string, files: number): ThumbVerdict {
    const parsed = ThumbConcepts.firstObject<Partial<ThumbVerdict>>(text);
    const pick = typeof parsed?.pick === "number" && parsed.pick >= 0 && parsed.pick < files ? parsed.pick : null;
    return { pick, reason: (parsed?.reason ?? "").trim() || "без пояснення" };
  }

  /** Рядки напису з промпта шаблону — те, що в ньому взято в лапки. */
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
