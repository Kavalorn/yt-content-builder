/** Одне вікно ліміту підписки: яка частка вибрана й коли обнулиться. */
export type UsageWindow = {
  /** 0…1 — частка вікна, яку вже вибрано. */
  utilization: number;
  /** Мілісекунди Unix: коли вікно скинеться. */
  resetsAt: number;
};

/** Останній відомий стан лімітів підписки Claude. */
export type SubscriptionUsageSnapshot = {
  /** `allowed`, `allowed_warning`, `rejected` — як каже Claude Code. */
  status: string | null;
  fiveHour: UsageWindow | null;
  sevenDay: UsageWindow | null;
  /** Коли Claude Code це повідомив. */
  observedAt: number;
};

type Json = Record<string, unknown>;

/**
 * Ліміти підписки Claude — з події `rate_limit_event`, яку Claude Code
 * пише в stream-json після кожної відповіді моделі:
 *
 *   {"status":"allowed","rateLimitType":"five_hour","unifiedWindows":{
 *     "five_hour":{"utilization":0.33,"resetsAt":1790606400},
 *     "seven_day":{"utilization":0.04,"resetsAt":1791187200}}}
 *
 * Окремого запиту «скільки лишилось» у CLI немає, тож знімок — це останнє,
 * що прийшло з будь-якого виклику. Вікно, чий `resetsAt` минув, уже скинулось.
 */
export class SubscriptionUsage {
  static readonly KEY = "claude.usage";

  /** Нова подія поверх попереднього знімка: вікна, яких у ній нема, лишаються як були. */
  static merge(prev: SubscriptionUsageSnapshot | null, info: unknown, now: number): SubscriptionUsageSnapshot | null {
    if (!info || typeof info !== "object") return prev;
    const raw = info as Json;
    const windows = (raw.unifiedWindows ?? {}) as Json;
    const fiveHour = SubscriptionUsage.window(windows.five_hour);
    const sevenDay = SubscriptionUsage.window(windows.seven_day);
    const status = typeof raw.status === "string" ? raw.status : null;
    if (!fiveHour && !sevenDay && !status) return prev;
    return {
      status: status ?? prev?.status ?? null,
      fiveHour: fiveHour ?? prev?.fiveHour ?? null,
      sevenDay: sevenDay ?? prev?.sevenDay ?? null,
      observedAt: now,
    };
  }

  /** Вікно, що вже скинулось, — порожнє, хоч би що казав старий знімок. */
  static current(window: UsageWindow | null, now: number): (UsageWindow & { reset: boolean }) | null {
    if (!window) return null;
    return window.resetsAt <= now ? { ...window, utilization: 0, reset: true } : { ...window, reset: false };
  }

  static parse(raw: string | null): SubscriptionUsageSnapshot | null {
    if (!raw) return null;
    try {
      const value = JSON.parse(raw) as SubscriptionUsageSnapshot;
      return typeof value?.observedAt === "number" ? value : null;
    } catch {
      return null;
    }
  }

  static serialize(snapshot: SubscriptionUsageSnapshot): string {
    return JSON.stringify(snapshot);
  }

  /** Секунди Unix у події → мілісекунди; частка — у межах 0…1. */
  private static window(raw: unknown): UsageWindow | null {
    if (!raw || typeof raw !== "object") return null;
    const w = raw as Json;
    const utilization = Number(w.utilization);
    const resetsAt = Number(w.resetsAt);
    if (!Number.isFinite(utilization) || !Number.isFinite(resetsAt) || resetsAt <= 0) return null;
    return { utilization: Math.min(Math.max(utilization, 0), 1), resetsAt: resetsAt * 1000 };
  }
}

/** Дата кінця підписки — вписана людиною: Claude Code її не повідомляє. */
export class SubscriptionEnd {
  static readonly KEY = "claude.subscriptionEnds";

  /** `2026-10-24` — або `null`, якщо дата крива чи порожня. */
  static parse(raw: unknown): string | null {
    if (typeof raw !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
    if (!m) return null;
    const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return date.getUTCMonth() === Number(m[2]) - 1 ? raw.trim() : null;
  }
}
