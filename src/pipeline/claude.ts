import {
  config,
  defaultProfile,
  myVideo,
  sessionsOn,
  type Profile,
  type ProfileKey,
} from "../config";
import { ensureSession, recordCall, resolveProfile, type SessionPhase } from "../db";
import { publish, publishLive } from "../events";
import { clearLive, setLive, type LiveCall } from "../live";
import { runClaude, type ClaudeOptions, type ClaudeResult } from "../runners/claude";
import { talkLine, talkOn } from "../talk";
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
  /**
   * Чим перекрити профіль на цьому одному виклику.
   *
   * Модель вибирається на все відео, і для головної роботи це правильно. Але
   * всередині кроку є виклики різної ваги: написати композицію з нуля — це
   * година й сотня ходів, а підняти підпис в одному акті — десяток. Платити за
   * другий як за перший немає за що, тож маленький виклик має право взяти
   * дешевшу модель. Див. `fixProfile`.
   */
  override?: Partial<Profile> | null;
};

/**
 * Модель для дрібної правки — та, що в `config.claude.fix`.
 *
 * Правило одне: тільки ВНИЗ. Якщо на відео вже стоїть щось дешевше за вказане
 * тут (haiku), нічого не міняємо — інакше «здешевлення» вийшло б подорожчанням.
 * Немає розділу в конфігу — немає й перекриття, працює як раніше.
 */
const TIERS: [string, number][] = [
  ["haiku", 1],
  ["sonnet", 2],
  ["opus", 3],
];

const tier = (model: string): number =>
  TIERS.find(([name]) => model.toLowerCase().includes(name))?.[1] ?? 2;

export function fixProfile(jobId: string | null, key: ProfileKey): Profile | null {
  const want = config.claude.fix;
  if (!want?.model) return null;

  const base = jobId ? resolveProfile(jobId, key) : defaultProfile(key);
  if (tier(want.model) >= tier(base.model)) return null;

  return {
    model: want.model,
    effort: want.effort === undefined ? base.effort : want.effort,
  };
}

/**
 * Виклику потрібні чотири поля з чотирнадцяти, і саме тому тип звужений: так
 * той самий виклик робиться і з кроку, і з HTTP-маршруту — наприклад, коли з
 * панелі публікації просять варіанти назви поза прогоном.
 *
 * `jobId: null` означає «задачі немає» — так ходить по моделі дошка трендів.
 * Це не дрібниця: облік викликів лежить у таблиці з зовнішнім ключем на `jobs`,
 * і вигаданий ідентифікатор валив прогін уже ПІСЛЯ того, як модель відпрацювала.
 */
export type ClaudeCtx = Pick<StepContext, "key" | "signal" | "cost"> & {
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
  const base = jobId ? resolveProfile(jobId, profileKey) : defaultProfile(profileKey);
  const profile: Profile = {
    model: override?.model ?? base.model,
    effort: override?.effort === undefined ? base.effort : override.effort,
  };
  const sessionId = jobId && phase && sessionsOn() ? ensureSession(jobId, phase) : undefined;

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
    publishLive(jobId, snapshot);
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
    if (line) publish(jobId, ctx.key, line, "talk");
  };

  try {
    const res = await runClaude({
      ...rest,
      model: profile.model,
      effort: profile.effort ?? undefined,
      cwd: opts.cwd ?? myVideo.root,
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
          publishLive(jobId, snapshot);
        }
      },
    });

    if (jobId) {
      recordCall({
        job_id: jobId,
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
    }

    ctx.cost(res.costUsd);
    return res;
  } finally {
    if (jobId) {
      clearLive(jobId);
      publishLive(jobId, null);
    }
  }
}
