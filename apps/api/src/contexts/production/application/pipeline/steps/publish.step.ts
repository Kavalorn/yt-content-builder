import { Injectable } from "@nestjs/common";
import type { YouTubeChannel } from "@ycb/contracts";
import { exists, fileSize } from "../../../../../platform/files";
import {
  AbTestService,
  CardRules,
  CardSections,
  CardService,
  ChannelCatalog,
  PRIVACY_LABELS,
  VideoUploadApi,
  YouTubeUrls,
  type Card,
  type UploadedVideo,
} from "../../../../publishing/public-api";
import type { CaptionsState } from "../../../domain/captions";
import { JobRepository } from "../../../infrastructure/persistence/job.repository";
import { CaptionTrackService } from "../../captions/caption-track.service";
import { NeedsInput, PipelineStep, type StepContext } from "../pipeline-step";

type Thumb = { file: string | null; ready: boolean };

/**
 * Крок 8: публікація — єдиний незворотний крок. Перший прохід лише збирає
 * картку й чекає «Опублікувати»; дозвіл одноразовий і знімається ДО байтів,
 * щоб повтор після збою не поклав на канал другий примірник.
 */
@Injectable()
export class PublishStep extends PipelineStep {
  readonly key = "publish" as const;

  constructor(
    private readonly cards: CardService,
    private readonly sections: CardSections,
    private readonly channels: ChannelCatalog,
    private readonly uploads: VideoUploadApi,
    private readonly abTests: AbTestService,
    private readonly jobs: JobRepository,
    private readonly tracks: CaptionTrackService,
  ) {
    super();
  }

  override isDone(ctx: StepContext): Promise<boolean> {
    return Promise.resolve(Boolean(ctx.state.publishVideoId));
  }

  async run(ctx: StepContext): Promise<void> {
    const video = ctx.state.renderPath;
    if (!video || !(await exists(video))) throw new Error("немає готового відео — крок 6 не завершився");
    await this.completeState(ctx);

    const card = this.cards.of(ctx.job, ctx.state);
    // Канал задачі, а не обраний: відео їде туди, для кого його робили.
    const channel = this.channels.channelOf(ctx.job.channel_id);
    const connected = channel?.state === "ok";
    // JPEG переважує: PNG 1280×720 із фотофоном не завжди влазить у два мегабайти YouTube.
    const thumbFile = ctx.state.thumbJpg ?? ctx.state.thumbPath ?? null;
    const thumb: Thumb = { file: thumbFile, ready: Boolean(thumbFile && (await exists(thumbFile))) };
    const preview = await this.preview(ctx, video, card, channel, connected, thumb);

    if (!ctx.state.publishConfirmed) {
      // Картка — одразу в стан: панель має правити те, що вже лежить там.
      ctx.patch(CardService.patch(card));
      ctx.setArtifacts(preview);
      if (!thumb.ready) ctx.log("мініатюри немає — YouTube візьме кадр із відео", "warn");
      throw new NeedsInput(PublishStep.waitingFor(channel, connected));
    }

    ctx.patch({ publishConfirmed: false });
    if (!channel || !connected) throw new Error("канал не підключено");
    // Відео, що лягло на канал, належить йому назавжди.
    if (ctx.job.channel_id !== channel.id) this.jobs.patch(ctx.jobId, { channel_id: channel.id });

    const problems = CardRules.problems(card);
    if (problems.length) throw new Error(`картка не годиться: ${problems.join("; ")}`);

    const uploaded = await this.upload(ctx, video, card, channel);
    const thumbOk = await this.setThumbnail(ctx, uploaded, card, channel, thumb);
    const captions = await this.addCaptions(ctx, uploaded, card, channel, preview.captions);
    ctx.patch({
      publishVideoId: uploaded.id,
      publishUrl: uploaded.url,
      publishedAt: Date.now(),
      publishStatus: uploaded.privacyStatus,
      publishThumbOk: thumbOk,
      publishCaptions: captions,
      publishMonetizedAt: undefined,
    });
    await this.collectAbTest(ctx, uploaded, card, channel, thumb);

    ctx.setArtifacts({
      ...preview,
      videoId: uploaded.id,
      url: uploaded.url,
      studioUrl: YouTubeUrls.studio(uploaded.id),
      publishedAt: Date.now(),
      privacyStatus: uploaded.privacyStatus,
      scheduledAt: uploaded.publishAt,
      uploadStatus: uploaded.uploadStatus,
      thumbOk,
      captions,
      monetize: card.monetize ? PublishStep.monetization(uploaded.id, true, null) : null,
      problems: [],
    });
    ctx.log(
      uploaded.publishAt
        ? `на каналі, вийде ${new Date(uploaded.publishAt).toLocaleString("uk-UA")}`
        : `на каналі, ${PRIVACY_LABELS[card.privacy]}`,
    );
    ctx.log("обробка на боці YouTube триває ще кілька хвилин — до неї відео доступне не всім");
    if (card.monetize) {
      ctx.log(`монетизацію API не вмикає — увімкніть її в Studio: ${YouTubeUrls.monetization(uploaded.id)}`, "warn");
    }
  }

  /**
   * Монетизація викладеного відео — для панелі: просили її, коли позначили
   * ввімкненою і де вмикати. Без монетизації в картці — `null`, як і у відео,
   * викладених до неї: показувати нічого.
   */
  static monetization(videoId: string, wanted: boolean, at: number | null) {
    return { wanted, at, studioUrl: YouTubeUrls.monetization(videoId) };
  }

  /**
   * Розділи й джерела для типового опису: крок сцен акти в стан не кладе, а
   * старі задачі ще не вміли читати хвіст `SOURCES_JSON`.
   */
  private async completeState(ctx: StepContext): Promise<void> {
    if (!ctx.state.acts?.length) {
      const acts = await this.sections.acts(ctx.state);
      if (acts.length) ctx.patch({ acts });
      else ctx.log("немає timeline.csv — в описі не буде розділів", "warn");
    }
    if (!ctx.state.scriptSources?.length) {
      const sources = await this.sections.sources(ctx.job, ctx.state);
      if (sources.length) {
        ctx.patch({ scriptSources: sources });
        ctx.log(`джерел для опису: ${sources.length}`);
      }
    }
  }

  private async preview(
    ctx: StepContext,
    video: string,
    card: Card,
    channel: YouTubeChannel | null,
    connected: boolean,
    thumb: Thumb,
  ) {
    const status = await this.channels.status();
    // Складається й до «Опублікувати»: файл можна відкрити й перечитати, поки відео не поїхало.
    const captions = await this.tracks.prepare(ctx.state, this.tracks.language(channel?.id ?? ctx.job.channel_id));
    return {
      video: { path: video, bytes: fileSize(video), durationSec: ctx.state.voiceSec ?? null },
      thumb: { path: ctx.state.thumbPath ?? null, jpg: thumb.file, ready: thumb.ready },
      card,
      channel,
      connected,
      configured: status.configured,
      authProblem: status.problem ?? channel?.problem ?? null,
      titleIdeas: ctx.state.publishTitleIdeas ?? [],
      hookIdeas: ctx.state.publishHookIdeas ?? [],
      testThumbs: ctx.state.thumbTest ?? [],
      captions,
      problems: CardRules.problems(card),
    };
  }

  private async upload(ctx: StepContext, video: string, card: Card, channel: YouTubeChannel): Promise<UploadedVideo> {
    const total = fileSize(video);
    ctx.log(
      `вивантажую ${(total / 1e6).toFixed(0)} МБ на «${channel.title}» — ` +
        (card.publishAt ? `приховано до ${new Date(card.publishAt).toLocaleString("uk-UA")}` : PRIVACY_LABELS[card.privacy]),
    );
    const uploaded = await this.uploads.upload({
      file: video,
      channel: channel.id,
      jobId: ctx.jobId,
      meta: {
        title: card.title,
        description: card.description,
        tags: card.tags,
        categoryId: card.categoryId,
        privacyStatus: card.privacy,
        publishAt: card.publishAt,
        madeForKids: card.madeForKids,
        language: this.channels.setup(channel.id).settings.language || null,
      },
      signal: ctx.signal,
      onLog: (message) => ctx.log(message, "debug"),
      onProgress: (sent) =>
        ctx.progress({ done: Math.round(sent / 1e6), total: Math.round(total / 1e6), message: "МБ на YouTube" }),
    });
    ctx.log(`відео створено: ${uploaded.url}`);
    return uploaded;
  }

  /** Окремий ризик: відхилена картинка не перекреслює вдале вивантаження. */
  private async setThumbnail(
    ctx: StepContext,
    uploaded: UploadedVideo,
    card: Card,
    channel: YouTubeChannel,
    thumb: Thumb,
  ): Promise<boolean> {
    if (!thumb.ready || !thumb.file) return false;
    try {
      await this.uploads.setThumbnail(uploaded.id, thumb.file, { jobId: ctx.jobId, note: card.title, channel: channel.id }, ctx.signal);
      ctx.log("мініатюру встановлено");
      return true;
    } catch (error) {
      ctx.log(`мініатюру не прийнято: ${error instanceof Error ? error.message : String(error)}`, "warn");
      return false;
    }
  }

  /** Як і мініатюра — окремий ризик: відмова лишає відео без субтитрів, але на каналі. */
  private async addCaptions(
    ctx: StepContext,
    uploaded: UploadedVideo,
    card: Card,
    channel: YouTubeChannel,
    prepared: CaptionsState,
  ): Promise<CaptionsState> {
    if (!prepared.file) {
      ctx.log(`субтитрів не буде: ${prepared.problem ?? "файл не склався"}`, "warn");
      return prepared;
    }
    const done = await this.tracks.upload(prepared, uploaded.id, channel, { jobId: ctx.jobId, note: card.title }, ctx.signal);
    if (done.at) ctx.log(`субтитри (${done.language}) на YouTube: реплік ${done.cues}`);
    else ctx.log(`субтитри не лягли: ${done.problem}`, "warn");
    return done;
  }

  /** Сам тест запускає людина в Studio — API немає; тут лише варіанти. */
  private async collectAbTest(
    ctx: StepContext,
    uploaded: UploadedVideo,
    card: Card,
    channel: YouTubeChannel,
    thumb: Thumb,
  ): Promise<void> {
    try {
      const extra = ctx.state.thumbTest ?? [];
      const test = await this.abTests.create({
        jobId: ctx.jobId,
        videoId: uploaded.id,
        channelId: channel.id,
        variants:
          thumb.ready && thumb.file
            ? [{ thumb: thumb.file, title: card.title }, ...extra.map((file, i) => ({ thumb: file, title: card.titleTest[i] ?? "" }))]
            : [],
        signal: ctx.signal,
      });
      if (test) ctx.log(`набір для A/B-тесту: варіантів ${test.thumbs.length} — запустіть тест у Studio`);
    } catch (error) {
      ctx.log(`набір для A/B-тесту не зібрався: ${error instanceof Error ? error.message : String(error)}`, "warn");
    }
  }

  private static waitingFor(channel: YouTubeChannel | null, connected: boolean): string {
    if (connected) return "перевірте, що саме поїде на канал, і натисніть «Опублікувати»";
    return channel
      ? `канал «${channel.title}» ${channel.state === "off" ? "від'єднано" : "без чинної згоди"} — підключіть його в налаштуваннях`
      : "канал не підключено — підключіть його в налаштуваннях";
  }
}
