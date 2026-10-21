import path from "node:path";
import { Injectable } from "@nestjs/common";
import { LimitError, ModelCallService, type Dialect } from "../../../assistant/public-api";
import type { JobState } from "../../domain/job";
import type { Act } from "../../domain/parse/timings";
import type { SceneProblem } from "../../domain/scene-problem";
import type { StepContext } from "../pipeline/pipeline-step";
import { ScenesPrompts, type FixRequest, type SceneBrief, type SceneFacts } from "../prompts/scenes";
import { SceneWorkspace } from "./scene-workspace";

export type ModelChoice = NonNullable<JobState["scenesFixProfile"]> | null;

/** Як перевірити, що ліміт прийшов уже ПІСЛЯ роботи: за файлами на диску чи за словом моделі. */
type Trust = "files" | "mark";

/**
 * Одна сесія кроку сцен із моделлю: що вона чіпала (для перезйомки кадрів)
 * і чи сказала, що закінчила. Ліміт, що прийшов після роботи, — не обрив:
 * вирішують файли, а для дрібних викликів — мітка `DONE_MARK`.
 */
export class SceneSession {
  readonly touched = new Set<string>();
  private saidDone = false;

  constructor(
    private readonly calls: ModelCallService,
    private readonly workspace: SceneWorkspace,
    private readonly ctx: StepContext,
    private readonly brief: SceneBrief,
    private readonly acts: Act[],
    private readonly facts: SceneFacts,
    private readonly dialect: Dialect,
  ) {}

  compose(): Promise<Error | null> {
    return this.tolerate("композиція", "files", () =>
      this.call("scenes", ScenesPrompts.compose(this.brief, this.acts, this.facts, this.dialect), null),
    );
  }

  fix(request: FixRequest, override: ModelChoice): Promise<Error | null> {
    return this.tolerate("правка", "mark", () =>
      this.call("scenes-fix", ScenesPrompts.fix(this.brief, this.acts, request, this.dialect), override),
    );
  }

  repair(problem: SceneProblem, override: ModelChoice): Promise<Error | null> {
    return this.tolerate("лагодження", "mark", () =>
      this.call("scenes-repair", ScenesPrompts.repair(this.brief, problem, this.facts, this.dialect), override),
    );
  }

  private call(label: string, prompt: string, override: ModelChoice) {
    return this.calls.call(this.ctx, label, "scenes", {
      prompt,
      profile: "scenes",
      needs: "agent",
      tools: "coding",
      cwd: this.ctx.app.root,
      override,
      onTool: (name, input) => this.trace(name, input),
      onText: (text) => {
        if (text.includes(ScenesPrompts.DONE_MARK)) this.saidDone = true;
      },
    });
  }

  /** Повертає ліміт, який вирішено пережити; інший — кидає далі. */
  private async tolerate(what: string, trust: Trust, call: () => Promise<unknown>): Promise<Error | null> {
    this.saidDone = false;
    try {
      await call();
      return null;
    } catch (error) {
      if (!(error instanceof LimitError)) throw error;

      const gaps = trust === "files" ? await this.workspace.unfinished(this.brief, this.acts) : [];
      const whole = trust === "files" ? gaps.length === 0 : this.saidDone;
      if (!whole) {
        if (gaps.length) this.ctx.log(`бракує: ${gaps.join(", ")}`, "debug");
        throw error;
      }
      this.ctx.log(
        this.saidDone
          ? `${what}: модель оголосила роботу завершеною, і вже після цього скінчився ліміт`
          : `${what}: ліміт, але на диску все, що мало бути`,
        "warn",
      );
      this.ctx.log("догенерацію не запускаю — перевіряю збірку й знімаю кадри");
      return error;
    }
  }

  /** Інструменти й поле зі шляхом у рушіїв різні: `Write`/`file_path` чи `write`/`path`. */
  private trace(name: string, input: unknown): void {
    const f = input as { file_path?: string; path?: string } | undefined;
    const file = f?.file_path ?? f?.path;
    if ((name === this.dialect.write || name === this.dialect.edit) && file) {
      // Відносний шлях — від теки каналу, а не від нашої.
      this.touched.add(path.resolve(this.ctx.app.root, file));
      this.ctx.log(`${name}: ${path.basename(file)}`, "debug");
    }
  }
}

@Injectable()
export class SceneAuthor {
  constructor(
    private readonly calls: ModelCallService,
    private readonly workspace: SceneWorkspace,
  ) {}

  open(ctx: StepContext, brief: SceneBrief, acts: Act[], facts: SceneFacts): SceneSession {
    const dialect = this.calls.dialectFor(ctx.job.id, "scenes");
    return new SceneSession(this.calls, this.workspace, ctx, brief, acts, facts, dialect);
  }
}
