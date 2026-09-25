const LABEL = "〔каже〕";
const MAX_CHARS = 700;

/**
 * Рядок журналу з того, що модель проговорює по ходу. Самих міркувань тут
 * немає: чернетка думки — не звіт про роботу.
 */
export class TalkLine {
  static from(text: string): string | null {
    const clean = text.trim();
    if (!clean) return null;
    return `${LABEL} ${clean.length > MAX_CHARS ? `${clean.slice(0, MAX_CHARS)}…` : clean}`;
  }
}
