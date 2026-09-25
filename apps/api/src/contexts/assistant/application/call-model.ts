import type { Ability, Profile } from "@ycb/contracts";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { config, defaultVideoApp, type ProfileKey, type StepKey } from "../../../platform/config";
import { callLog, journal, profiles as profileStore } from "../deps";
import { engineOf, unfit } from "../domain/model-choice";
import { explainProviderError } from "../domain/provider-error";
import type { CallSpec, ModelResult, ToolKit, ToolOutcome } from "../domain/ports/model-engine.port";
import type { SessionPhase } from "../domain/ports/host.port";
import type { LiveCall } from "../domain/live-call";
import { talkLine } from "../domain/talk";
import { talkOn } from "./talk-flag";
import { clearLive, setLive } from "./live-call.store";
import { modelOf } from "./catalog";
import { dialectOf, type Dialect } from "./dialect";
import { CliEngine } from "../infrastructure/cli/cli.engine";
import { PiEngine } from "../infrastructure/pi/pi.engine";

/**
 * Виклик моделі з боку пайплайну.
 *
 * Три речі, які інакше довелося б повторювати в кожному кроці: заведення сесії
 * з відомим наперед ідентифікатором, знімок того, що модель робить прямо зараз,
 * і запис витрат у книгу викликів.
 *
 * Ідентифікатор потрібен не заради продовження розмови — на відео припадає
 * кілька самодостатніх звернень, — а щоб стрічку можна було відкрити в
 * переглядачі й побачити, чим модель була зайнята ту годину.
 *
 * Рушій вибирається тут і тільки тут: Claude іде своїм CLI по підписці, решта —
 * через pi. Крок про це не знає й знати не повинен.
 */

const ENGINES = { cli: new CliEngine(), pi: new PiEngine() };

export type CallOptions = {
  prompt: string;
  /**
   * Робоча тека — відео-аппа, у якій іде робота. Її `CLAUDE.md` модель читає
   * як конституцію, тож тека тут не технічна дрібниця: не та тека — не той
   * стиль. Не передано — аппа з конфігу.
   */
  cwd?: string;
  /** Вид виклику: з нього беруться провайдер, модель і глибина міркування. */
  profile: ProfileKey;
  /** Що виклик вимагає від моделі. */
  needs: Ability;
  /** Набір інструментів. Типово — жодного: усе потрібне вже в промпті. */
  tools?: ToolKit;
  /** Чи потрібен доступ до сторінок. */
  web?: boolean;
  /** `false` — без розширених міркувань: для коротких простих відповідей. */
  thinking?: boolean;
  addDirs?: string[];
  appendSystemPrompt?: string;
  timeoutMs?: number;
  onText?: (text: string) => void;
  onTool?: (name: string, input: unknown) => void;
  /** Чим виклик інструмента закінчився — див. `CallSpec.onToolResult`. */
  onToolResult?: (name: string, input: unknown, result: ToolOutcome) => void;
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
 * Викликові потрібні чотири поля з чотирнадцяти, і саме тому тип звужений: так
 * той самий виклик робиться і з кроку, і з HTTP-маршруту — наприклад, коли з
 * панелі публікації просять варіанти назви поза прогоном.
 *
 * `jobId: null` означає «задачі немає» — так ходить по моделі дошка трендів.
 * Це не дрібниця: облік викликів лежить у таблиці з зовнішнім ключем на `jobs`,
 * і вигаданий ідентифікатор валив прогін уже ПІСЛЯ того, як модель відпрацювала.
 */
export type CallCtx = {
  /** Крок, від імені якого йде виклик: з ним рядок лягає в журнал задачі. */
  key: StepKey;
  signal: AbortSignal;
  /** Куди віднести витрату. Поза задачею — порожня дія. */
  cost: (usd: number) => void;
  jobId: string | null;
};

/** Профіль із перекриттям — те саме, що побачить рушій. */
export function profileFor(
  jobId: string | null,
  key: ProfileKey,
  override?: Partial<Profile> | null,
): Profile {
  const base = profileStore.resolve(jobId, key);
  return {
    provider: override?.provider ?? base.provider,
    model: override?.model ?? base.model,
    effort: override?.effort === undefined ? base.effort : override.effort,
    overridden: base.overridden,
  };
}

/** Якими іменами називати інструменти в промпті цього виду виклику. */
export const dialectFor = (jobId: string | null, key: ProfileKey): Dialect =>
  dialectOf(engineOf(profileFor(jobId, key).provider));

/**
 * Конституція репозиторію — у системний промпт, коли її нема кому підкласти.
 *
 * Claude Code читає CLAUDE.md як пам'ять проєкту сам, ще до першого ходу, і
 * промпти на це розраховують. Під pi такої звички немає: без цього крок сцен
 * порушив би всі правила репозиторію, жодного разу їх не побачивши.
 *
 * Конституція — тієї аппи, у якій іде робота: у кожного каналу своя.
 */
async function memory(cwd: string): Promise<string> {
  try {
    const text = await readFile(path.join(cwd, "CLAUDE.md"), "utf8");
    return `Below is CLAUDE.md, the constitution of the repository you are working in. Follow it.\n\n${text}`;
  } catch {
    return "";
  }
}

export async function callModel(
  ctx: CallCtx,
  label: string,
  phase: SessionPhase | null,
  opts: CallOptions,
): Promise<ModelResult> {
  const { profile: profileKey, override, onText, needs, ...rest } = opts;
  const jobId = ctx.jobId;
  const profile = profileFor(jobId, profileKey, override);

  const engine = ENGINES[engineOf(profile.provider)];
  const known = await modelOf(profile);
  const why = known ? unfit(known, needs) : null;
  if (why) {
    throw new Error(
      `${known?.title ?? profile.model} не годиться для цього виклику: ${why}. Оберіть іншу модель у панелі.`,
    );
  }

  const sessionId =
    jobId && phase && profileStore.sessionsOn() ? profileStore.ensureSession(jobId, phase) : undefined;

  // Знімок заводиться до старту виклику: перші півхвилини нічого не
  // відбувається, і саме тоді найважливіше бачити, що щось таки йде.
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
    retry: null,
    turns: 0,
    movedAt: Date.now(),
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

  const tools: ToolKit = opts.tools ?? "none";
  const cwd = opts.cwd ?? defaultVideoApp.root;
  const system =
    engine.id === "pi" && tools === "coding"
      ? [await memory(cwd), opts.appendSystemPrompt].filter(Boolean).join("\n\n")
      : opts.appendSystemPrompt;

  const spec: CallSpec = {
    ...rest,
    tools,
    appendSystemPrompt: system,
    cwd,
    signal: ctx.signal,
    sessionId,
    timeoutMs: opts.timeoutMs ?? config.claude.timeoutMs,
    onText: (text) => {
      onText?.(text);
      say(text);
    },
    /*
     * Пауза перед новою спробою — рядком у журнал задачі.
     *
     * Інакше крок, який чекає десять хвилин на чужу заминку, виглядає як
     * завислий: живий знімок не міняється, у журналі тиша, і єдиний спосіб
     * зрозуміти, що відбувається, — лізти в лог сервера.
     */
    onRetry: (attempt, maxRetries, delayMs, error) => {
      if (!jobId) return;
      const wait = delayMs >= 60_000 ? `${Math.round(delayMs / 60_000)} хв` : `${Math.round(delayMs / 1000)} с`;
      const fault = explainProviderError(error);
      journal.log(
        jobId,
        ctx.key,
        `${profile.provider} відмовив: ${fault.text}. Чекаю ${wait}, спроба ${attempt} зі ${maxRetries}`,
        "warn",
      );
      // І те саме — у живий знімок: журнал гортають, а на знімок дивляться.
      Object.assign(snapshot, {
        phase: "waiting",
        tool: null,
        movedAt: Date.now(),
        retry: { attempt, of: maxRetries, until: Date.now() + delayMs, why: fault.text },
      });
      setLive(snapshot);
      journal.live(jobId, ctx.key, snapshot);
    },
    onLive: (live) => {
      Object.assign(snapshot, {
        // Будь-яка жива подія означає, що чекати вже не треба.
        retry: null,
        movedAt: live.movedAt,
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
  };

  try {
    const res = await engine.run(profile, spec);

    if (jobId) {
      callLog.record({
        jobId,
        stepKey: ctx.key,
        label,
        sessionId: res.sessionId ?? sessionId ?? null,
        provider: profile.provider,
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
