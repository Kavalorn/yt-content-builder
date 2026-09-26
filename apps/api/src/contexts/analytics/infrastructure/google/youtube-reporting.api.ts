import { Injectable } from "@nestjs/common";
import { GoogleApiClient } from "./google-api.client";

const BASE = "https://youtubereporting.googleapis.com/v1";

export type ReportingJob = { id: string; reportTypeId: string; name?: string; createTime?: string };

export type ReportFile = {
  id: string;
  jobId: string;
  startTime: string;
  endTime: string;
  createTime: string;
  downloadUrl: string;
};

/**
 * YouTube Reporting API: щоденні звіти, які Google готує сам. Покази й CTR є
 * лише тут. Спершу заводиться задача на звіт, далі Google щодоби кладе CSV.
 */
@Injectable()
export class YouTubeReportingApi {
  /** Звіт із показами й CTR кожного відео за добу. */
  static readonly REACH_REPORT = "channel_reach_basic_a1";

  constructor(private readonly google: GoogleApiClient) {}

  async listJobs(channelId: string): Promise<ReportingJob[]> {
    const out: ReportingJob[] = [];
    let page: string | undefined;
    do {
      const url = `${BASE}/jobs${page ? `?pageToken=${encodeURIComponent(page)}` : ""}`;
      const body = (await (await this.google.fetch(channelId, url)).json()) as { jobs?: ReportingJob[]; nextPageToken?: string };
      out.push(...(body.jobs ?? []));
      page = body.nextPageToken;
    } while (page);
    return out;
  }

  async createJob(channelId: string, reportTypeId: string, name: string): Promise<ReportingJob> {
    const res = await this.google.fetch(channelId, `${BASE}/jobs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reportTypeId, name }),
    });
    return (await res.json()) as ReportingJob;
  }

  /**
   * Звіти, створені після мітки `createTime` останнього забраного: кожен
   * береться рівно раз, а перераховані Google звіти приходять як нові.
   */
  async listReports(channelId: string, jobId: string, createdAfter?: string | null): Promise<ReportFile[]> {
    const out: ReportFile[] = [];
    let page: string | undefined;
    do {
      const params = new URLSearchParams();
      if (createdAfter) params.set("createdAfter", createdAfter);
      if (page) params.set("pageToken", page);
      const query = params.size ? `?${params}` : "";
      const res = await this.google.fetch(channelId, `${BASE}/jobs/${encodeURIComponent(jobId)}/reports${query}`);
      const body = (await res.json()) as { reports?: ReportFile[]; nextPageToken?: string };
      out.push(...(body.reports ?? []));
      page = body.nextPageToken;
    } while (page);
    return out;
  }

  /** Стиснення Google вмикає сам, `fetch` сам і розпаковує. */
  async download(channelId: string, url: string): Promise<string> {
    return (await this.google.fetch(channelId, url, { headers: { "accept-encoding": "gzip" } })).text();
  }
}
