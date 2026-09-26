import { AnalyticsDays } from "./days";

/** Звіт про покази: CSV від Reporting API. */

export type ReachRow = { day: string; videoId: string; impressions: number; ctr: number };

/** `20260920` → `2026-09-20`. Інші формати лишаються як є. */
function dayOf(raw: string): string {
  const match = /^(\d{4})(\d{2})(\d{2})$/.exec(raw);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : raw;
}

const cell = (raw: string | undefined): string => (raw ?? "").trim().replace(/^"|"$/g, "");

export class ReachReport {
  /** Рядки звіту. */
  static parseCsv(text: string): ReachRow[] {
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

  /** Доба звіту за його початком. */
  static dayOf(startTime: string): string {
    return AnalyticsDays.ofYoutube(Date.parse(startTime) + 12 * 3_600_000);
  }
}
