import type { EngineId } from "./model-engine";

/**
 * Імена інструментів у промпті. Промпти писались під Claude Code, а під pi
 * ті самі інструменти звуться інакше.
 */
export class Dialect {
  static readonly CLAUDE_CODE = new Dialect("Read", "Write", "Edit", "Bash", "WebFetch");
  static readonly PI = new Dialect("read", "write", "edit", "bash", "WebFetch");

  private constructor(
    readonly read: string,
    readonly write: string,
    readonly edit: string,
    readonly bash: string,
    readonly web: string,
  ) {}

  static of(engine: EngineId): Dialect {
    return engine === "cli" ? Dialect.CLAUDE_CODE : Dialect.PI;
  }
}
