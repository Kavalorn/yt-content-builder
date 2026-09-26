import { Injectable } from "@nestjs/common";
import type { AbTest } from "@ycb/contracts";
import { exists } from "../../../../platform/files";
import { AbTestRules } from "../../domain/ab-test";
import { AbTestRepository, type AbTestRow, type AbThumbRow } from "../../infrastructure/persistence/ab-test.repository";
import { YouTubeUrls } from "../../infrastructure/youtube/youtube-urls";
import { AbTestError } from "./ab-test.error";
import { AbTestLooks } from "./ab-test.looks";

/** Варіант: картинка й назва під нею. Порожня назва — «як у A». */
export type AbVariant = { thumb: string; title: string };

export type AbTestInput = {
  jobId: string;
  videoId: string;
  channelId: string;
  /** Той, з яким відео вийшло, перший; далі B і C. */
  variants: AbVariant[];
  signal?: AbortSignal;
};

/**
 * A/B-тест назви й мініатюри. Сам тест іде в Studio — API для нього немає;
 * тут усе навколо: набір у мить публікації, позначка «запущено» від людини й
 * підсумок через два тижні.
 */
@Injectable()
export class AbTestService {
  constructor(
    private readonly tests: AbTestRepository,
    private readonly looks: AbTestLooks,
  ) {}

  of(videoId: string): AbTest | null {
    const row = this.tests.get(videoId);
    return row ? AbTestService.view(row) : null;
  }

  /** Історія того, що перемагає на каналі, — найсвіжіші перші. */
  list(): AbTest[] {
    return this.tests.list().map(AbTestService.view);
  }

  /** Без другої мініатюри набору немає; варіант без файлу йде геть разом із назвою. */
  async create(input: AbTestInput): Promise<AbTest | null> {
    const present = await AbTestService.present(input.variants);
    if (present.length < 2) return null;

    const titles = AbTestRules.variantTitles(
      present[0]!.title,
      present.slice(1).map((v) => v.title),
      present.length,
    );
    const thumbs: AbThumbRow[] = [];
    for (const [i, variant] of present.entries()) {
      const file = await this.looks.snapshot(variant.thumb, input.videoId, AbTestRules.LETTERS[i]!, input.signal);
      thumbs.push({ path: file, print: await this.looks.printOf(file, input.signal) });
    }

    const row: AbTestRow = {
      videoId: input.videoId,
      jobId: input.jobId,
      channelId: input.channelId,
      createdAt: Date.now(),
      thumbs,
      titles,
      launchedAt: null,
      checkedAt: null,
      problem: null,
      decidedAt: null,
      keptThumb: null,
      keptTitle: null,
    };
    this.tests.save(row);
    return AbTestService.view(row);
  }

  /** Лише слово людини: без нього через два тижні записалось би «лишилась A» про тест, якого не було. */
  launch(videoId: string): AbTest {
    const row = this.known(videoId);
    if (row.decidedAt) throw new AbTestError("підсумок уже записано — спершу скиньте його", 409);
    this.tests.patch(videoId, { launchedAt: Date.now(), problem: null });
    return this.of(videoId)!;
  }

  reset(videoId: string): AbTest {
    this.known(videoId);
    this.tests.patch(videoId, {
      launchedAt: null,
      checkedAt: null,
      problem: null,
      decidedAt: null,
      keptThumb: null,
      keptTitle: null,
    });
    return this.of(videoId)!;
  }

  /**
   * Набір правлять і після вивантаження: у Studio його все одно переносять
   * руками. Підсумок, якщо вже є, лишається за своїм номером варіанта.
   */
  retitle(videoId: string, titles: unknown): AbTest {
    const row = this.known(videoId);
    if (!Array.isArray(titles) || titles.some((t) => typeof t !== "string")) {
      throw new AbTestError("назви — список рядків");
    }
    const next = AbTestRules.retitled(titles as string[], row.thumbs.length);
    if (typeof next === "string") throw new AbTestError(next);
    this.tests.patch(videoId, {
      titles: next,
      ...(!AbTestRules.titlesTested(next) && { keptTitle: null }),
    });
    return this.of(videoId)!;
  }

  /** Варіанти міняються місцями цілими; підсумок переїжджає разом із ними. */
  swap(videoId: string, from: unknown, to: unknown): AbTest {
    const row = this.known(videoId);
    const valid = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < row.thumbs.length;
    if (!valid(from) || !valid(to) || from === to) throw new AbTestError("немає таких двох варіантів у наборі");
    this.tests.patch(videoId, {
      thumbs: AbTestRules.swapped(row.thumbs, from, to),
      titles: AbTestRules.swappedTitles(row.titles, from, to),
      keptThumb: AbTestRules.swappedIndex(row.keptThumb, from, to),
      keptTitle: AbTestRules.swappedIndex(row.keptTitle, from, to),
    });
    return this.of(videoId)!;
  }

  /** Кнопкою — коли Studio вже показав результат. Кидає: причину людина має побачити. */
  async settleNow(videoId: string, signal?: AbortSignal): Promise<AbTest> {
    const row = this.known(videoId);
    if (row.launchedAt === null) throw new AbTestError("тест ще не запущено", 409);
    await this.settle(row, signal);
    return this.of(videoId)!;
  }

  /** Невдача лишається в рядку — панель покаже чому. */
  async settle(row: AbTestRow, signal?: AbortSignal): Promise<void> {
    const now = Date.now();
    try {
      const seen = await this.looks.observe(row, signal);
      this.tests.patch(row.videoId, {
        checkedAt: now,
        problem: null,
        decidedAt: now,
        ...AbTestRules.verdictOf(seen, row.titles),
      });
    } catch (error) {
      this.tests.patch(row.videoId, { checkedAt: now, problem: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  private known(videoId: string): AbTestRow {
    const row = this.tests.get(videoId);
    if (!row) throw new AbTestError("для цього відео набору A/B-тесту немає", 404);
    return row;
  }

  private static async present(variants: AbVariant[]): Promise<AbVariant[]> {
    const present: AbVariant[] = [];
    for (const variant of variants) {
      if (present.length === AbTestRules.MAX_VARIANTS) break;
      if (present.some((v) => v.thumb === variant.thumb)) continue;
      if (await exists(variant.thumb)) present.push(variant);
    }
    return present;
  }

  private static view(row: AbTestRow): AbTest {
    return {
      videoId: row.videoId,
      jobId: row.jobId,
      url: YouTubeUrls.video(row.videoId),
      studioUrl: YouTubeUrls.studio(row.videoId),
      thumbs: row.thumbs.map((t) => t.path),
      titles: row.titles,
      createdAt: row.createdAt,
      launchedAt: row.launchedAt,
      dueAt: row.launchedAt === null ? null : AbTestRules.resultDueAt(row.launchedAt),
      checkedAt: row.checkedAt,
      problem: row.problem,
      decidedAt: row.decidedAt,
      keptThumb: row.keptThumb,
      keptTitle: row.keptTitle,
    };
  }
}
