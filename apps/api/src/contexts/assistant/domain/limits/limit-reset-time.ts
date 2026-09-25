const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

/**
 * Коли ліміт відпустить — за текстом помилки. Формат ніде не обіцяний,
 * тож розбір усеїдний: від найнадійнішої ознаки до найзагальнішої.
 */
export class LimitResetTime {
  static parse(text: string, now = Date.now()): number | null {
    return (
      LimitResetTime.fromEpochStamp(text, now) ??
      LimitResetTime.fromIsoDate(text, now) ??
      LimitResetTime.fromClock(text, now) ??
      LimitResetTime.fromRelativeWait(text, now)
    );
  }

  /** `usage limit reached|1787412345` */
  private static fromEpochStamp(text: string, now: number): number | null {
    const stamp = /\|\s*(\d{10,13})\b/.exec(text);
    if (!stamp) return null;
    const raw = Number(stamp[1]);
    const ms = raw > 1e12 ? raw : raw * 1000;
    return ms > now ? ms : null;
  }

  private static fromIsoDate(text: string, now: number): number | null {
    const iso = /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?/.exec(text);
    if (!iso) return null;
    const ms = Date.parse(iso[0]);
    return Number.isFinite(ms) && ms > now ? ms : null;
  }

  /** «resets at 3pm», «resets 15:00», «will reset at 3:30 pm». */
  private static fromClock(text: string, now: number): number | null {
    const clock = /reset[s]?(?:\s+at)?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(text);
    if (!clock) return null;

    let hour = Number(clock[1]);
    const minute = Number(clock[2] ?? 0);
    const half = clock[3]?.toLowerCase();
    if (half === "pm" && hour < 12) hour += 12;
    if (half === "am" && hour === 12) hour = 0;
    if (hour > 23 || minute > 59) return null;

    const at = new Date(now);
    at.setHours(hour, minute, 0, 0);
    if (at.getTime() <= now) at.setDate(at.getDate() + 1);
    return at.getTime();
  }

  /** «try again in 45 minutes», «in 2 hours». */
  private static fromRelativeWait(text: string, now: number): number | null {
    const wait = /in\s+(\d{1,3})\s*(second|minute|hour)s?/i.exec(text);
    if (!wait) return null;
    const amount = Number(wait[1]);
    const unit = wait[2]!.toLowerCase();
    const ms = amount * (unit === "hour" ? HOUR_MS : unit === "minute" ? MINUTE_MS : 1000);
    return ms > 0 ? now + ms : null;
  }
}
