import { Injectable } from "@nestjs/common";
import type { Profile, ProviderId } from "@ycb/contracts";
import type { CallSpec, ModelEngine, ModelResult } from "../../domain/engine/model-engine";
import { LimitError } from "../../domain/limits/limit.error";
import { ProgressTracker } from "../../domain/progress/progress-tracker";
import { ProviderKey } from "../../domain/provider/provider-key";
import { ProviderKeyStore } from "../../domain/ports/provider-key-store.port";
import { PiAgentEvents } from "./pi-agent.events";
import { PiConversationSummary } from "./pi-conversation.summary";
import { PiProjectMemory } from "./pi-project-memory";
import { PiRetryPolicy } from "./pi-retry.policy";
import { PiRetryingStream } from "./pi-retrying.stream";
import { PiTranscriptWriter } from "./pi-transcript.writer";
import { PiRuntime, type Pi } from "./pi.runtime";
import { PiToolkit } from "./tools/pi.toolkit";

/** У pi бюджету ходів немає, а зациклена модель здатна крутитись вічно. */
const MAX_TURNS = 300;

type PiModel = NonNullable<ReturnType<Pi["models"]["getModel"]>>;

/**
 * Виклик чужої моделі через pi. Звідси виходить той самий `ModelResult`, що й
 * з CLI, а події агента стають тим самим живим знімком.
 */
@Injectable()
export class PiEngine implements ModelEngine {
  readonly id = "pi" as const;

  constructor(
    private readonly runtime: PiRuntime,
    private readonly keys: ProviderKeyStore,
    private readonly retryPolicy: PiRetryPolicy,
    private readonly toolkit: PiToolkit,
    private readonly transcripts: PiTranscriptWriter,
  ) {}

  async run(profile: Profile, spec: CallSpec): Promise<ModelResult> {
    const pi = await this.runtime.load();
    const model = this.modelOf(pi, profile);
    const apiKey = this.apiKeyOf(profile.provider);
    const progress = new ProgressTracker(profile.model, spec.onProgress);
    // Один вимикач на агента й паузу між спробами: інакше недоспаний ретрай зробив би ще один оплачений запит.
    const stopper = new AbortController();

    const agent = new pi.core.Agent({
      initialState: {
        systemPrompt: await this.systemPromptOf(spec),
        model,
        thinkingLevel: pi.ai.clampThinkingLevel(model, this.thinkingLevelOf(profile, spec) as never),
        tools: (await this.toolkit.build(pi, spec.tools, spec.cwd, spec.web ?? false)) as never[],
      },
      streamFn: PiRetryingStream.wrap(pi, this.retryPolicy.current(), stopper.signal, spec.onRetry),
      getApiKey: () => apiKey,
      sessionId: spec.sessionId,
      finishTurn: () => (progress.turns >= MAX_TURNS ? { action: "end" as const } : undefined),
    });
    agent.subscribe(new PiAgentEvents(progress, spec).handle);

    const started = Date.now();
    const stop = () => {
      stopper.abort();
      agent.abort();
    };
    spec.signal?.addEventListener("abort", stop, { once: true });
    const timer = spec.timeoutMs ? setTimeout(stop, spec.timeoutMs) : null;

    try {
      await agent.prompt(spec.prompt);
      if (spec.signal?.aborted) throw new Error("виклик скасовано");
      PiEngine.throwIfFailed(agent.state.errorMessage);

      const summary = PiConversationSummary.of(pi, model, agent.state.messages);
      if (spec.sessionId) await this.transcripts.write(spec.sessionId, profile, agent.state.messages);

      return {
        result: summary.text,
        costUsd: summary.costUsd,
        durationMs: Date.now() - started,
        sessionId: spec.sessionId ?? null,
        numTurns: summary.turns,
        usage: summary.usage,
        model: progress.model,
      };
    } finally {
      if (timer) clearTimeout(timer);
      spec.signal?.removeEventListener("abort", stop);
    }
  }

  private modelOf(pi: Pi, profile: Profile): PiModel {
    const model = pi.models.getModel(profile.provider, profile.model);
    if (!model) {
      throw new Error(`модель ${profile.model} невідома провайдеру ${profile.provider} — оберіть іншу в панелі`);
    }
    return model;
  }

  private apiKeyOf(provider: ProviderId): string {
    const key = this.keys.get(provider);
    if (!key) throw new Error(`немає ключа ${provider}: ${ProviderKey.hint(provider)}`);
    return key;
  }

  private systemPromptOf(spec: CallSpec): Promise<string> | string {
    if (spec.tools === "coding") return PiProjectMemory.systemPrompt(spec.cwd, spec.appendSystemPrompt);
    return spec.appendSystemPrompt ?? "";
  }

  private thinkingLevelOf(profile: Profile, spec: CallSpec): string {
    return spec.thinking === false ? "off" : (profile.effort ?? "off");
  }

  private static throwIfFailed(failure: string | undefined): void {
    if (!failure) return;
    if (LimitError.matches(failure)) throw new LimitError(failure);
    throw new Error(failure);
  }
}
