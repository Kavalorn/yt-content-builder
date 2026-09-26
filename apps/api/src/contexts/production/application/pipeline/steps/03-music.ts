import { config } from "../../../../../platform/config";
import { patchJob } from "../../../infrastructure/persistence/jobs.repository";
import { LibraryBridge, TrackSelection } from "../../../../library/public-api";
import { MediaBridge } from "../../../../media/public-api";
import { PublishingBridge } from "../../../../publishing/public-api";
import { videoDirName } from "../../../domain/naming";
import { NeedsInput, type Step } from "../types";
import { exists } from "../../../../../platform/files";

/**
 * Крок 3: музична підкладка.
 *
 * Три режими. `pick` — узяти готовий трек: якщо його ще не обрано, крок дивиться
 * в наперед відібраний пул задачі й бере звідти придатний, а коли пул порожній
 * (чи ніщо в ньому не перекриває озвучку) — зупиняється й віддає в UI каталог
 * із позначкою, які треки підходять. `random` — випадковий із тих, що
 * перекривають. `generate` — свій трек рівно під довжину начитки.
 *
 * Цей крок навмисно стоїть після озвучки, а не перед: цільова довжина підкладки —
 * це фактична тривалість голосу, а вона відома лише коли аудіо вже склеєне.
 */

/** Пул лежить у базі як JSON — биті дані не мають валити крок. */
function musicPool(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Опис підкладки — стиль каналу, до якого належить відео: третій виклик ЛЛМ
 * заради цього не потрібен. Своє в кожного каналу, бо фон одного каналу під
 * голосом іншого — рівно та схожість, якої тут уникають.
 */
const bedDescription = (channelId: string | null) => {
  const { settings } = PublishingBridge.channels.setup(channelId);
  return { caption: settings.musicCaption, bpm: settings.musicBpm };
};

export const musicStep: Step = {
  key: "music",

  async isDone(ctx) {
    const p = ctx.state.musicWav;
    return Boolean(p && (await exists(p)));
  },

  async run(ctx) {
    const neededSec = ctx.state.voiceSec;
    if (!neededSec) throw new Error("невідома тривалість озвучки — крок 2 не завершився");

    if (ctx.job.music_mode === "pick") {
      if (!ctx.job.music_track) {
        const pool = musicPool(ctx.job.music_pool_json);
        const tracks = await LibraryBridge.tracks.list();
        const preselected = TrackSelection.pickFromPool(tracks, pool, neededSec);

        if (preselected) {
          patchJob(ctx.jobId, { music_track: preselected.path });
          ctx.patch({ musicWav: preselected.path });
          ctx.setArtifacts({
            mode: "pick",
            neededSec,
            chosen: preselected.path,
            track: preselected,
            fromPool: true,
          });
          ctx.log(
            `з відібраних наперед беру ${preselected.name} (${preselected.durationSec} с)`,
          );
          return;
        }

        if (pool.length > 0) {
          ctx.log(
            `жоден із ${pool.length} відібраних треків не перекриває ` +
              `${Math.round(neededSec)} с — питаю`,
            "warn",
          );
        }

        ctx.setArtifacts({ mode: "pick", neededSec, tracks: TrackSelection.markFitting(tracks, neededSec), pool });
        throw new NeedsInput("оберіть трек у списку");
      }
      const chosen = ctx.job.music_track;
      if (!(await exists(chosen))) {
        throw new Error(`обраного треку немає на диску: ${chosen}`);
      }
      ctx.patch({ musicWav: chosen });
      ctx.setArtifacts({ mode: "pick", neededSec, chosen });
      ctx.log(`беру готовий трек ${chosen}`);
      return;
    }

    if (ctx.job.music_mode === "random") {
      const tracks = await LibraryBridge.tracks.list();
      const chosen = TrackSelection.pickRandomFitting(tracks, neededSec);
      if (!chosen) {
        throw new Error(
          `у каталозі немає треку довшого за ${Math.round(neededSec)} с — ` +
            "оберіть трек вручну або згенеруйте новий",
        );
      }
      patchJob(ctx.jobId, { music_track: chosen.path });
      ctx.patch({ musicWav: chosen.path });
      ctx.setArtifacts({ mode: "random", neededSec, chosen: chosen.path, track: chosen });
      ctx.log(`випадковий трек: ${chosen.name} (${chosen.durationSec} с)`);
      return;
    }

    // ── генерація ───────────────────────────────────────────────────────────
    // Типово рівно під озвучку — так просив користувач; поле в UI редаговане.
    const targetSec = ctx.job.music_duration_sec ?? neededSec;
    const { caption, bpm } = bedDescription(ctx.job.channel_id);
    ctx.log(`caption: ${caption}`);

    const outName = `${videoDirName(ctx.state.videoNo!)}-bed`;
    ctx.progress({ done: 0, total: 1, message: `генерую ${Math.round(targetSec)} с` });

    const result = await MediaBridge.services.call<{
      path: string;
      duration: number;
      extended: boolean;
      chunks?: number;
    }>(
      "music",
      "generate",
      {
        prompt: caption,
        duration: Math.round(targetSec),
        out_name: outName,
        bpm,
        seed_duration: config.music.seedDurationSec,
      },
      {
        signal: ctx.signal,
        onEvent: (e) => {
          if (e.event === "log") ctx.log(String(e.message), (e.level as "info") ?? "info");
          if (e.event === "progress") {
            ctx.progress({
              done: Number(e.done),
              total: Number(e.total),
              etaSec: e.eta_sec as number | undefined,
              message: e.message as string | undefined,
            });
          }
        },
        onLine: (line, stream) => {
          // ACE-Step логує через loguru у stderr, і на INFO/DEBUG це десятки рядків
          // на кожен чанк. У журнал пускаємо лише те, що справді вимагає уваги.
          if (stream === "stderr" && !/WARNING|ERROR|CRITICAL/.test(line)) return;
          const t = line.trim();
          if (t) ctx.log(t, stream === "stderr" ? "warn" : "debug");
        },
      },
    );

    patchJob(ctx.jobId, { music_track: result.path, music_duration_sec: result.duration });
    ctx.patch({ musicWav: result.path });
    ctx.setArtifacts({
      mode: "generate",
      neededSec,
      chosen: result.path,
      caption,
      bpm,
      durationSec: Math.round(result.duration * 100) / 100,
      extended: result.extended,
      chunks: result.chunks ?? null,
    });
    ctx.log(`підкладка готова: ${result.duration.toFixed(1)} с → ${result.path}`);
  },
};
