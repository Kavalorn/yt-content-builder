import { Injectable } from "@nestjs/common";
import type { PeopleQuote, StoryDigest, StoryFit, StorySummary, StorySummaryError } from "@ycb/contracts";
import { NewsSummaryRules, type ChannelProfile } from "../../domain/news/summary";
import { PostSummary } from "../../domain/people/post-summary";
import { ArticleReader } from "../../infrastructure/news/article.reader";
import {
  PeopleSummaryRepository,
  type PostFitRow,
  type PostSummaryRow,
} from "../../infrastructure/people/people-summary.repository";
import { PeopleRepository, type FeedPostRow } from "../../infrastructure/people/people.repository";
import { ChannelProfileService } from "../channel-profile.service";
import { StoryDigests } from "../news/summary/story-digests";
import { SummaryModelService, type UsableModel } from "../news/summary/summary-model.service";
import { TurnQueue } from "../news/summary/turn-queue";
import { ResearchError } from "../research.error";
import { TextModelService } from "../text-model/text-model.service";

/** Як у змістів новин: кілька кнопок підряд не піднімуть кілька процесів моделі. */
const PARALLEL = 2;
/** Сторінку за посиланням чекаємо недовго: головне — сам пост, без неї зміст однаково буде. */
const PAGE_TIMEOUT_MS = 20_000;

type Channel = { owner: string; profile: ChannelProfile | null; note: string | null };

/**
 * Короткий зміст поста людини й оцінки під канал — кнопкою «коротко», як у
 * новин (`StorySummaryService`): той самий промпт, та сама модель, ті самі
 * три оцінки. Різниця — у тексті: замість статті сам пост, процитований і
 * сторінка, якою автор ділиться (`PostSummary`).
 *
 * Зміст спільний для всіх каналів і пам'ятає текст, з якого складений:
 * відредагований пост — уже інший текст, і кнопка складе новий. Оцінка —
 * своя в кожного каналу. Невдала спроба лежить, доки наступна не вдасться.
 */
@Injectable()
export class PeopleSummaryService {
  private readonly queue = new TurnQueue(PARALLEL);
  /** Друга кнопка чекає на першу, а не кличе модель ще раз. */
  private readonly running = new Map<string, Promise<StoryDigest>>();

  constructor(
    private readonly people: PeopleRepository,
    private readonly summaries: PeopleSummaryRepository,
    private readonly model: SummaryModelService,
    private readonly models: TextModelService,
    private readonly articles: ArticleReader,
    private readonly profiles: ChannelProfileService,
  ) {}

  /** Чи є в каналу з чим звіряти пост. */
  rateable(owner: string): boolean {
    return this.profiles.profile(owner).profile !== null;
  }

  /** Готові змісти сторінки — лише ті, що з нинішнього тексту. */
  summariesOf(posts: { id: string; text: string }[]): Map<string, StorySummary> {
    const texts = new Map(posts.map((p) => [p.id, p.text]));
    return new Map(
      this.summaries
        .summaries(posts.map((p) => p.id))
        .filter((row) => texts.get(row.postId) === row.source)
        .map((row) => [row.postId, PeopleSummaryService.summary(row)]),
    );
  }

  /** Лише оцінки з нинішньою нішею каналу. */
  fitsOf(owner: string, postIds: string[]): Map<string, StoryFit> {
    const { profile } = this.profiles.profile(owner);
    if (!profile) return new Map();
    const rows = this.summaries.fits(owner, postIds, NewsSummaryRules.profileKey(profile));
    return new Map(rows.map((row) => [row.postId, PeopleSummaryService.fit(row)]));
  }

  errorsOf(owner: string, postIds: string[]): Map<string, StorySummaryError> {
    return new Map(this.summaries.errors(owner, postIds).map((row) => [row.postId, { message: row.message, at: row.at }]));
  }

  /** Готове — одразу, бракує — скласти. `force` — скласти заново і зміст, і оцінку. */
  summarize(id: string, opts: { owner?: string; force?: boolean } = {}): Promise<StoryDigest> {
    const post = this.people.post(id);
    if (!post) return Promise.reject(new ResearchError("поста вже немає — стрічка його прибрала", 404));

    const owner = opts.owner ?? "";
    const channel: Channel = { owner, ...this.profiles.profile(owner) };

    const ready = opts.force ? null : this.readyDigest(post, channel);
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
        const summary = opts.force ? null : this.currentSummary(post);
        return summary ? this.rate(post, summary, channel) : this.compose(post, channel);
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

  /** Поки модель думала, обхід міг пост прибрати — тоді й помилці ніде лежати. */
  private keepError(owner: string, postId: string, error: unknown): void {
    if (!this.people.post(postId)) return;
    const message = error instanceof Error ? error.message : String(error);
    this.summaries.saveError({ owner, postId, message, at: Date.now() });
  }

  /** Зміст, складений із нинішнього тексту поста; з іншого — ніби й немає. */
  private currentSummary(post: FeedPostRow): PostSummaryRow | null {
    const row = this.summaries.summary(post.id);
    return row && row.source === post.text ? row : null;
  }

  private readyDigest(post: FeedPostRow, channel: Channel): StoryDigest | null {
    const ready = this.currentSummary(post);
    if (!ready) return null;
    const fit = channel.profile
      ? this.summaries.fit(channel.owner, post.id, NewsSummaryRules.profileKey(channel.profile))
      : null;
    if (!fit && channel.profile) return null;
    if (fit && (fit.viral === null || fit.access === null)) return null;
    return {
      summary: PeopleSummaryService.summary(ready),
      fit: fit ? PeopleSummaryService.fit(fit) : null,
      fitNote: fit ? null : channel.note,
    };
  }

  /** Пост — у зміст і, якщо є під що, в оцінки. Одним викликом моделі. */
  private async compose(post: FeedPostRow, channel: Channel): Promise<StoryDigest> {
    const usable = await this.model.usable();
    const page = await this.linkedPage(post.text);
    const prompt = NewsSummaryRules.summaryPrompt(
      {
        title: PostSummary.title(post.text),
        source: `${post.name} (@${post.handle}) on X`,
        url: post.url,
        kind: "post",
        text: PostSummary.text(post, PeopleSummaryService.quote(post), page),
        attention: PostSummary.attention(post, Date.now()),
      },
      channel.profile,
    );
    const res = await this.models.ask(prompt, "people-summary", usable.choice);

    const body = NewsSummaryRules.withoutScores(res.result);
    if (!NewsSummaryRules.parseSummary(body)) {
      throw new ResearchError("модель відповіла порожнім — спробуйте ще раз або іншою моделлю", 502);
    }

    const row: PostSummaryRow = {
      postId: post.id,
      source: post.text,
      text: body,
      sourceUrl: post.url,
      provider: usable.choice.provider,
      model: usable.choice.model,
      modelTitle: usable.known?.title ?? usable.choice.model,
      costUsd: res.costUsd,
      createdAt: Date.now(),
    };
    // Поки модель думала, обхід міг пост прибрати.
    if (this.people.post(post.id)) this.summaries.saveSummary(row);

    const summary = PeopleSummaryService.summary(row);
    if (!channel.profile) return { summary, fit: null, fitNote: channel.note };
    return { summary, ...this.scores(post, channel, res.result, usable) };
  }

  /** Лише оцінки готового змісту — коротким викликом. */
  private async rate(post: FeedPostRow, ready: PostSummaryRow, channel: Channel): Promise<StoryDigest> {
    const summary = PeopleSummaryService.summary(ready);
    const usable = await this.model.usable();
    const prompt = NewsSummaryRules.fitPrompt(
      {
        title: PostSummary.title(post.text),
        gist: summary.gist,
        points: summary.points,
        attention: PostSummary.attention(post, Date.now()),
      },
      channel.profile!,
    );
    const res = await this.models.ask(prompt, "people-fit", usable.choice);
    return { summary, ...this.scores(post, channel, res.result, usable) };
  }

  private scores(post: FeedPostRow, channel: Channel, raw: string, usable: UsableModel): Pick<StoryDigest, "fit" | "fitNote"> {
    const { fit, viral, access, note } = NewsSummaryRules.scores(raw);
    if (!fit) return { fit: null, fitNote: note };
    const row: PostFitRow = {
      owner: channel.owner,
      postId: post.id,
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
    if (this.people.post(post.id)) this.summaries.saveFit(row);
    return { fit: PeopleSummaryService.fit(row), fitNote: note };
  }

  /**
   * Сторінка, якою автор ділиться. Не прочиталась — не біда: зміст складеться
   * з самого поста, а помилка сайту не має ставати помилкою кнопки.
   */
  private async linkedPage(text: string): Promise<{ url: string; text: string } | null> {
    const url = PostSummary.link(text);
    if (!url) return null;
    try {
      const article = await this.articles.read(url, AbortSignal.timeout(PAGE_TIMEOUT_MS));
      return article.text.trim() ? { url: article.url, text: article.text } : null;
    } catch {
      return null;
    }
  }

  private static quote(post: FeedPostRow): PeopleQuote | null {
    if (!post.quoteJson) return null;
    try {
      return JSON.parse(post.quoteJson) as PeopleQuote;
    } catch {
      return null;
    }
  }

  private static summary(row: PostSummaryRow): StorySummary {
    return {
      ...StoryDigests.summary({ ...row, storyId: row.postId, basis: "article" }),
      basis: "post",
    };
  }

  private static fit(row: PostFitRow): StoryFit {
    return StoryDigests.fit({ ...row, storyId: row.postId });
  }
}
