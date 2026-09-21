import { config } from "../../../../../platform/config";
import {
  setThumbnail,
  uploadVideo,
  videoStudioUrl,
  youtubeStatus,
} from "../../../../publishing/public-api";
import { actsOf, cardOf, cardPatch, cardProblems, PRIVACY_LABELS, sourcesOf } from "../../../../publishing/public-api";
import { NeedsInput, type Step } from "../types";
import { bfile } from "../../../../../platform/bunfile";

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
    if (!video || !(await bfile(video).exists())) {
      throw new Error("немає готового відео — крок 6 не завершився");
    }

    // Межі секцій лежать у `timeline.csv` поруч з озвучкою, а в стані їх досі
    // не було: крок сцен читає той файл сам і назад нічого не кладе. Дочитуємо
    // тут, бо саме з них складається типовий опис із розділами — той, який
    // людина бачить ще до того, як покличе модель.
    if (!ctx.state.acts?.length) {
      const acts = await actsOf(ctx.state);
      if (acts.length) ctx.patch({ acts });
      else ctx.log("немає timeline.csv — в описі не буде розділів", "warn");
    }

    // Те саме й для джерел: у задач, які проходили крок сценарію до того, як
    // хвіст `SOURCES_JSON` навчились читати, вони лежать у файлі або в
    // збереженому ручному тексті, а в описі мають стояти під таймкодами.
    if (!ctx.state.scriptSources?.length) {
      const sources = await sourcesOf(ctx.job, ctx.state);
      if (sources.length) {
        ctx.patch({ scriptSources: sources });
        ctx.log(`джерел для опису: ${sources.length}`);
      }
    }

    const file = bfile(video);
    const card = cardOf(ctx.job, ctx.state);
    const status = await youtubeStatus();

    // JPEG переважує PNG навмисно: YouTube не приймає мініатюру важчу за два
    // мегабайти, а PNG 1280×720 із фотофоном у них не завжди влазить.
    const thumb = ctx.state.thumbJpg ?? ctx.state.thumbPath ?? null;
    const thumbReady = Boolean(thumb && (await bfile(thumb).exists()));

    const preview = {
      video: { path: video, bytes: file.size, durationSec: ctx.state.voiceSec ?? null },
      thumb: { path: ctx.state.thumbPath ?? null, jpg: thumb, ready: thumbReady },
      card,
      channel: status.channel,
      connected: status.connected,
      configured: status.configured,
      authProblem: status.problem,
      titleIdeas: ctx.state.publishTitleIdeas ?? [],
      problems: cardProblems(card),
    };

    if (!ctx.state.publishConfirmed) {
      // Картку зберігаємо одразу: панель має правити те, що вже лежить у стані,
      // інакше перше ж збереження перезаписало б її наново зібраними полями.
      ctx.patch(cardPatch(card));
      ctx.setArtifacts(preview);

      if (!thumbReady) ctx.log("мініатюри немає — YouTube візьме кадр із відео", "warn");
      if (!status.connected) {
        throw new NeedsInput("канал не підключено — підключіть його в панелі кроку");
      }
      throw new NeedsInput("перевірте, що саме поїде на канал, і натисніть «Опублікувати»");
    }

    // Дозвіл згорає тут, а не після успіху. Крок може впасти на середині
    // вивантаження, і повтор — хоч ручний, хоч після перезапуску сервера — має
    // знову спитати людину, а не мовчки залити другий примірник.
    ctx.patch({ publishConfirmed: false });

    if (!status.connected) throw new Error("канал не підключено");

    const problems = cardProblems(card);
    if (problems.length) throw new Error(`картка не годиться: ${problems.join("; ")}`);

    const total = file.size;
    ctx.log(
      `вивантажую ${(total / 1e6).toFixed(0)} МБ на «${status.channel?.title ?? "канал"}» — ` +
        (card.publishAt
          ? `приховано до ${new Date(card.publishAt).toLocaleString("uk-UA")}`
          : PRIVACY_LABELS[card.privacy]),
    );

    const uploaded = await uploadVideo({
      file: video,
      jobId: ctx.jobId,
      meta: {
        title: card.title,
        description: card.description,
        tags: card.tags,
        categoryId: card.categoryId,
        privacyStatus: card.privacy,
        publishAt: card.publishAt,
        madeForKids: card.madeForKids,
        language: config.youtube.language || null,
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
        await setThumbnail(uploaded.id, thumb, ctx.signal, {
          jobId: ctx.jobId,
          note: card.title,
        });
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

    ctx.setArtifacts({
      ...preview,
      videoId: uploaded.id,
      url: uploaded.url,
      studioUrl: videoStudioUrl(uploaded.id),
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
