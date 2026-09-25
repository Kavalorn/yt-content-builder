/** Перемикачі контексту, що залежать від середовища запуску. */
export abstract class AssistantOptions {
  /** Живі каталоги (Claude Code, OpenRouter) — вимкнені в тестах, щоб результат не залежав від машини. */
  abstract readonly liveCatalog: boolean;
  abstract readonly backgroundWorkers: boolean;
}
