import { EMPTY_USAGE, type ModelProgress, type ModelUsage } from "./model-progress";

const EMIT_INTERVAL_MS = 500;
const CHARS_PER_TOKEN = 4;

/**
 * Живий знімок виклику, спільний для обох рушіїв.
 *
 * Справжнє число вихідних токенів приходить, лише коли репліку дописано, а
 * пишеться вона хвилинами. Тому до того лічильник рухає оцінка за обсягом
 * тексту, яка викидається, щойно приходить підтверджене число.
 */
export class ProgressTracker {
  private readonly progress: ModelProgress;
  private committed: ModelUsage = { ...EMPTY_USAGE };
  private guessedOutput = 0;
  private emittedAt = 0;

  constructor(
    model: string | null,
    private readonly listener?: (progress: ModelProgress) => void,
  ) {
    this.progress = {
      model,
      phase: "starting",
      tool: null,
      turns: 0,
      movedAt: Date.now(),
      usage: { ...EMPTY_USAGE, thinking: 0 },
    };
  }

  static estimateTokens(text: string): number {
    return Math.ceil(text.length / CHARS_PER_TOKEN);
  }

  get model(): string | null {
    return this.progress.model;
  }

  get turns(): number {
    return this.progress.turns;
  }

  touch(): void {
    this.progress.movedAt = Date.now();
  }

  resolveModel(model: string | null | undefined): void {
    if (model) this.progress.model = model;
  }

  startTurn(): void {
    this.progress.turns += 1;
    this.progress.phase = "starting";
    this.progress.tool = null;
    this.emit(true);
  }

  enter(phase: "thinking" | "writing", force = true): void {
    this.progress.phase = phase;
    this.emit(force);
  }

  useTool(name: string | null): void {
    this.progress.phase = "tool";
    this.progress.tool = name;
    this.emit(true);
  }

  addThinking(tokens: number): void {
    this.progress.phase = "thinking";
    this.progress.usage.thinking += tokens;
    this.emit();
  }

  raiseThinkingTo(tokens: number): void {
    this.progress.phase = "thinking";
    this.progress.usage.thinking = Math.max(this.progress.usage.thinking, tokens);
    this.emit();
  }

  streamText(text: string): void {
    this.progress.phase = "writing";
    this.guessedOutput += ProgressTracker.estimateTokens(text);
    this.syncUsage();
    this.emit();
  }

  commitUsage(delta: Partial<ModelUsage> & { thinking?: number }): void {
    this.committed = {
      input: this.committed.input + (delta.input ?? 0),
      output: this.committed.output + (delta.output ?? 0),
      cacheWrite: this.committed.cacheWrite + (delta.cacheWrite ?? 0),
      cacheRead: this.committed.cacheRead + (delta.cacheRead ?? 0),
    };
    if (delta.output !== undefined) this.guessedOutput = 0;
    this.progress.usage.thinking += delta.thinking ?? 0;
    this.syncUsage();
    this.emit(true);
  }

  private syncUsage(): void {
    Object.assign(this.progress.usage, this.committed, {
      output: this.committed.output + this.guessedOutput,
    });
  }

  private emit(force = false): void {
    if (!this.listener) return;
    const now = Date.now();
    if (!force && now - this.emittedAt < EMIT_INTERVAL_MS) return;
    this.emittedAt = now;
    this.listener({ ...this.progress, usage: { ...this.progress.usage } });
  }
}
