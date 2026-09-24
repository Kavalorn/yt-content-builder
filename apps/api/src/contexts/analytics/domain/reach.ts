import { youtubeDay } from "./days";

/**
 * Звіт про покази: CSV від Reporting API.
 *
 * Звіт — одна доба каналу, рядок на відео: скільки разів мініатюру показали й
 * яку частку цих показів відкрили. Google генерує його сам, раз на добу, і
 * тримає лише шістдесят днів — тому кожен забраний звіт лягає до нас одразу.
 */

export type ReachRow = { day: string; videoId: string; impressions: number; ctr: number };

/** `20260920` → `2026-09-20`. Інші формати лишаються як є. */
function dayOf(raw: string): string {
  const match = /^(\d{4})(\d{2})(\d{2})$/.exec(raw);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : raw;
}

const cell = (raw: string | undefined): string => (raw ?? "").trim().replace(/^"|"$/g, "");

/**
 * Рядки звіту.
 *
 * CTR у звіті — частка: `0.045` означає 4,5 %. Якщо колись прийде у
 * відсотках, число більше за одиницю це видасть, і воно поділиться — інакше
 * CTR у 450 % тихо зіпсував би середнє за тиждень.
 *
 * Кидає, коли потрібних колонок немає: мовчки записати порожнечу означало б
 * загубити день показів назавжди — повторно цей звіт Google не віддасть.
 */
export function parseReachCsv(text: string): ReachRow[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length === 0) return [];

  const head = lines[0]!.split(",").map(cell);
  const at = (name: string) => head.indexOf(name);
  const cols = {
    day: at("date"),
    video: at("video_id"),
    impressions: at("video_thumbnail_impressions"),
    ctr: at("video_thumbnail_impressions_ctr"),
  };
  if (Object.values(cols).some((i) => i < 0)) {
    throw new Error(`у звіті про покази немає потрібних колонок: ${head.join(", ")}`);
  }

  // Той самий день того самого відео — один рядок, навіть якщо Google розбив його на кілька.
  const merged = new Map<string, { day: string; videoId: string; impressions: number; clicks: number }>();
  for (const line of lines.slice(1)) {
    const cells = line.split(",");
    const videoId = cell(cells[cols.video]);
    if (!videoId) continue;

    const day = dayOf(cell(cells[cols.day]));
    const impressions = Number(cell(cells[cols.impressions])) || 0;
    let ctr = Number(cell(cells[cols.ctr])) || 0;
    if (ctr > 1) ctr /= 100;

    const key = `${videoId}|${day}`;
    const known = merged.get(key) ?? { day, videoId, impressions: 0, clicks: 0 };
    known.impressions += impressions;
    known.clicks += impressions * ctr;
    merged.set(key, known);
  }

  return [...merged.values()].map((r) => ({
    day: r.day,
    videoId: r.videoId,
    impressions: r.impressions,
    ctr: r.impressions > 0 ? r.clicks / r.impressions : 0,
  }));
}

/**
 * Доба звіту за його початком.
 *
 * Звіт покриває тихоокеанську добу, а початок приходить в UTC — сьома чи
 * восьма ранку, залежно від літнього часу. Середина доби від нього — завжди
 * всередині потрібного дня.
 */
export const reportDay = (startTime: string): string =>
  youtubeDay(Date.parse(startTime) + 12 * 3_600_000);
