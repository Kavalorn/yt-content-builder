import { Injectable } from "@nestjs/common";
import { PEOPLE_SWEEP_MINUTES, type PeopleSweepResult } from "@ycb/contracts";
import { SettingsService } from "../../../settings/public-api";
import { PeoplePlatforms } from "../../infrastructure/people/people-platforms";
import { PeopleReadError } from "../../infrastructure/people/people-read.error";
import { PeopleRepository, type FollowedAccount } from "../../infrastructure/people/people.repository";
import { PeopleConfig } from "./people.config";

/** Два канали стежать за тією самою людиною — автоматичний обхід не читає її двічі. */
const FRESH_READ_MS = 10 * 60_000;
/** Пости людей живуть довше за новини: думка тижневої давності ще привід. */
const KEEP_DAYS = 90;
/** Стільки останніх постів людини лишається й після `KEEP_DAYS` — на них рахується її типовий пост. */
const KEEP_LATEST = 10;
const DAY_MS = 86_400_000;
/** Таймер обходу — свій у кожного каналу, як і список людей. */
const EVERY_KEY = (owner: string) => `people_sweep_minutes:${owner}`;

export type PeopleSweepProgress = { running: boolean; startedAt: number; done: number; total: number; account: string | null };

type Run = { owner: string; startedAt: number; done: number; total: number; account: string | null };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Обхід людей. Профіль без входу віддає п'ять останніх постів, тож ходимо
 * часто: пропуск буде лише в того, хто встигне написати шостий між обходами.
 * Профілі — по одному й з паузою; щойно X каже «забагато», обхід зупиняється.
 */
@Injectable()
export class PeopleSweepService {
  private run: Run | null = null;

  constructor(
    private readonly people: PeopleRepository,
    private readonly platforms: PeoplePlatforms,
    private readonly settings: SettingsService,
  ) {}

  /**
   * Через скільки хвилин обходити людей каналу; 0 — лише кнопкою. Не вибирали
   * (чи в базі щось чуже) — як у конфігу.
   */
  every(owner: string): number {
    const saved = Number(this.settings.get(EVERY_KEY(owner)) ?? NaN);
    return PeopleSweepService.allowed(saved) ? saved : PeopleConfig.sweepMinutes();
  }

  setEvery(owner: string, minutes: unknown): number {
    if (!PeopleSweepService.allowed(minutes)) {
      throw new Error(`таймер обходу — одне з: ${PEOPLE_SWEEP_MINUTES.join(", ")} хв`);
    }
    this.settings.set(EVERY_KEY(owner), String(minutes));
    return minutes;
  }

  private static allowed(value: unknown): value is number {
    return (PEOPLE_SWEEP_MINUTES as readonly unknown[]).includes(value);
  }

  get isRunning(): boolean {
    return this.run !== null;
  }

  progress(owner: string): PeopleSweepProgress {
    const run = this.run?.owner === owner ? this.run : null;
    return {
      running: run !== null,
      startedAt: run?.startedAt ?? 0,
      done: run?.done ?? 0,
      total: run?.total ?? 0,
      account: run?.account ?? null,
    };
  }

  hasWork(owner: string): boolean {
    return this.enabled(owner).length > 0;
  }

  nextAt(owner: string): number | null {
    const minutes = this.every(owner);
    if (minutes <= 0) return null;
    const last = this.people.lastSweep(owner);
    return last ? last.startedAt + minutes * 60_000 : Date.now();
  }

  async sweep(owner: string, reason: "hand" | "auto" = "hand"): Promise<PeopleSweepResult> {
    if (this.run) {
      throw new Error(this.run.owner === owner ? "обхід уже йде" : "зараз обходяться люди іншого каналу — спробуйте за хвилину");
    }
    const accounts = this.enabled(owner);
    if (accounts.length === 0) throw new Error("немає жодної ввімкненої людини");

    const now = Date.now();
    const sweepId = this.people.startSweep(owner, reason, now);
    const run: Run = { owner, startedAt: now, done: 0, total: accounts.length, account: null };
    this.run = run;

    const problems: string[] = [];
    let posts = 0;
    let fresh = 0;
    let read = 0;

    try {
      for (const account of accounts) {
        run.account = `@${account.handle}`;
        if (reason === "auto" && PeopleSweepService.justRead(account, now)) {
          run.done += 1;
          continue;
        }
        if (read++ > 0) await sleep(PeopleConfig.pauseMs());
        try {
          const { posts: items, ...profile } = await this.platforms.read({ platform: "x", handle: account.handle });
          this.people.saveAccount({ id: account.id, platform: account.platform, ...profile, at: Date.now() });
          posts += items.length;
          fresh += this.people.savePosts(account.id, items, now);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          this.people.markAccount(account.id, { error: message, at: Date.now() });
          problems.push(`@${account.handle}: ${message}`);
          if (error instanceof PeopleReadError && error.kind === "limited") break;
        }
        run.done += 1;
      }

      this.people.prunePosts(now - KEEP_DAYS * DAY_MS, KEEP_LATEST);
      this.people.finishSweep(sweepId, {
        accounts: run.done,
        posts,
        fresh,
        error: problems.length ? problems.join("; ").slice(0, 500) : null,
      });
      return { accounts: run.done, posts, fresh, problems };
    } finally {
      this.run = null;
    }
  }

  /** Кнопку натискають, коли хочуть свіже; автоматичний обхід бере прочитане для іншого каналу. */
  private static justRead(account: FollowedAccount, now: number): boolean {
    return account.checkedAt !== null && now - account.checkedAt < FRESH_READ_MS && !account.error;
  }

  /** Лише ті, кого вміємо читати: поки це X. */
  private enabled(owner: string): FollowedAccount[] {
    return this.people.followedAccounts(owner).filter((a) => a.enabled === 1 && a.platform === "x");
  }
}
