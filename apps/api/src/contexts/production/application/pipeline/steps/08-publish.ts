import { CardRules, CardService, PRIVACY_LABELS, PublishingBridge, YouTubeUrls } from "../../../../publishing/public-api";
import { patchJob } from "../../../infrastructure/persistence/jobs.repository";
import { NeedsInput, type Step } from "../types";
import { exists, fileSize } from "../../../../../platform/files";

/**
 * Крок 8: публікація на канал.
 *
 * Єдиний незворотний крок у конвеєрі, і побудований він саме навколо цього.
 * Усе інше живе на диску: не сподобався сценарій — переписали, не сподобалась
 * мініатюра — перемалювали. Відео, яке вже на каналі, бачили люди.
 *
 * Тому крок ЗАВЖДИ спиняється перед вивантаженням, у якому б режимі не стояв.
 * Перший прохід нічого не вантажить: він збирає картку — назву, опис, розділи,
 * приватність — виставляє її в артефакти й кидає `NeedsInput`. Панель показує,
 * що саме поїде на канал, разом із самим відео й мініатюрою. Другий прохід
 * настає лише після того, як людина натиснула «Опублікувати», і цей дозвіл
 * одноразовий: він знімається ДО байтів, щоб автоматичний повтор після збою не
 * поклав на канал другий примірник.
 */
export const publishStep: Step = {
  key: "publish",

  async isDone(ctx) {
    return Boolean(ctx.state.publishVideoId);
  },

  async run(ctx) {
    const video = ctx.state.renderPath;
    if (!video || !(await exists(video))) {
      throw new Error("немає готового відео — крок 6 не завершився");
    }

    // Межі секцій лежать у `timeline.csv` поруч з озвучкою, а в стані їх досі
    // не було: крок сцен читає той файл сам і назад нічого не кладе. Дочитуємо
    // тут, бо саме з них складається типовий опис із розділами — той, який
    // людина бачить ще до того, як покличе модель.
    if (!ctx.state.acts?.length) {
      const acts = await PublishingBridge.sections.acts(ctx.state);
      if (acts.length) ctx.patch({ acts });
      else ctx.log("немає timeline.csv — в описі не буде розділів", "warn");
    }

    // Те саме й для джерел: у задач, які проходили крок сценарію до того, як
    // хвіст `SOURCES_JSON` навчились читати, вони лежать у файлі або в
    // збереженому ручному тексті, а в описі мають стояти під таймкодами.
    if (!ctx.state.scriptSources?.length) {
      const sources = await PublishingBridge.sections.sources(ctx.job, ctx.state);
      if (sources.length) {
        ctx.patch({ scriptSources: sources });
        ctx.log(`джерел для опису: ${sources.length}`);
      }
    }

    const bytes = fileSize(video);
    const card = PublishingBridge.cards.of(ctx.job, ctx.state);
    const status = await PublishingBridge.channels.status();
    // Канал задачі, а не обраний: людина могла перемкнутись на інший, поки це
    // відео рендерилось, і їхати воно має туди, для кого його робили.
    const channel = PublishingBridge.channels.channelOf(ctx.job.channel_id);
    const connected = channel?.state === "ok";

    // JPEG переважує PNG навмисно: YouTube не приймає мініатюру важчу за два
    // мегабайти, а PNG 1280×720 із фотофоном у них не завжди влазить.
    const thumb = ctx.state.thumbJpg ?? ctx.state.thumbPath ?? null;
    const thumbReady = Boolean(thumb && (await exists(thumb)));

    const preview = {
      video: { path: video, bytes, durationSec: ctx.state.voiceSec ?? null },
      thumb: { path: ctx.state.thumbPath ?? null, jpg: thumb, ready: thumbReady },
      card,
      channel,
      connected,
      configured: status.configured,
      authProblem: status.problem ?? channel?.problem ?? null,
      titleIdeas: ctx.state.publishTitleIdeas ?? [],
      testThumbs: ctx.state.thumbTest ?? [],
      problems: CardRules.problems(card),
    };

    if (!ctx.state.publishConfirmed) {
      // Картку зберігаємо одразу: панель має правити те, що вже лежить у стані,
      // інакше перше ж збереження перезаписало б її наново зібраними полями.
      ctx.patch(CardService.patch(card));
      ctx.setArtifacts(preview);

      if (!thumbReady) ctx.log("мініатюри немає — YouTube візьме кадр із відео", "warn");
      if (!connected) {
        throw new NeedsInput(
          channel
            ? `канал «${channel.title}» ${channel.state === "off" ? "від'єднано" : "без чинної згоди"} — підключіть його в налаштуваннях`
            : "канал не підключено — підключіть його в налаштуваннях",
        );
      }
      throw new NeedsInput("перевірте, що саме поїде на канал, і натисніть «Опублікувати»");
    }

    // Дозвіл згорає тут, а не після успіху. Крок може впасти на середині
    // вивантаження, і повтор — хоч ручний, хоч після перезапуску сервера — має
    // знову спитати людину, а не мовчки залити другий примірник.
    ctx.patch({ publishConfirmed: false });

    if (!channel || !connected) throw new Error("канал не підключено");

    // Прив'язка стається тут, якщо не сталась раніше: відео, що лягло на канал,
    // належить йому назавжди, хай який канал обрано далі.
    if (ctx.job.channel_id !== channel.id) patchJob(ctx.jobId, { channel_id: channel.id });

    const problems = CardRules.problems(card);
    if (problems.length) throw new Error(`картка не годиться: ${problems.join("; ")}`);

    const total = bytes;
    ctx.log(
      `вивантажую ${(total / 1e6).toFixed(0)} МБ на «${channel.title}» — ` +
        (card.publishAt
          ? `приховано до ${new Date(card.publishAt).toLocaleString("uk-UA")}`
          : PRIVACY_LABELS[card.privacy]),
    );

    const uploaded = await PublishingBridge.uploads.upload({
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
        // Мова каналу, куди відео їде: у кожного своя.
        language: PublishingBridge.channels.setup(channel.id).settings.language || null,
      },
      signal: ctx.signal,
      onLog: (message) => ctx.log(message, "debug"),
      onProgress: (sent) =>
        ctx.progress({
          done: Math.round(sent / 1e6),
          total: Math.round(total / 1e6),
          message: "МБ на YouTube",
        }),
    });

    ctx.log(`відео створено: ${uploaded.url}`);

    // Мініатюра — окремий запит і окремий ризик: відео вже на каналі, і
    // відхилена картинка не має перекреслювати вдале вивантаження.
    let thumbOk = false;
    if (thumbReady && thumb) {
      try {
        await PublishingBridge.uploads.setThumbnail(
          uploaded.id,
          thumb,
          { jobId: ctx.jobId, note: card.title, channel: channel.id },
          ctx.signal,
        );
        thumbOk = true;
        ctx.log("мініатюру встановлено");
      } catch (error) {
        ctx.log(
          `мініатюру не прийнято: ${error instanceof Error ? error.message : String(error)}`,
          "warn",
        );
      }
    }

    ctx.patch({
      publishVideoId: uploaded.id,
      publishUrl: uploaded.url,
      publishedAt: Date.now(),
      publishStatus: uploaded.privacyStatus,
      publishThumbOk: thumbOk,
    });

    /*
     * Набір для A/B-тесту — після того, як відео вже на каналі, і так само
     * окремим ризиком, як мініатюра: не зібраний набір не має перекреслювати
     * вдале вивантаження. Сам тест запускає людина в Studio — API для нього
     * немає, — тож тут лише варіанти: картинка й назва під нею.
     */
    try {
      const extra = ctx.state.thumbTest ?? [];
      const test = await PublishingBridge.abTests.create({
        jobId: ctx.jobId,
        videoId: uploaded.id,
        channelId: channel.id,
        variants:
          thumbReady && thumb
            ? [
                { thumb, title: card.title },
                ...extra.map((file, i) => ({ thumb: file, title: card.titleTest[i] ?? "" })),
              ]
            : [],
        signal: ctx.signal,
      });
      if (test) {
        ctx.log(`набір для A/B-тесту: варіантів ${test.thumbs.length} — запустіть тест у Studio`);
      }
    } catch (error) {
      ctx.log(
        `набір для A/B-тесту не зібрався: ${error instanceof Error ? error.message : String(error)}`,
        "warn",
      );
    }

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
      problems: [],
    });

    ctx.log(
      uploaded.publishAt
        ? `на каналі, вийде ${new Date(uploaded.publishAt).toLocaleString("uk-UA")}`
        : `на каналі, ${PRIVACY_LABELS[card.privacy]}`,
    );
    ctx.log("обробка на боці YouTube триває ще кілька хвилин — до неї відео доступне не всім");
  },
};
