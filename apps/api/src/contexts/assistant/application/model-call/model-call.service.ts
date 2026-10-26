import { Injectable } from "@nestjs/common";
import { modelFits, type Ability, type Profile, type ProviderId } from "@ycb/contracts";
import { config, defaultVideoApp, type ProfileKey } from "../../../../platform/config";
import { UnfitModelError } from "../../domain/catalog/unfit-model.error";
import { Dialect } from "../../domain/engine/dialect";
import { ModelEngine, type CallSpec, type ModelResult } from "../../domain/engine/model-engine";
import { CallLogRepository } from "../../domain/ports/call-log.port";
import { JobProfiles, type SessionPhase } from "../../domain/ports/job-profiles.port";
import { ModelCatalogService } from "../catalog/model-catalog.service";
import type { CallReport } from "./call-report";
import { CallReporter } from "./call-reporter";
import type { CallContext, CallOptions } from "./model-call.types";
import { ModelEngineSelector } from "./model-engine.selector";
import { ModelProfileResolver } from "./model-profile.resolver";

/**
 * Виклик моделі з боку конвеєра: вибір рушія, стрічка розмови з наперед
 * відомим id, звіт про хід виклику й облік витрат — однаково для кожного кроку.
 */
@Injectable()
export class ModelCallService {
  constructor(
    private readonly profiles: ModelProfileResolver,
    private readonly engines: ModelEngineSelector,
    private readonly catalog: ModelCatalogService,
    private readonly jobProfiles: JobProfiles,
    private readonly reporter: CallReporter,
    private readonly callLog: CallLogRepository,
  ) {}

  async call(ctx: CallContext, label: string, phase: SessionPhase | null, options: CallOptions): Promise<ModelResult> {
    const profile = this.profiles.resolve(ctx.jobId, options.profile, options.override);
    await this.ensureFits(profile, options.needs);

    const sessionId = this.sessionFor(ctx.jobId, phase);
    const report = this.reporter.open({
      jobId: ctx.jobId,
      stepKey: ctx.key,
      label,
      provider: profile.provider,
      model: profile.model,
      effort: profile.effort,
      sessionId: sessionId ?? null,
    });

    try {
      const result = await this.engines.for(profile.provider).run(profile, this.specOf(ctx, options, sessionId, report));
      this.record(ctx, label, profile, sessionId, result);
      ctx.cost(result.costUsd);
      return result;
    } finally {
      report.closed();
    }
  }

  dialectFor(jobId: string | null, key: ProfileKey): Dialect {
    return this.profiles.dialectFor(jobId, key);
  }

  /** Імена інструментів моделі, вибраної на один виклик, — не тієї, що в профілі. */
  dialectOf(provider: ProviderId): Dialect {
    return Dialect.of(ModelEngine.idFor(provider));
  }

  private async ensureFits(profile: Profile, needs: Ability): Promise<void> {
    const known = await this.catalog.find(profile);
    const reason = known ? modelFits(known, needs) : null;
    if (reason) throw new UnfitModelError(known?.title ?? profile.model, reason);
  }

  private sessionFor(jobId: string | null, phase: SessionPhase | null): string | undefined {
    if (!jobId || !phase || !this.jobProfiles.sessionsEnabled()) return undefined;
    return this.jobProfiles.ensureSession(jobId, phase);
  }

  private specOf(ctx: CallContext, options: CallOptions, sessionId: string | undefined, report: CallReport): CallSpec {
    const { profile: _key, override: _override, needs: _needs, onText, ...rest } = options;
    return {
      ...rest,
      tools: options.tools ?? "none",
      cwd: options.cwd ?? defaultVideoApp.root,
      signal: ctx.signal,
      sessionId,
      timeoutMs: options.timeoutMs ?? config.claude.timeoutMs,
      onText: (text) => {
        onText?.(text);
        report.talked(text);
      },
      onRetry: (attempt, maxRetries, delayMs, error) => report.retrying(attempt, maxRetries, delayMs, error),
      onProgress: (progress) => report.progressed(progress),
    };
  }

  /** Книга витрат прив'язана до задачі; виклик без задачі в неї не лягає. */
  private record(
    ctx: CallContext,
    label: string,
    profile: Profile,
    sessionId: string | undefined,
    result: ModelResult,
  ): void {
    if (!ctx.jobId) return;
    this.callLog.record({
      jobId: ctx.jobId,
      stepKey: ctx.key,
      label,
      sessionId: result.sessionId ?? sessionId ?? null,
      provider: profile.provider,
      model: result.model ?? profile.model,
      durationMs: result.durationMs,
      costUsd: result.costUsd,
      numTurns: result.numTurns,
      inTokens: result.usage.input,
      outTokens: result.usage.output,
      cacheWrite: result.usage.cacheWrite,
      cacheRead: result.usage.cacheRead,
    });
  }
}
