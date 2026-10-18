import { Injectable } from "@nestjs/common";
import type { StoryDigest, StoryFit, StorySummary, StorySummaryError } from "@ycb/contracts";
import { NewsSummaryRules, type AccessKind, type ChannelProfile } from "../../../domain/news/summary";
import { NewsRepository, type StoryRow } from "../../../infrastructure/news/news.repository";
import {
  NewsSummaryRepository,
  type FitRow,
  type SummaryRow,
} from "../../../infrastructure/news/news-summary.repository";
import { ChannelProfileService } from "../../channel-profile.service";
import { ResearchError } from "../../research.error";
import { TextModelService } from "../../text-model/text-model.service";
import { StoryDigests } from "./story-digests";
import { StoryTextGatherer } from "./story-text.gatherer";
import { SummaryModelService, type UsableModel } from "./summary-model.service";
import { TurnQueue } from "./turn-queue";

/** Кожен виклик Claude — окремий процес: десять кнопок підряд не піднімуть десять процесів. */
const PARALLEL = 2;
const NO_FIT = "модель не дала оцінки — «заново» спробує ще раз";
/** Чого з оцінок модель не дала — словами, як воно стоїть у «не дала …». */
const missingNote = (missing: string[]) => `модель не дала ${missing.join(" й ")} — «заново» спробує ще раз`;

type Score = { score: number; why: string };

type Access = { kind: AccessKind; how: string };

type Channel = { owner: string; profile: ChannelProfile | null; note: string | null };

/**
 * Короткий зміст новини й те, наскільки вона пасує каналу. Зміст спільний для
 * всіх наших каналів, оцінка — своя: готовий зміст для іншого каналу лише
 * оцінюється, статтю вдруге не читаємо.
 *
 * Невдала спроба лишає по собі помилку — у каналу, зі стрічки якого просили,
 * — і вона лежить, доки наступна спроба не вдасться: її видно й після того,
 * як рядок стрічки зник з екрана.
 */
@Injectable()
export class StorySummaryService {
  private readonly queue = new TurnQueue(PARALLEL);
  /** Друга кнопка чекає на першу, а не кличе модель ще раз. */
  private readonly running = new Map<string, Promise<StoryDigest>>();

  constructor(
    private readonly news: NewsRepository,
    private readonly summaries: NewsSummaryRepository,
    private readonly model: SummaryModelService,
    private readonly models: TextModelService,
    private readonly texts: StoryTextGatherer,
    private readonly profiles: ChannelProfileService,
  ) {}

  summariesOf(storyIds: string[]): Map<string, StorySummary> {
    return new Map(this.summaries.summaries(storyIds).map((row) => [row.storyId, StoryDigests.summary(row)]));
  }

  errorsOf(owner: string, storyIds: string[]): Map<string, StorySummaryError> {
    return new Map(this.summaries.errors(owner, storyIds).map((row) => [row.storyId, { message: row.message, at: row.at }]));
  }

  /** Чи є в каналу з чим звіряти новину. */
  rateable(owner: string): boolean {
    return this.profiles.profile(owner).profile !== null;
  }

  /** Числа оцінок каналу з нинішньою нішею — усі, скільки їх є. */
  fitScores(owner: string): Map<string, number> {
    const { profile } = this.profiles.profile(owner);
    if (!profile) return new Map();
    const rows = this.summaries.fitScores(owner, NewsSummaryRules.profileKey(profile));
    return new Map(rows.map((row) => [row.storyId, row.score]));
  }

  /** Лише оцінки з нинішньою нішею каналу. */
  fitsOf(owner: string, storyIds: string[]): Map<string, StoryFit> {
    const { profile } = this.profiles.profile(owner);
    if (!profile) return new Map();
    const rows = this.summaries.fits(owner, storyIds, NewsSummaryRules.profileKey(profile));
    return new Map(rows.map((row) => [row.storyId, StoryDigests.fit(row)]));
  }

  /** Готове — одразу, бракує — скласти. `force` — скласти заново і зміст, і оцінку. */
  summarize(id: string, opts: { owner?: string; force?: boolean } = {}): Promise<StoryDigest> {
    const story = this.news.story(id);
    if (!story) return Promise.reject(new ResearchError("новини вже немає — стрічка її прибрала", 404));

    const owner = opts.owner ?? "";
    const channel: Channel = { owner, ...this.profiles.profile(owner) };

    const ready = opts.force ? null : this.readyDigest(id, channel);
    if (ready) {
      this.summaries.clearError(owner, id);
      return Promise.resolve(ready);
    }

    const key = `${owner}\n${id}`;
    const pending = this.running.get(key);
    if (pending) return pending;

    const job = this.queue
      .run(() => {
        // Зміст міг з'явитись, поки кнопка чекала черги.
        const summary = opts.force ? null : this.summaries.summary(id);
        return summary ? this.rate(story, summary, channel) : this.compose(story, channel);
      })
      .then(
        (digest) => {
          this.summaries.clearError(owner, id);
          return digest;
        },
        (error: unknown) => {
          this.keepError(owner, id, error);
          throw error;
        },
      )
      .finally(() => this.running.delete(key));
    this.running.set(key, job);
    return job;
  }

  /** Поки модель думала, стрічка могла новину прибрати — тоді й помилці ніде лежати. */
  private keepError(owner: string, storyId: string, error: unknown): void {
    if (!this.news.story(storyId)) return;
    const message = error instanceof Error ? error.message : String(error);
    this.summaries.saveError({ owner, storyId, message, at: Date.now() });
  }

  private readyDigest(id: string, channel: Channel): StoryDigest | null {
    const ready = this.summaries.summary(id);
    if (!ready) return null;
    const fit = channel.profile ? this.summaries.fit(channel.owner, id, NewsSummaryRules.profileKey(channel.profile)) : null;
    if (!fit && channel.profile) return null;
    // Оцінено ще до вірусності чи доступності — дорахувати коротким викликом, зміст лишається.
    if (fit && (fit.viral === null || fit.access === null)) return null;
    return { summary: StoryDigests.summary(ready), fit: fit ? StoryDigests.fit(fit) : null, fitNote: fit ? null : channel.note };
  }

  /** Стаття — у зміст і, якщо є під що, в оцінки. Одним викликом моделі. */
  private async compose(story: StoryRow, channel: Channel): Promise<StoryDigest> {
    const usable = await this.model.usable();
    const article = await this.texts.gather(story);

    const prompt = NewsSummaryRules.summaryPrompt(
      {
        title: story.title,
        source: this.news.source(story.sourceId)?.title ?? story.sourceId,
        url: article.url,
        kind: article.kind,
        text: article.text,
        attention: NewsSummaryRules.attention(story, Date.now()),
      },
      channel.profile,
    );
    const res = await this.models.ask(prompt, "news-summary", usable.choice);

    const body = NewsSummaryRules.withoutScores(res.result);
    if (!NewsSummaryRules.parseSummary(body)) {
      throw new ResearchError("модель відповіла порожнім — спробуйте ще раз або іншою моделлю", 502);
    }

    const row: SummaryRow = {
      storyId: story.id,
      text: body,
      basis: article.kind === "thread" ? "discussion" : "article",
      sourceUrl: article.url,
      provider: usable.choice.provider,
      model: usable.choice.model,
      modelTitle: usable.known?.title ?? usable.choice.model,
      costUsd: res.costUsd,
      createdAt: Date.now(),
    };
    // Поки модель думала, стрічка могла новину прибрати.
    if (this.news.story(story.id)) this.summaries.saveSummary(row);

    if (!channel.profile) return { summary: StoryDigests.summary(row), fit: null, fitNote: channel.note };
    return { summary: StoryDigests.summary(row), ...this.scores(story, channel, res.result, usable) };
  }

  /** Лише оцінки готового змісту — коротким викликом. */
  private async rate(story: StoryRow, ready: SummaryRow, channel: Channel): Promise<StoryDigest> {
    const summary = StoryDigests.summary(ready);
    const usable = await this.model.usable();
    const prompt = NewsSummaryRules.fitPrompt(
      {
        title: story.title,
        gist: summary.gist,
        points: summary.points,
        attention: NewsSummaryRules.attention(story, Date.now()),
      },
      channel.profile!,
    );
    const res = await this.models.ask(prompt, "news-fit", usable.choice);
    return { summary, ...this.scores(story, channel, res.result, usable) };
  }

  /**
   * Усі оцінки з відповіді — у базу. Вірусність і доступність без оцінки під
   * канал не лежать: їм ніде.
   */
  private scores(story: StoryRow, channel: Channel, raw: string, usable: UsableModel): Pick<StoryDigest, "fit" | "fitNote"> {
    const fit = NewsSummaryRules.parseFit(raw);
    if (!fit) return { fit: null, fitNote: NO_FIT };
    const viral = NewsSummaryRules.parseViral(raw);
    const access = NewsSummaryRules.parseAccess(raw);
    const missing = [!viral && "вірусності", !access && "доступності"].filter((m): m is string => Boolean(m));
    return {
      fit: this.keepFit(story, channel, fit, viral, access, usable),
      fitNote: missing.length ? missingNote(missing) : null,
    };
  }

  private keepFit(
    story: StoryRow,
    channel: Channel,
    fit: Score,
    viral: Score | null,
    access: Access | null,
    usable: UsableModel,
  ): StoryFit {
    const row: FitRow = {
      owner: channel.owner,
      storyId: story.id,
      score: fit.score,
      why: fit.why,
      viral: viral?.score ?? null,
      viralWhy: viral?.why ?? null,
      access: access?.kind ?? null,
      accessHow: access?.how ?? null,
      profile: NewsSummaryRules.profileKey(channel.profile!),
      model: usable.choice.model,
      modelTitle: usable.known?.title ?? usable.choice.model,
      createdAt: Date.now(),
    };
    if (this.news.story(story.id)) this.summaries.saveFit(row);
    return StoryDigests.fit(row);
  }
}
