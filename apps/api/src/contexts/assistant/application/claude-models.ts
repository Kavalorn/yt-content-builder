import type { ClaudeCatalogState, ModelInfo } from "@ycb/contracts";
import { logger } from "../../../platform/logging";
import { singleton } from "../../../platform/singleton";
import { settingsService } from "../../settings/public-api";
import {
  catalogFromCli,
  staleAnswer,
  updateWanted,
  type CliModels,
  type Registry,
} from "../domain/claude-catalog";
import { CLAUDE_MODELS, PRICED_AT } from "../domain/models";
import { cliBusy } from "../infrastructure/cli/claude-cli";
import {
  askCliModels,
  cliVersion,
  locateCli,
  readRegistry,
  updateCli,
  type BinaryStamp,
} from "../infrastructure/cli/claude-models";

/**
 * Моделі підписки — звірені з Claude Code, а не записані в код.
 *
 * Список питаємо в CLI при старті й далі раз на шість годин: нова модель
 * з'являється в Anthropic без попередження, і дізнаватись про неї з новин —
 * саме те, від чого це все. Відповідь лягає в базу: після перезапуску панель
 * одразу показує останній відомий список, а не чекає CLI.
 *
 * Буває, що модель уже вийшла, а цей CLI її ще не вміє: у відповіді вона
 * приходить недоступною з проханням оновитись. Тоді, якщо людина цього не
 * вимкнула, сервер оновлює Claude Code сам — `claude update`, тим самим
 * шляхом, яким CLI оновлюється в інтерактивній роботі, — але лише коли жоден
 * виклик моделі не йде. Інтерактивно CLI тут майже не запускають, тож без
 * цього він відставав би тижнями.
 *
 * Поки CLI жодного разу не відповів, діє вбудований список — той, що в
 * `domain/models.ts`. Відмова CLI попереднього списку не стирає.
 */

const CATALOG_KEY = "claude_models";
const UPDATE_KEY = "claude_update_last";

/** Як часто звіряти список, коли нічого не просять. */
const CHECK_EVERY_MS = 6 * 3_600_000;
/** Як часто прокидатись, щоб подивитись, чи не пора звірити або оновити. */
const TICK_MS = 15 * 60_000;
/** Між двома самостійними оновленнями — не частіше: невдале не має молотити щочверть години. */
const UPDATE_EVERY_MS = 6 * 3_600_000;

/**
 * Живий CLI у тестах і на знімках договору не питаємо — як і живий каталог
 * OpenRouter: інакше вміст списку залежав би від машини, а тест запускав би
 * справжній `claude`.
 */
const liveOff = () => process.env.YCB_NO_LIVE_CATALOG === "1";

type Stored = {
  checkedAt: number;
  version: string | null;
  cli: CliModels;
  registry: Registry | null;
  /** Реєстр читається з файлу лише тоді, коли файл змінився. */
  binary: BinaryStamp | null;
};

type LastUpdate = { at: number; ok: boolean; note: string };

/** `undefined` — база ще недоступна (не вдалось прочитати), `null` — запису немає. */
function load<T>(key: string): T | null | undefined {
  let raw: string | null;
  try {
    raw = settingsService.get(key);
  } catch {
    return undefined;
  }
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/*
 * Стан читається з бази ліниво, при першому зверненні, а не під час імпорту:
 * модуль тягнуть за собою й тести, у яких бази з таблицями немає, і читання
 * на імпорті валило б їх ще до першого рядка. Невдале читання не
 * запам'ятовується — наступне звернення спробує знову.
 */
const state = singleton("claude.models", () => ({
  stored: undefined as Stored | null | undefined,
  lastUpdate: undefined as LastUpdate | null | undefined,
  error: null as string | null,
  checking: null as Promise<void> | null,
  updating: null as Promise<UpdateOutcome> | null,
  timer: null as ReturnType<typeof setInterval> | null,
}));

function stored(): Stored | null {
  if (state.stored === undefined) state.stored = load<Stored>(CATALOG_KEY);
  return state.stored ?? null;
}

function lastUpdate(): LastUpdate | null {
  if (state.lastUpdate === undefined) state.lastUpdate = load<LastUpdate>(UPDATE_KEY);
  return state.lastUpdate ?? null;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Моделі підписки для каталогу: звірені з CLI або, поки звіряння не було, вбудовані. */
export function claudeModels(): ModelInfo[] {
  const saved = stored();
  if (!saved) return CLAUDE_MODELS;
  const models = catalogFromCli(saved.cli, saved.registry, saved.version);
  // Порожня відповідь — радше збій CLI, ніж підписка без жодної моделі.
  return models.length > 0 ? models : CLAUDE_MODELS;
}

/** Звідки ціни підписки в панелі: з якої версії CLI і коли звірено. */
export function claudePricedAt(): string {
  const saved = stored();
  if (!saved) return PRICED_AT;
  const day = new Date(saved.checkedAt).toLocaleDateString("uk-UA", { day: "numeric", month: "long" });
  return `реєстр Claude Code ${saved.version ?? "?"}, звірено ${day}`;
}

export const claudeAutoUpdate = (): boolean => settingsService.flag("claudeAutoUpdate", true);

export const setClaudeAutoUpdate = (on: boolean) => settingsService.setFlag("claudeAutoUpdate", on);

const sameBinary = (a: BinaryStamp | null, b: BinaryStamp | null | undefined) =>
  !!a && !!b && a.file === b.file && a.size === b.size && a.mtimeMs === b.mtimeMs;

/**
 * Звірити список із CLI.
 *
 * Одна перевірка на процес за раз: кнопка, натиснута під час планової,
 * чекає на ту саму, а не запускає другий `claude` поруч.
 */
export function checkClaudeModels(): Promise<void> {
  if (liveOff()) {
    state.error = "звіряння з Claude Code тут вимкнене (YCB_NO_LIVE_CATALOG)";
    return Promise.resolve();
  }

  state.checking ??= (async () => {
    try {
      const version = await cliVersion();
      const binary = await locateCli();

      const before = stored();
      let registry = before?.registry ?? null;
      if (binary && (!registry || !sameBinary(binary, before?.binary))) {
        registry = await readRegistry(binary.file).catch((error: unknown) => {
          logger.warn(`реєстр моделей Claude Code не прочитався: ${message(error)}`, "Models");
          return null;
        });
      }

      let cli = await askCliModels();
      // Відповідь, що суперечить сама собі («оновіться до 2.1.280», сказане
      // версією 2.1.280), зібрана із застарілих налаштувань акаунта, які CLI
      // тримає в `~/.claude.json`. Свіжі він підтягує по ходу — тож за кілька
      // секунд друга відповідь уже правдива.
      for (let i = 0; i < 2 && staleAnswer(cli, version); i++) {
        await new Promise((resolve) => setTimeout(resolve, 8_000));
        cli = await askCliModels();
      }
      const next: Stored = { checkedAt: Date.now(), version, cli, registry, binary: binary ?? null };
      state.stored = next;
      settingsService.set(CATALOG_KEY, JSON.stringify(next));
      state.error = null;

      const waiting = cli.unavailable.map((m) => m.displayName ?? m.value);
      logger.log(
        `моделі Claude Code ${version ?? "?"}: ${cli.models.map((m) => m.value).join(", ")}` +
          (waiting.length ? `; чекають: ${waiting.join(", ")}` : ""),
        "Models",
      );
    } catch (error) {
      state.error = message(error);
      logger.warn(`не вдалось звірити моделі з Claude Code: ${state.error}`, "Models");
    } finally {
      state.checking = null;
    }
  })();
  return state.checking;
}

export type UpdateOutcome = { ok: boolean; busy?: boolean; note: string };

/**
 * Оновити Claude Code — і одразу звірити список: заради нього й оновлюємо.
 *
 * Поки йде виклик моделі, оновлення не починається: запущеному `claude`
 * воно не заважає, але задача, яка годину писала сцени, не має бути першою,
 * хто перевірить нову версію посеред кроку.
 */
export function updateClaudeCode(): Promise<UpdateOutcome> {
  if (liveOff()) {
    return Promise.resolve({ ok: false, note: "оновлення Claude Code тут вимкнене (YCB_NO_LIVE_CATALOG)" });
  }
  if (state.updating) return state.updating;
  if (cliBusy()) {
    return Promise.resolve({
      ok: false,
      busy: true,
      note: "Claude Code саме працює над задачею — оновлю, щойно вона звільниться",
    });
  }

  state.updating = (async (): Promise<UpdateOutcome> => {
    const from = stored()?.version ?? (await cliVersion());
    const result = await updateCli();
    await checkClaudeModels();
    const to = stored()?.version ?? null;

    const tail = result.output.split("\n").map((l) => l.trim()).filter(Boolean).slice(-3).join(" ");
    const note = !result.ok
      ? `оновлення не вдалось: ${tail || "без пояснень"}`
      : from && to && from !== to
        ? `Claude Code оновлено: ${from} → ${to}`
        : `Claude Code уже найсвіжіший: ${to ?? from ?? "версія невідома"}`;

    const done: LastUpdate = { at: Date.now(), ok: result.ok, note };
    state.lastUpdate = done;
    settingsService.set(UPDATE_KEY, JSON.stringify(done));
    if (result.ok) logger.log(note, "Models");
    else logger.warn(note, "Models");
    return { ok: result.ok, note };
  })().finally(() => {
    state.updating = null;
  });
  return state.updating;
}

/**
 * Запустити оновлення й не чекати на нього.
 *
 * Воно триває хвилини, а панель дивиться на `updating`. Відмову ж видно
 * одразу: якщо CLI зайнятий задачею, оновлення й не починається.
 */
export function startClaudeUpdate(): { started: boolean; note: string | null } {
  if (liveOff()) return { started: false, note: "оновлення Claude Code тут вимкнене (YCB_NO_LIVE_CATALOG)" };
  if (state.updating) return { started: true, note: null };
  if (cliBusy()) {
    return { started: false, note: "Claude Code саме працює над задачею — оновіть, коли вона скінчиться" };
  }
  void updateClaudeCode();
  return { started: true, note: null };
}

/** Чи чекає вийшла модель на свіжіший CLI. */
function wantsUpdate(): boolean {
  const saved = stored();
  return !!saved && updateWanted(saved.cli, saved.version) !== null;
}

/** Остання відповідь CLI суперечить сама собі — її треба перепитати. */
function looksStale(): boolean {
  const saved = stored();
  return !!saved && staleAnswer(saved.cli, saved.version);
}

async function tick() {
  const saved = stored();
  const due = !saved || Date.now() - saved.checkedAt > CHECK_EVERY_MS;
  if (due || looksStale()) await checkClaudeModels();

  const last = lastUpdate();
  const triedLately = !!last && Date.now() - last.at < UPDATE_EVERY_MS;
  if (claudeAutoUpdate() && wantsUpdate() && !triedLately && !cliBusy()) {
    await updateClaudeCode();
  }
}

/** Сторож списку: перша звірка — за кілька секунд після старту, далі — за розкладом. */
export function watchClaudeModels() {
  if (liveOff() || state.timer) return;
  setTimeout(() => void tick(), 10_000).unref?.();
  state.timer = setInterval(() => void tick(), TICK_MS);
  state.timer.unref?.();
}

/** Стан для панелі провайдерів. */
export function claudeCatalogState(): ClaudeCatalogState {
  const models = claudeModels();
  const saved = stored();
  return {
    version: saved?.version ?? null,
    plan: saved?.cli.plan ?? null,
    checkedAt: saved?.checkedAt ?? null,
    error: state.error,
    models: models.filter((m) => !m.unavailable).length,
    waiting: models.filter((m) => m.unavailable).map((m) => ({ title: m.title, reason: m.unavailable! })),
    autoUpdate: claudeAutoUpdate(),
    checking: state.checking !== null,
    updating: state.updating !== null,
    lastUpdate: lastUpdate(),
  };
}
