import { Injectable } from "@nestjs/common";
import { ReachReport } from "../../domain/reach";
import { ChannelAnalyticsRepository } from "../../infrastructure/channel/channel-analytics.repository";
import { GoogleFailure } from "../../infrastructure/google/google-failure";
import { YouTubeReportingApi } from "../../infrastructure/google/youtube-reporting.api";

/**
 * Покази й CTR: завести щоденний звіт, якщо його ще немає, і забрати нові.
 * Доба замінюється цілком: перерахований Google звіт за той самий день правильніший.
 */
@Injectable()
export class ReachPuller {
  constructor(
    private readonly reporting: YouTubeReportingApi,
    private readonly analytics: ChannelAnalyticsRepository,
  ) {}

  async pull(channelId: string, progress: (text: string) => void): Promise<void> {
    const sync = this.analytics.syncOf(channelId);
    const job = sync?.reachJob ?? (await this.createJob(channelId));

    let reports;
    try {
      reports = await this.reporting.listReports(channelId, job, sync?.reachAfter);
    } catch (error) {
      // Задачу прибрали з боку Google — наступного разу заведемо нову.
      if (error instanceof GoogleFailure && error.kind === "missing") {
        this.analytics.patchSync(channelId, { reachJob: null, reachJobAt: null, reachAfter: null });
      }
      throw error;
    }

    const after = sync?.reachAfter ? Date.parse(sync.reachAfter) : 0;
    const fresh = reports
      .filter((r) => Date.parse(r.createTime) > after)
      .sort((a, b) => Date.parse(a.createTime) - Date.parse(b.createTime));

    let from = sync?.reachFrom ?? null;
    let to = sync?.reachTo ?? null;
    for (const [i, report] of fresh.entries()) {
      progress(`покази й CTR: звіт ${i + 1} з ${fresh.length}`);
      // Доба — за самим звітом, а не за датою в рядках: звіт покриває рівно одну добу.
      const day = ReachReport.dayOf(report.startTime);
      const rows = ReachReport.parseCsv(await this.reporting.download(channelId, report.downloadUrl));
      this.analytics.replaceReachDay(
        channelId,
        day,
        rows.map(({ videoId, impressions, ctr }) => ({ videoId, impressions, ctr })),
      );
      from = !from || day < from ? day : from;
      to = !to || day > to ? day : to;
      this.analytics.patchSync(channelId, { reachAfter: report.createTime, reachFrom: from, reachTo: to });
    }
  }

  private async createJob(channelId: string): Promise<string> {
    const known = (await this.reporting.listJobs(channelId)).find((j) => j.reportTypeId === YouTubeReportingApi.REACH_REPORT);
    const made =
      known ??
      (await this.reporting.createJob(channelId, YouTubeReportingApi.REACH_REPORT, "yt-content-builder: покази й CTR"));
    this.analytics.patchSync(channelId, { reachJob: made.id, reachJobAt: Date.parse(made.createTime ?? "") || Date.now() });
    return made.id;
  }
}
