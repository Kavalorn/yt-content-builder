import type { EngineId } from "../domain/ports/model-engine.port";

/**
 * Якими словами говорити з моделлю про інструменти.
 *
 * Промпти конвеєра писались під Claude Code й називають інструменти його
 * іменами: «edit files with the Write and Edit tools», «read every source with
 * WebFetch». Під pi ті самі речі звуться інакше — `write`, `edit`, `WebFetch` у
 * нас свій, — а головне, там немає звички Claude Code самому підкладати
 * `CLAUDE.md` у контекст перед першим ходом.
 *
 * Тому промпт отримує діалект, а не підганяється під один рушій. Це дешевше за
 * дві копії кожного промпта й чесніше за мовчазну надію, що чужа модель
 * здогадається.
 *
 * Конституції репозиторію тут немає навмисно: під обома рушіями вона вже в
 * контексті до першого ходу — Claude Code читає її як пам'ять проєкту, а під pi
 * її підкладає виклик. Різниці, про яку треба говорити промпту, не лишилось.
 */

export type Dialect = {
  read: string;
  write: string;
  edit: string;
  bash: string;
  web: string;
};

export const CLAUDE_DIALECT: Dialect = {
  read: "Read",
  write: "Write",
  edit: "Edit",
  bash: "Bash",
  web: "WebFetch",
};

export const PI_DIALECT: Dialect = {
  read: "read",
  write: "write",
  edit: "edit",
  bash: "bash",
  web: "WebFetch",
};

export const dialectOf = (engine: EngineId): Dialect =>
  engine === "cli" ? CLAUDE_DIALECT : PI_DIALECT;
