import { DEFAULT_PUBLISH_TIMES, PUBLISH_ZONE, type YouTubeChannel } from "@/shared/api";
import { useChannelSettings, useYouTube } from "../api/hooks";

/**
 * Година виходу під день тижня — своя в кожного каналу.
 *
 * Години лежать у часі аудиторії (`PUBLISH_ZONE`), а поле дати показує
 * місцевий. Тому й день тут — день аудиторії: «вихід у середу о 14:00» означає
 * середу в США, навіть якщо в Києві на той час уже вечір.
 *
 * Перерахунок — через `Intl`: зсув поясу не сталий, і рахувати його вручну
 * означало б розійтись із годинником на тиждень навесні й восени.
 */

const PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: PUBLISH_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const pad = (n: number) => String(n).padStart(2, "0");

/** Стінний годинник аудиторії в мить `ts`. */
function wall(ts: number) {
  const parts = PARTS.formatToParts(new Date(ts));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** На скільки годинник аудиторії попереду UTC у мить `ts`, мс. */
function offset(ts: number): number {
  const w = wall(ts);
  return Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second) - Math.floor(ts / 1000) * 1000;
}

/** Мить, коли в аудиторії на годиннику ця дата й година. */
function instant(year: number, month: number, day: number, hour: number, minute: number): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  // Друге наближення — на випадок, коли між здогадом і відповіддю перевели годинник.
  return guess - offset(guess - offset(guess));
}

/** День тижня від понеділка (0) для календарної дати. */
const weekdayOf = (year: number, month: number, day: number) =>
  (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;

/** Години каналу; у записі, що їх ще не знає, — типові. */
export const timesOf = (channel: YouTubeChannel | null | undefined): string[] =>
  channel?.settings.publishTimes?.length === 7 ? channel.settings.publishTimes : DEFAULT_PUBLISH_TIMES;

/** Вихід на дату `YYYY-MM-DD` о годині її дня тижня — ISO. */
export function slotOn(date: string, times: string[]): string | null {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return null;
  const [hour, minute] = (times[weekdayOf(year, month, day)] ?? "12:00").split(":").map(Number);
  return new Date(instant(year, month, day, hour ?? 12, minute ?? 0)).toISOString();
}

/** Завтрашній вихід: дата — завтра за місцевим календарем, година — її дня. */
export function tomorrowSlot(times: string[], now = Date.now()): string {
  const at = new Date(now + 24 * 3600_000);
  return slotOn(`${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`, times)!;
}

/** Мить очима аудиторії: день тижня (від понеділка) і `"HH:MM"`. */
export function audienceWall(iso: string): { weekday: number; time: string } | null {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return null;
  const w = wall(ts);
  return { weekday: weekdayOf(w.year, w.month, w.day), time: `${pad(w.hour)}:${pad(w.minute)}` };
}

/**
 * Година аудиторії в місцевому часі — на найближчий такий день тижня.
 *
 * Саме на найближчий: різниця поясів гуляє впродовж року, і «зараз» тут
 * чесніше за будь-яку середню.
 */
export function localOf(weekday: number, time: string, now = Date.now()): string {
  const w = wall(now);
  const shift = (weekday - weekdayOf(w.year, w.month, w.day) + 7) % 7;
  const d = new Date(Date.UTC(w.year, w.month - 1, w.day + shift));
  const [hour, minute] = time.split(":").map(Number);
  const at = new Date(instant(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), hour ?? 0, minute ?? 0));
  const days = Math.round((Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) - d.getTime()) / 86_400_000);
  return `${pad(at.getHours())}:${pad(at.getMinutes())}${days > 0 ? ` +${days}д` : days < 0 ? ` −${-days}д` : ""}`;
}

/**
 * Години виходу каналу задачі — і як запам'ятати нову для одного дня.
 *
 * Канал береться зі свіжого списку, а не з артефакту кроку: артефакт знятий
 * тоді, коли крок відпрацював, і запам'ятована тут година інакше не з'явилась
 * би, доки картку не перечитають.
 */
export function usePublishTimes(channel: YouTubeChannel | null | undefined) {
  const { data: status } = useYouTube();
  const save = useChannelSettings();
  const live = status?.channels.find((c) => c.id === channel?.id) ?? channel ?? null;
  const times = timesOf(live);

  const remember = (weekday: number, time: string) => {
    if (!live) return;
    save.mutate({ id: live.id, settings: { publishTimes: times.map((t, i) => (i === weekday ? time : t)) } });
  };

  return { times, remember, saving: save.isPending, canSave: Boolean(live) };
}
