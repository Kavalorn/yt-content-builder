const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Правки реєстру композицій каналу без диска. `Root.tsx` збирає всі відео
 * разом: імпорт із теки, якої вже немає, гасить усі композиції, тож знімати
 * реєстрацію треба перевірено.
 */
export class RemotionRegistry {
  /**
   * Чи реєструє `Root.tsx` композицію з цим id. Лінт цього не бачить: файл
   * відео, на який ніхто не посилається, збирається так само, — а кадр без
   * реєстрації не знайде композиції.
   */
  static registers(text: string, compositionId: string): boolean {
    const id = escapeRe(compositionId);
    // Усередині тега `<Composition … />` немає `>` до самого закриття.
    return new RegExp(`<Composition\\b[^>]*?\\bid\\s*=\\s*\\{?\\s*["'\`]${id}["'\`]`).test(text);
  }

  /**
   * `Root.tsx` без композиції — або `null`, якщо посилання на теку відео
   * лишились чи імена з її імпортів ще десь згадуються.
   */
  static stripComposition(text: string, slug: string, compositionId: string): string | null {
    const ref = new RegExp(`"\\./${escapeRe(slug)}/`);
    if (!ref.test(text)) return text;

    const imports = new RegExp(`import[^;]*?from\\s*"\\./${escapeRe(slug)}/[^"]*";\\r?\\n?`, "g");
    const orphaned = (text.match(imports) ?? []).flatMap(RemotionRegistry.bindingsOf);
    const stripped = text
      .replace(imports, "")
      // Усередині тега `<Composition … />` немає `>` до самого закриття.
      .replace(new RegExp(`[ \\t]*<Composition[^>]*?id="${escapeRe(compositionId)}"[^>]*?/>\\r?\\n?`, "g"), "");

    if (ref.test(stripped)) return null;
    for (const name of orphaned) {
      if (new RegExp(`\\b${escapeRe(name)}\\b`).test(stripped)) return null;
    }
    return stripped;
  }

  /** Розділ `### …` конституції, у якому згадано id композиції. `null` — такого немає. */
  static stripVideoSection(text: string, compositionId: string): string | null {
    const heads = [...text.matchAll(/^### .*$/gm)];
    for (let i = 0; i < heads.length; i++) {
      const start = heads[i]!.index!;
      const end = heads[i + 1]?.index ?? text.length;
      if (text.slice(start, end).includes("`" + compositionId + "`")) return text.slice(0, start) + text.slice(end);
    }
    return null;
  }

  /** `{ A as B, C }` → `B`, `C`. */
  private static bindingsOf(statement: string): string[] {
    const braces = /\{([\s\S]*?)\}/.exec(statement);
    const source = braces?.[1] ?? statement.replace(/^import\s+|\s+from[\s\S]*$/g, "");
    return source
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => /\bas\s+(\w+)$/.exec(part)?.[1] ?? part)
      .filter((name) => /^\w+$/.test(name));
  }
}
