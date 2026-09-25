import { Injectable, Logger } from "@nestjs/common";
import { AssistantOptions } from "../assistant.options";
import { ClaudeCatalogRepository } from "../../domain/ports/claude-catalog.port";
import { ClaudeCodeInstallation } from "../../domain/ports/claude-code-installation.port";
import { ClaudeCatalogSync } from "./claude-catalog.sync";

export type UpdateOutcome = { ok: boolean; busy?: boolean; note: string };
export type UpdateStart = { started: boolean; note: string | null };

const UPDATE_OFF = "оновлення Claude Code тут вимкнене (YCB_NO_LIVE_CATALOG)";

/**
 * `claude update` — і одразу звірка списку, заради якої й оновлюємо.
 * Поки йде виклик моделі, оновлення не починається: задача, що годину писала
 * сцени, не має першою перевіряти нову версію посеред кроку.
 */
@Injectable()
export class ClaudeCodeUpdater {
  private readonly logger = new Logger("Models");
  private running: Promise<UpdateOutcome> | null = null;

  constructor(
    private readonly options: AssistantOptions,
    private readonly installation: ClaudeCodeInstallation,
    private readonly repository: ClaudeCatalogRepository,
    private readonly sync: ClaudeCatalogSync,
  ) {}

  get inProgress(): boolean {
    return this.running !== null;
  }

  update(): Promise<UpdateOutcome> {
    if (!this.options.liveCatalog) return Promise.resolve({ ok: false, note: UPDATE_OFF });
    if (this.running) return this.running;
    if (this.installation.isBusy()) {
      return Promise.resolve({
        ok: false,
        busy: true,
        note: "Claude Code саме працює над задачею — оновлю, щойно вона звільниться",
      });
    }
    this.running = this.run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /** Оновлення триває хвилини — запускаємо й не чекаємо; панель дивиться на `updating`. */
  start(): UpdateStart {
    if (!this.options.liveCatalog) return { started: false, note: UPDATE_OFF };
    if (this.running) return { started: true, note: null };
    if (this.installation.isBusy()) {
      return { started: false, note: "Claude Code саме працює над задачею — оновіть, коли вона скінчиться" };
    }
    void this.update();
    return { started: true, note: null };
  }

  private async run(): Promise<UpdateOutcome> {
    const from = this.repository.snapshot()?.version ?? (await this.installation.version());
    const result = await this.installation.update();
    await this.sync.check();
    const to = this.repository.snapshot()?.version ?? null;

    const note = ClaudeCodeUpdater.describe(result, from, to);
    this.repository.saveLastUpdate({ at: Date.now(), ok: result.ok, note });
    if (result.ok) this.logger.log(note);
    else this.logger.warn(note);
    return { ok: result.ok, note };
  }

  private static describe(result: { ok: boolean; output: string }, from: string | null, to: string | null): string {
    if (!result.ok) {
      const tail = result.output
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(-3)
        .join(" ");
      return `оновлення не вдалось: ${tail || "без пояснень"}`;
    }
    if (from && to && from !== to) return `Claude Code оновлено: ${from} → ${to}`;
    return `Claude Code уже найсвіжіший: ${to ?? from ?? "версія невідома"}`;
  }
}
