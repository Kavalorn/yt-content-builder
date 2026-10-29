import { Injectable } from "@nestjs/common";
import type { AnalyticsAccess, AnalyticsDeep, YouTubeChannel } from "@ycb/contracts";
import { ChannelAnalyticsRepository, type SyncRow } from "../infrastructure/channel/channel-analytics.repository";
import { DeepSyncService } from "./deep-sync/deep-sync.service";

/** Скільки Google готує перший звіт про покази після заведення задачі. */
const FIRST_REPORT_MS = 48 * 3_600_000;

type Access = { state: AnalyticsAccess; note: string | null; enableUrl: string | null };

/**
 * Що з аналітикою каналу — словами й станом. Причин порожнечі п'ять, і
 * кожна лікується своєю дією: сторінка має назвати саме ту, що зараз.
 */
@Injectable()
export class DeepStatusService {
  constructor(
    private readonly analytics: ChannelAnalyticsRepository,
    private readonly deepSync: DeepSyncService,
  ) {}

  of(channel: YouTubeChannel | null, now = Date.now()): AnalyticsDeep {
    const id = channel?.id ?? null;
    const sync = id ? this.analytics.syncOf(id) : null;
    const run = id ? this.deepSync.run(id) : null;
    const { first, last } = id ? this.analytics.channelStatsBounds(id) : { first: null, last: null };

    const access = DeepStatusService.access(channel, sync, last !== null, run !== null);
    return {
      ...access,
      running: run !== null,
      progress: run?.progress ?? null,
      at: sync?.syncedAt ?? null,
      through: last,
      since: first,
      reach: DeepStatusService.reach(access.state, sync, now),
      revenue: DeepStatusService.revenue(access.state, channel, sync),
    };
  }

  /** Зібране раніше видно й тоді, коли Google більше не дає нового: тому межі — завжди. */
  private static revenue(
    state: AnalyticsAccess,
    channel: YouTubeChannel | null,
    sync: SyncRow | null,
  ): AnalyticsDeep["revenue"] {
    const cover = { since: sync?.revenueFrom ?? null, through: sync?.revenueTo ?? null };
    const say = (revenue: AnalyticsDeep["revenue"]["state"], note: string | null = null) => ({
      state: revenue,
      note,
      ...cover,
    });

    if (state === "off" || state === "api") return say("off");
    if (state === "consent" || !channel?.canSeeRevenue || sync?.revenueNeeds === "consent") {
      return say("consent", "згоду каналу видано без доступу до доходу — потрібна нова");
    }
    if (sync?.revenueNeeds === "partner") return say("partner", sync.revenueProblem);
    if (sync?.revenueProblem) return say("error", sync.revenueProblem);
    if (!cover.through) return say("waiting", "дохід ще не забирали — забереться з наступним оновленням");
    return say("ok");
  }

  private static access(channel: YouTubeChannel | null, sync: SyncRow | null, has: boolean, running: boolean): Access {
    const say = (state: AnalyticsAccess, note: string | null, enableUrl: string | null = null) => ({
      state,
      note,
      enableUrl,
    });

    if (!channel) return say("off", "канал не підключено");
    if (channel.state === "off") {
      return say("off", has ? "канал від'єднано — видно те, що встигли забрати" : "канал від'єднано");
    }
    if (channel.state === "broken") return say("off", channel.problem ?? "Google більше не приймає згоду каналу");
    if (!channel.canAnalyze) {
      return say("consent", "згоду каналу видано без доступу до YouTube Analytics — потрібна нова");
    }
    if (sync?.needs === "consent") return say("consent", sync.problem);
    if (sync?.needs === "api") return say("api", sync.problem, sync.enableUrl);

    if (!has) {
      if (running) return say("waiting", "забираю історію каналу з Google");
      if (sync?.problem) return say("error", sync.problem);
      return say("waiting", sync?.syncedAt ? "у Google ще немає чисел за жоден день" : "історію каналу ще не забирали");
    }
    if (sync?.problem) return say("error", sync.problem);
    return say("ok", null);
  }

  private static reach(state: AnalyticsAccess, sync: SyncRow | null, now: number): AnalyticsDeep["reach"] {
    const cover = { since: sync?.reachFrom ?? null, through: sync?.reachTo ?? null };
    const none = { note: null, enableUrl: null, expectedAt: null, ...cover };

    if (state === "off" || state === "consent") return { state, ...none };
    if (sync?.reachNeeds === "api") {
      return { ...none, state: "api", note: sync.reachProblem, enableUrl: sync.reachEnableUrl };
    }
    if (sync?.reachNeeds === "consent") return { ...none, state: "consent", note: sync.reachProblem };

    if (!cover.through) {
      if (sync?.reachProblem) return { ...none, state: "error", note: sync.reachProblem };
      const expectedAt = sync?.reachJobAt ? sync.reachJobAt + FIRST_REPORT_MS : null;
      const note = !expectedAt
        ? "звіт про покази ще не замовлено — замовиться з наступним оновленням"
        : now < expectedAt
          ? "Google готує перший звіт про покази — це до двох діб після підключення"
          : "Google ще не віддав звіт про покази — буває, що до трьох діб";
      return { ...none, state: "waiting", note, expectedAt };
    }
    if (sync?.reachProblem) return { ...none, state: "error", note: sync.reachProblem };
    return { ...none, state: "ok" };
  }
}
