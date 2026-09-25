const SEPARATOR = " · ";

/**
 * Опис пункту меню CLI нашими словами. Два шматки важать для підписки
 * найбільше: «~2× usage vs Sonnet» — як швидко модель з'їдає ліміт,
 * і «Requires usage credits» — що вона поза підпискою.
 */
export class CliModelDescription {
  private constructor(
    readonly usage: string | null,
    readonly requiresCredits: boolean,
    readonly rest: string | null,
  ) {}

  static parse(description: string | undefined): CliModelDescription {
    let usage: string | null = null;
    let credits = false;
    const rest: string[] = [];

    for (const part of CliModelDescription.parts(description)) {
      const weight = part.match(/^~?(\d+(?:\.\d+)?)×\s*usage vs (\w+)/i);
      if (weight) usage = `≈${weight[1]}× ліміту проти ${weight[2]}`;
      else if (/usage credits|extra usage/i.test(part)) credits = true;
      else if (!CliModelDescription.isTitle(part)) rest.push(part);
    }
    return new CliModelDescription(usage, credits, rest.join(SEPARATOR) || null);
  }

  /** «Opus 5» на початку опису — це назва моделі, а не опис. */
  static leadingTitle(description: string | undefined): string | null {
    const first = CliModelDescription.parts(description)[0];
    return first && CliModelDescription.isTitle(first) ? first : null;
  }

  private static parts(description: string | undefined): string[] {
    return (description ?? "")
      .split(SEPARATOR)
      .map((p) => p.trim())
      .filter(Boolean);
  }

  private static isTitle(text: string): boolean {
    return /^[A-Z][a-z]+ \d+(\.\d+)*$/.test(text);
  }
}
