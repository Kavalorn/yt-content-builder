import { config, videoApp, type Profile, type ProfileKey, type StepKey } from "../../../platform/config";
import { callLog, journal, profiles as profileStore } from "../deps";
import type { SessionPhase } from "../domain/ports/host.port";
import type { LiveCall } from "../domain/live-call";
import { talkLine } from "../domain/talk";
import { talkOn } from "./talk-flag";
import { clearLive, setLive } from "./live-call.store";
import { runClaude, type ClaudeOptions, type ClaudeResult } from "../infrastructure/cli/claude-cli";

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

export type CallOptions = Omit<ClaudeOptions, "sessionId" | "cwd" | "signal" | "model" | "effort"> & {
  cwd?: string;
  /** Вид виклику: з нього беруться модель і рівень міркування. */
  profile: ProfileKey;
  /**
   * Чим перекрити профіль на цьому одному виклику.
   *
   * Модель вибирається на все відео, і для головної роботи це правильно. Але
   * всередині кроку є виклики різної ваги, і буває, що для одного з них
   * потрібна інша модель — сильніша чи дешевша. Вибирає це не код: правку
   * композиції замовляє людина, вона ж і каже, на чому цю правку робити.
   */
  override?: Partial<Profile> | null;
};

/**
 * Виклику потрібні чотири поля з чотирнадцяти, і саме тому тип звужений: так
 * той самий виклик робиться і з кроку, і з HTTP-маршруту — наприклад, коли з
 * панелі публікації просять варіанти назви поза прогоном.
 *
 * `jobId: null` означає «задачі немає» — так ходить по моделі дошка трендів.
 * Це не дрібниця: облік викликів лежить у таблиці з зовнішнім ключем на `jobs`,
 * і вигаданий ідентифікатор валив прогін уже ПІСЛЯ того, як модель відпрацювала.
 */
export type ClaudeCtx = {
  /** Крок, від імені якого йде виклик: з ним рядок лягає в журнал задачі. */
  key: StepKey;
  signal: AbortSignal;
  /** Куди віднести витрату. Поза задачею — порожня дія. */
  cost: (usd: number) => void;
  jobId: string | null;
};

export async function callClaude(
  ctx: ClaudeCtx,
  label: string,
  phase: SessionPhase | null,
  opts: CallOptions,
): Promise<ClaudeResult<string>> {
  const { profile: profileKey, override, onText, ...rest } = opts;
  const jobId = ctx.jobId;
  const base = profileStore.resolve(jobId, profileKey);
  const profile: Profile = {
    model: override?.model ?? base.model,
    effort: override?.effort === undefined ? base.effort : override.effort,
  };
  const sessionId =
    jobId && phase && profileStore.sessionsOn() ? profileStore.ensureSession(jobId, phase) : undefined;

  // Знімок заводиться до старту процесу: перші півхвилини `claude` тільки
  // піднімається, і саме тоді найважливіше бачити, що щось відбувається.
  const snapshot: LiveCall = {
    jobId: jobId ?? "",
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
  // Жива стрічка теж прив'язана до задачі — без неї показувати нема кому.
  if (jobId) {
    setLive(snapshot);
    journal.live(jobId, ctx.key, snapshot);
  }

  /*
   * Те, що модель проговорює по ходу, — окремим рядком журналу.
   *
   * Галочку читаємо на кожній репліці, а не один раз на старті: крок іде
   * годину, і вмикають це саме тоді, коли починають підозрювати, що модель
   * пішла не туди. Читання дешеве — це власна база.
   */
  const say = (text: string) => {
    if (!jobId || !talkOn()) return;
    const line = talkLine(text);
    if (line) journal.log(jobId, ctx.key, line, "talk");
  };

  try {
    const res = await runClaude({
      ...rest,
      model: profile.model,
      effort: profile.effort ?? undefined,
      cwd: opts.cwd ?? videoApp.root,
      signal: ctx.signal,
      sessionId,
      timeoutMs: opts.timeoutMs ?? config.claude.timeoutMs,
      onText: (text) => {
        onText?.(text);
        say(text);
      },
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
        if (jobId) {
          setLive(snapshot);
          journal.live(jobId, ctx.key, snapshot);
        }
      },
    });

    if (jobId) {
      callLog.record({
        jobId,
        stepKey: ctx.key,
        label,
        sessionId: res.sessionId ?? sessionId ?? null,
        model: res.model ?? profile.model,
        durationMs: res.durationMs,
        costUsd: res.costUsd,
        numTurns: res.numTurns,
        inTokens: res.usage.input,
        outTokens: res.usage.output,
        cacheWrite: res.usage.cacheWrite,
        cacheRead: res.usage.cacheRead,
      });
    }

    ctx.cost(res.costUsd);
    return res;
  } finally {
    if (jobId) {
      clearLive(jobId);
      journal.live(jobId, ctx.key, null);
    }
  }
}
