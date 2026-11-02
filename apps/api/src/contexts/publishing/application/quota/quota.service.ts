import { Injectable } from "@nestjs/common";
import type { QuotaState } from "@ycb/contracts";
import { config } from "../../../../platform/config";
import { SettingsService } from "../../../settings/public-api";
import { QUOTA_COSTS, QUOTA_LABELS, QuotaDay } from "../../domain/quota";
import { QuotaLedger } from "../../infrastructure/persistence/quota-ledger.repository";
import { ProductionGateway } from "../ports/production.gateway";

/** Проєкт може випросити більше — тоді в конфіг. */
const DEFAULT_LIMIT = 10_000;
const ENTRIES_LIMIT = 60;
const HISTORY_DAYS = 7;
const SEEDED_KEY = "youtube_quota_since";
/** Публікація цілком: відео, мініатюра й субтитри — щоб відео не лягло без них через брак квоти. */
const UPLOAD_COST = QUOTA_COSTS["videos.insert"] + QUOTA_COSTS["thumbnails.set"] + QUOTA_COSTS["captions.insert"];

/**
 * Скільки квоти лишилось на сьогодні — за власною книгою витрат, по
 * проєктах Google Cloud. Число — нижня межа: інші користувачі ключа нам не видні.
 */
@Injectable()
export class QuotaService {
  constructor(
    private readonly ledger: QuotaLedger,
    private readonly settings: SettingsService,
    private readonly production: ProductionGateway,
  ) {}

  /** `project` — `null` для спільного проєкту з конфігу. */
  state(project: string | null = null, now: number = Date.now()): QuotaState {
    const day = QuotaDay.of(now);
    // Заявку на більшу квоту подають за проєкт — власний проєкт каналу її не успадковує.
    const limit = project === null ? config.youtube?.dailyQuota || DEFAULT_LIMIT : DEFAULT_LIMIT;
    const spent = this.ledger.spent(project, day);
    const exhausted = this.ledger.exhausted(project, day);
    const left = Math.max(0, limit - spent);

    return {
      project,
      limit,
      spent,
      left,
      day,
      resetAt: QuotaDay.nextReset(now),
      exhausted,
      uploadCost: UPLOAD_COST,
      uploadsLeft: exhausted ? 0 : Math.floor(left / UPLOAD_COST),
      entries: this.ledger.entries(project, day, ENTRIES_LIMIT).map((r) => ({
        id: r.id,
        ts: r.ts,
        op: r.op,
        label: QUOTA_LABELS[r.op] ?? r.op,
        cost: r.cost,
        jobId: r.jobId,
        note: r.note,
      })),
      history: this.ledger.history(project, day, HISTORY_DAYS),
      since: Number(this.settings.get(SEEDED_KEY)) || null,
    };
  }

  canUpload(project: string | null = null): boolean {
    const state = this.state(project);
    return !state.exhausted && state.left >= state.uploadCost;
  }

  /** Фонові витрати не мають права з'їсти місце під вечірню публікацію. */
  affordable(units: number, project: string | null = null, reserve: number = UPLOAD_COST): boolean {
    const state = this.state(project);
    return !state.exhausted && state.left - units >= reserve;
  }

  /**
   * Одноразовий догін сьогоднішніх публікацій, зроблених до появи книги.
   * Транзакцією: обірваний запуск не має лишити ні половини витрат, ні позначки.
   */
  seedSpentToday(): void {
    this.ledger.transaction(() => {
      if (this.settings.get(SEEDED_KEY)) return;
      const today = QuotaDay.of();
      let since = Date.now();

      for (const job of this.production.jobs()) {
        const state = this.production.state(job.id);
        if (!state.publishedAt || QuotaDay.of(state.publishedAt) !== today) continue;
        this.ledger.charge("videos.insert", { jobId: job.id, note: job.title, at: state.publishedAt });
        if (state.publishThumbOk) {
          this.ledger.charge("thumbnails.set", { jobId: job.id, note: job.title, at: state.publishedAt });
        }
        since = Math.min(since, state.publishedAt);
      }
      this.settings.set(SEEDED_KEY, String(since));
    });
  }
}
