import type { Ability, Profile } from "@ycb/contracts";
import type { ProfileKey, StepKey } from "../../../../platform/config";
import type { ToolKit, ToolOutcome } from "../../domain/engine/model-engine";

/**
 * Від чийого імені виклик. `jobId: null` — задачі немає (дошка трендів,
 * назви для нового відео): тоді виклик не лягає ні в журнал, ні в книгу витрат.
 */
export type CallContext = {
  key: StepKey;
  signal: AbortSignal;
  cost: (usd: number) => void;
  jobId: string | null;
};

export type CallOptions = {
  prompt: string;
  /** Тека каналу у відео-аппі: її `CLAUDE.md` модель читає як конституцію. Типово — тека з конфігу. */
  cwd?: string;
  profile: ProfileKey;
  needs: Ability;
  /** Типово — жодного: усе потрібне вже в промпті. */
  tools?: ToolKit;
  web?: boolean;
  /** `false` — без розширених міркувань: для коротких простих відповідей. */
  thinking?: boolean;
  addDirs?: string[];
  appendSystemPrompt?: string;
  timeoutMs?: number;
  onText?: (text: string) => void;
  onTool?: (name: string, input: unknown) => void;
  onToolResult?: (name: string, input: unknown, result: ToolOutcome) => void;
  /** Інша модель на цей один виклик — її замовляє людина, а не код. */
  override?: Partial<Profile> | null;
};
