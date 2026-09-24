import { googleFetch } from "./request";

/**
 * YouTube Reporting API: щоденні звіти, які Google готує сам.
 *
 * Покази мініатюр і CTR є лише тут — в Analytics API їх немає. Працює це
 * інакше за звичайний запит: спершу заводиться задача на звіт, і далі Google
 * щодоби кладе готовий CSV за минулу добу. Перші — через дві доби після
 * заведення, плюс тридцять днів назад; зберігаються шістдесят днів.
 */

const BASE = "https://youtubereporting.googleapis.com/v1";

/** Звіт, у якому покази й CTR кожного відео за добу. */
export const REACH_REPORT = "channel_reach_basic_a1";

export type ReportingJob = { id: string; reportTypeId: string; name?: string; createTime?: string };

export type ReportFile = {
  id: string;
  jobId: string;
  startTime: string;
  endTime: string;
  createTime: string;
  downloadUrl: string;
};

export async function listJobs(channelId: string): Promise<ReportingJob[]> {
  const out: ReportingJob[] = [];
  let page: string | undefined;
  do {
    const url = `${BASE}/jobs${page ? `?pageToken=${encodeURIComponent(page)}` : ""}`;
    const body = (await (await googleFetch(channelId, url)).json()) as {
      jobs?: ReportingJob[];
      nextPageToken?: string;
    };
    out.push(...(body.jobs ?? []));
    page = body.nextPageToken;
  } while (page);
  return out;
}

export async function createJob(channelId: string, reportTypeId: string, name: string): Promise<ReportingJob> {
  const res = await googleFetch(channelId, `${BASE}/jobs`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ reportTypeId, name }),
  });
  return (await res.json()) as ReportingJob;
}

/**
 * Звіти задачі, створені після мітки.
 *
 * Мітка — `createTime` останнього забраного: так кожен звіт береться рівно
 * раз, а перераховані Google звіти за старі дні (він так робить, коли
 * уточнює числа) приходять як нові й перезаписують день.
 */
export async function listReports(
  channelId: string,
  jobId: string,
  createdAfter?: string | null,
): Promise<ReportFile[]> {
  const out: ReportFile[] = [];
  let page: string | undefined;
  do {
    const params = new URLSearchParams();
    if (createdAfter) params.set("createdAfter", createdAfter);
    if (page) params.set("pageToken", page);
    const query = params.size ? `?${params}` : "";
    const body = (await (
      await googleFetch(channelId, `${BASE}/jobs/${encodeURIComponent(jobId)}/reports${query}`)
    ).json()) as { reports?: ReportFile[]; nextPageToken?: string };
    out.push(...(body.reports ?? []));
    page = body.nextPageToken;
  } while (page);
  return out;
}

/** CSV звіту. Стиснення Google вмикає сам, `fetch` його сам і розпаковує. */
export async function downloadReport(channelId: string, url: string): Promise<string> {
  const res = await googleFetch(channelId, url, { headers: { "accept-encoding": "gzip" } });
  return res.text();
}
