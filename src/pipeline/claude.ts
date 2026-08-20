import { config, myVideo, sessionsOn, type ProfileKey } from "../config";
import { ensureSession, recordCall, resolveProfile, type SessionPhase } from "../db";
import { publishLive } from "../events";
import { clearLive, setLive, type LiveCall } from "../live";
import { runClaude, type ClaudeOptions, type ClaudeResult } from "../runners/claude";
import type { StepContext } from "./types";

/**
 * Виклик Claude Code з боку пайплайну.
 *
 * Три речі, які інакше довелося б повторювати в обох кроках: заведення сесії з
 * відомим наперед ідентифікатором, знімок того, що модель робить прямо зараз,
 * і запис витрат у `claude_calls`.
 *
 * Ідентифікатор потрібен не заради продовження розмови — на відео припадає два
 * звернення, і кожне самодостатнє, — а щоб стрічку можна було відкрити в
 * переглядачі й побачити, чим модель була зайнята ту годину.
 */

type CallOptions = Omit<ClaudeOptions, "sessionId" | "cwd" | "signal" | "model" | "effort"> & {
  cwd?: string;
  /** Вид виклику: з нього беруться модель і рівень міркування. */
  profile: ProfileKey;
};

export async function callClaude(
  ctx: StepContext,
  label: string,
  phase: SessionPhase | null,
  opts: CallOptions,
): Promise<ClaudeResult<string>> {
  const { profile: profileKey, ...rest } = opts;
  const profile = resolveProfile(ctx.jobId, profileKey);
  const sessionId = phase && sessionsOn() ? ensureSession(ctx.jobId, phase) : undefined;

  // Знімок заводиться до старту процесу: перші півхвилини `claude` тільки
  // піднімається, і саме тоді найважливіше бачити, що щось відбувається.
  const snapshot: LiveCall = {
    jobId: ctx.jobId,
    stepKey: ctx.key,
    label,
    model: profile.model,
    effort: profile.effort,
    sessionId: sessionId ?? null,
    startedAt: Date.now(),
    phase: "starting",
    tool: null,
    turns: 0,
    usage: { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, thinking: 0 },
  };
  setLive(snapshot);
  publishLive(ctx.jobId, snapshot);

  try {
    const res = await runClaude({
      ...rest,
      model: profile.model,
      effort: profile.effort ?? undefined,
      cwd: opts.cwd ?? myVideo.root,
      signal: ctx.signal,
      sessionId,
      timeoutMs: opts.timeoutMs ?? config.claude.timeoutMs,
      onLive: (live) => {
        Object.assign(snapshot, {
          // Модель беремо з потоку: конфіг каже «sonnet», а відповідає
          // конкретна версія, і в інтерфейсі цікава саме вона.
          model: live.model ?? snapshot.model,
          phase: live.phase,
          tool: live.tool,
          turns: live.turns,
          usage: live.usage,
        });
        setLive(snapshot);
        publishLive(ctx.jobId, snapshot);
      },
    });

    recordCall({
      job_id: ctx.jobId,
      step_key: ctx.key,
      label,
      session_id: res.sessionId ?? sessionId ?? null,
      model: res.model ?? profile.model,
      duration_ms: res.durationMs,
      cost_usd: res.costUsd,
      num_turns: res.numTurns,
      in_tokens: res.usage.input,
      out_tokens: res.usage.output,
      cache_write: res.usage.cacheWrite,
      cache_read: res.usage.cacheRead,
    });

    ctx.cost(res.costUsd);
    return res;
  } finally {
    clearLive(ctx.jobId);
    publishLive(ctx.jobId, null);
  }
}
