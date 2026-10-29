import { Injectable, Logger } from "@nestjs/common";
import type { YouTubeChannel } from "@ycb/contracts";
import { ChannelCatalog } from "../../../publishing/public-api";
import { GoogleFailureKinds } from "../../domain/failure";
import { ChannelAnalyticsRepository } from "../../infrastructure/channel/channel-analytics.repository";
import { GoogleFailure } from "../../infrastructure/google/google-failure";
import { ChannelAnalyticsPuller } from "./channel-analytics.puller";
import { ReachPuller } from "./reach.puller";
import { RevenuePuller } from "./revenue.puller";

export type DeepRun = { startedAt: number; progress: string | null };

/** Google рахує аналітику раз на добу — двічі на добу з запасом. */
const EVERY_MS = 12 * 3_600_000;

type Source = "analytics" | "reach" | "revenue";

/**
 * Аналітика вглиб: забрати з Google усе й покласти до себе, щоб сторінка
 * рахувала без мережі. Покази й дохід — окремими долями: відмова Reporting API
 * чи грошового звіту не зриває решту.
 */
@Injectable()
export class DeepSyncService {
  private readonly logger = new Logger("Analytics");
  private readonly runs = new Map<string, DeepRun>();

  constructor(
    private readonly analytics: ChannelAnalyticsRepository,
    private readonly channelPuller: ChannelAnalyticsPuller,
    private readonly reachPuller: ReachPuller,
    private readonly revenuePuller: RevenuePuller,
    private readonly channels: ChannelCatalog,
  ) {}

  run(channelId: string): DeepRun | null {
    return this.runs.get(channelId) ?? null;
  }

  /** Ніколи не пробували або минуло пів доби. */
  isDue(channelId: string, now = Date.now()): boolean {
    const attempt = this.analytics.syncOf(channelId)?.attemptAt;
    return !attempt || now - attempt >= EVERY_MS;
  }

  /** `false` — не почалось: уже йде, канал не на ходу або згода без аналітики. */
  start(channel: YouTubeChannel | null): boolean {
    if (!channel || channel.state !== "ok" || !channel.canAnalyze || this.runs.has(channel.id)) return false;
    void this.sync(channel.id);
    return true;
  }

  /** Не кидає: причина відмови записується в стан каналу, і її показує сторінка. */
  async sync(channelId: string): Promise<void> {
    if (this.runs.has(channelId)) return;

    const channel = (await this.channels.status()).channels.find((c) => c.id === channelId);
    if (!channel || channel.state !== "ok") return;
    if (!channel.canAnalyze) {
      this.analytics.patchSync(channelId, { needs: "consent", problem: null, enableUrl: null });
      return;
    }

    const run: DeepRun = { startedAt: Date.now(), progress: "канал за днями" };
    const progress = (text: string) => {
      run.progress = text;
    };
    this.runs.set(channelId, run);
    this.analytics.patchSync(channelId, { attemptAt: Date.now() });

    try {
      try {
        await this.channelPuller.pull(channelId, progress);
        this.analytics.patchSync(channelId, { syncedAt: Date.now(), problem: null, needs: null, enableUrl: null });
      } catch (error) {
        this.remember(channelId, error, "analytics");
      }

      // Без грошового скоупу Google відмовить на будь-який звіт із доходом — і питати нема чого.
      if (!channel.canSeeRevenue) {
        this.analytics.patchSync(channelId, { revenueNeeds: "consent", revenueProblem: null });
      } else {
        try {
          progress("дохід");
          await this.revenuePuller.pull(channelId, progress);
          this.analytics.patchSync(channelId, { revenueProblem: null, revenueNeeds: null });
        } catch (error) {
          this.remember(channelId, error, "revenue");
        }
      }

      try {
        progress("покази й CTR");
        await this.reachPuller.pull(channelId, progress);
        this.analytics.patchSync(channelId, { reachProblem: null, reachNeeds: null, reachEnableUrl: null });
      } catch (error) {
        this.remember(channelId, error, "reach");
      }
    } finally {
      this.runs.delete(channelId);
    }
  }

  /** Відомі причини людина бачить на сторінці; у журнал — лише несподіване. */
  private remember(channelId: string, error: unknown, source: Source): void {
    const service = source === "reach" ? "YouTube Reporting API" : "YouTube Analytics API";
    let problem: string;
    let needs: string | null = null;
    let enableUrl: string | null = null;

    if (source === "revenue" && error instanceof GoogleFailure && GoogleFailureKinds.notPartner(error.status, error.kind)) {
      // Не збій, а відповідь: грошей цьому каналу Google не віддає.
      this.analytics.patchSync(channelId, {
        revenueProblem: "Google не віддає доходу каналу — його немає в Партнерській програмі або монетизацію ще не ввімкнено",
        revenueNeeds: "partner",
      });
      return;
    }

    if (error instanceof GoogleFailure) {
      problem =
        source === "revenue" && error.kind === "consent"
          ? "згода каналу не дає бачити дохід — перепідключіть канал"
          : GoogleFailureKinds.describe(error.kind, service, error.message);
      if (error.kind === "api" || error.kind === "consent") needs = error.kind;
      if (error.kind === "api") enableUrl = error.enableUrl;
      if (error.kind === "other") this.logger.warn(`${service}, канал ${channelId}: ${error.message}`);
    } else {
      problem = error instanceof Error ? error.message : String(error);
      this.logger.warn(`${service}, канал ${channelId}: ${problem}`);
    }

    if (source === "analytics") this.analytics.patchSync(channelId, { problem, needs, enableUrl });
    else if (source === "reach") {
      this.analytics.patchSync(channelId, { reachProblem: problem, reachNeeds: needs, reachEnableUrl: enableUrl });
    } else this.analytics.patchSync(channelId, { revenueProblem: problem, revenueNeeds: needs });
  }
}
