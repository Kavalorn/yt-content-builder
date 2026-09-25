/** Пункт меню моделей з відповіді Claude Code на рукостискання `initialize`. */
export type CliModel = {
  /** Що передається в `--model`: псевдонім (`opus`) або повний id. */
  value: string;
  /** У що псевдонім розгортається зараз: `claude-opus-5`. */
  resolvedModel?: string;
  displayName?: string;
  description?: string;
  supportsEffort?: boolean;
  supportedEffortLevels?: string[];
  disabled?: boolean;
};

export type CliModels = {
  models: CliModel[];
  /** Вийшли, але цьому CLI недоступні: «Update to 2.1.280+ to use Opus 5.5». */
  unavailable: CliModel[];
  /** Тариф акаунта словами CLI: «Claude Pro». */
  plan: string | null;
};

export type BinaryStamp = { file: string; size: number; mtimeMs: number };
