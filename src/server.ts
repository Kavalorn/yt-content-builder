import path from "node:path";
import { mkdir, readdir } from "node:fs/promises";
import index from "./ui/index.html";
import { deleteTrack, listTracks, markFitting, renameTrack } from "./catalog/music";
import { benchStatus, cancelGeneration, startGeneration } from "./catalog/bench";
import {
  cancelThumbTest,
  startThumbTest,
  thumbBenchSnapshot,
  thumbBenchStatus,
} from "./catalog/thumb-bench";
import {
  assertProjects,
  config,
  EFFORT_LEVELS,
  musicProject,
  myVideo,
  PROFILE_KEYS,
  PROFILE_TITLES,
  type ProfileKey,
  STEP_KEYS,
  ttsProject,
  type StepKey,
  type StepMode,
} from "./config";
import {
  addCost,
  clearProfile,
  createJob,
  defaultProfiles,
  deleteJob,
  getJob,
  getState,
  getStep,
  patchState,
  isKnownSession,
  listCalls,
  listEvents,
  listJobs,
  listProfiles,
  listSteps,
  musicPool,
  patchJob,
  resetFrom,
  retargetTrack,
  setMusicPool,
  trackUsage,
  setStepArtifacts,
  setStepInteracted,
  setProfile,
  setStepMode,
  setStepStatus,
  type JobState,
  type MusicMode,
  type ProfileOverrides,
} from "./db";
import { publishStateChange, subscribe } from "./events";
import { cancel, currentJob, enqueue, queued, resumeInterrupted } from "./queue";
import {
  installCustomThumb,
  promotePick,
  suggestTitles,
  thumbPaths,
} from "./pipeline/thumb";
import { getLive } from "./live";
import { planPurge, purgeJob } from "./purge";
import { locateSession, readSession } from "./sessions";
import { startStudio, stopStudio, studioStatus, studioUrl } from "./studio";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status });

const bad = (message: string, status = 400) => json({ error: message }, status);

/** Читати з диска дозволено лише всередині проєктів, якими керує оркестратор. */
/** Що приймається як своя мініатюра. */
const IMAGE_EXTS = [".png", ".jpg", ".jpeg", ".webp"];

const READABLE_ROOTS = [myVideo.root, ttsProject.root, musicProject.root].map((p) =>
  path.resolve(p).toLowerCase(),
);

function isReadable(file: string): boolean {
  const resolved = path.resolve(file).toLowerCase();
  return READABLE_ROOTS.some(
    (root) => resolved === root || resolved.startsWith(root + path.sep),
  );
}

/**
 * Перекриття моделей із запиту.
 *
 * Повертає або готовий обʼєкт, або текст помилки. Перевірка одна на два входи —
 * форму створення й панель у картці задачі: інакше у формі можна було б завести
 * рівень міркування, який `claude --effort` не приймає, і дізнатись про це через
 * годину, коли до цього виклику дійде черга.
 */
function sanitizeProfiles(
  raw: unknown,
): { ok: true; value: ProfileOverrides } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, value: {} };
  if (typeof raw !== "object") return { ok: false, error: "профілі мають бути обʼєктом" };

  const out: ProfileOverrides = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!PROFILE_KEYS.includes(key as ProfileKey)) {
      return { ok: false, error: `невідомий вид виклику: ${key}` };
    }
    if (!value || typeof value !== "object") continue;

    const { model, effort } = value as { model?: unknown; effort?: unknown };
    const patch: { model?: string; effort?: string | null } = {};

    if (typeof model === "string" && model.trim()) patch.model = model.trim();
    if (effort !== undefined) {
      if (effort === null || effort === "") patch.effort = null;
      else if (typeof effort === "string" && EFFORT_LEVELS.includes(effort as never)) {
        patch.effort = effort;
      } else {
        return {
          ok: false,
          error: `рівень міркування має бути одним із: ${EFFORT_LEVELS.join(", ")}`,
        };
      }
    }

    if (Object.keys(patch).length) out[key as ProfileKey] = patch;
  }

  return { ok: true, value: out };
}

/** Лишає з переданих шляхів ті, що є в каталозі підкладок. */
async function knownTracks(paths: unknown): Promise<string[]> {
  if (!Array.isArray(paths) || paths.length === 0) return [];
  const catalog = new Map((await listTracks()).map((t) => [t.path.toLowerCase(), t.path]));
  const picked = paths
    .filter((p): p is string => typeof p === "string")
    .map((p) => catalog.get(p.toLowerCase()))
    .filter((p): p is string => Boolean(p));
  return [...new Set(picked)];
}

function jobPayload(id: string) {
  const job = getJob(id);
  if (!job) return null;
  return {
    job: { ...job, state: getState(id) },
    steps: listSteps(id).map((s) => ({
      ...s,
      artifacts: JSON.parse(s.artifacts_json) as unknown,
    })),
  };
}

const server = Bun.serve({
  port: config.port,
  idleTimeout: 0,

  routes: {
    "/": index,

    "/api/health": () =>
      json({
        ok: true,
        problems: assertProjects(),
        running: currentJob(),
        queued: queued(),
      }),

    /**
     * Усе, з чим форма створення відкривається, коли задачі ще нема: моделі,
     * рівні міркування, режими кроків і голос. Один ендпоінт замість
     * дублювання цих значень в інтерфейсі — інакше зміна `config.json`
     * розходилась би з формою мовчки.
     */
    "/api/defaults": () =>
      json({
        profiles: defaultProfiles(),
        titles: PROFILE_TITLES,
        efforts: EFFORT_LEVELS,
        stepModes: config.defaultStepModes,
        voice: config.tts.voice,
      }),

    "/api/voices": async () => {
      try {
        const names = await readdir(ttsProject.voices, { withFileTypes: true });
        return json(names.filter((e) => e.isDirectory()).map((e) => e.name));
      } catch {
        return json([]);
      }
    },

    /**
     * Каталог підкладок. До кожного треку додається, скільки задач на нього
     * посилаються: без цього видалення виглядало б безневинним рядком у списку.
     */
    "/api/tracks": {
      GET: async (req) => {
        const needed = Number(new URL(req.url).searchParams.get("needed") ?? 0);
        const usage = trackUsage();
        const tracks = (needed > 0 ? markFitting(await listTracks(), needed) : await listTracks()).map(
          (t) => {
            const used = usage.get(t.path.toLowerCase());
            return { ...t, usedBy: used?.total ?? 0, activeUse: used?.active ?? 0 };
          },
        );
        return json(tracks);
      },

      PATCH: async (req) => {
        const body = (await req.json()) as { path?: string; name?: string };
        if (!body.path || !body.name) return bad("потрібні шлях і нове ім'я");

        const used = trackUsage().get(body.path.toLowerCase());
        if (used?.active) return bad("трек зайнятий задачею, що в роботі");

        try {
          const to = await renameTrack(body.path, body.name);
          retargetTrack(body.path, to);
          setMusicPool(musicPool().map((p) => (p === body.path ? to : p)));
          return json({ ok: true, path: to });
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },

      DELETE: async (req) => {
        const target = new URL(req.url).searchParams.get("path");
        if (!target) return bad("потрібен шлях треку");

        const used = trackUsage().get(target.toLowerCase());
        if (used?.active) return bad("трек зайнятий задачею, що в роботі");

        try {
          await deleteTrack(target);
          setMusicPool(musicPool().filter((p) => p !== target));
          return json({ ok: true, usedBy: used?.total ?? 0 });
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    /**
     * Пісочниця мініатюр: той самий ланцюг, що в кроці 7, але без задачі.
     *
     * `stage: "render"` перерендерює кадри з уже написаної композиції — це
     * секунди й жодного виклику моделі; без нього Клод малює наново.
     */
    "/api/thumbs/bench": {
      GET: async () => json(await thumbBenchSnapshot()),

      POST: async (req) => {
        const body = (await req.json()) as {
          title?: string;
          subtitle?: string | null;
          badge?: string | null;
          notes?: string;
          variants?: number;
          stage?: "design" | "render";
        };
        try {
          return json(await startThumbTest(body));
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },

      DELETE: () => {
        cancelThumbTest();
        return json(thumbBenchStatus());
      },
    },

    /** Підкладки, відібрані для автовибору — одна на все господарство. */
    "/api/tracks/pool": {
      GET: () => json(musicPool()),
      PUT: async (req) => {
        const body = (await req.json()) as { tracks?: unknown };
        const pool = await knownTracks(body.tracks);
        setMusicPool(pool);
        return json(pool);
      },
    },

    /** Генерація треку поза задачею: старт, стан, зупинка. */
    "/api/tracks/bench": {
      GET: () => json(benchStatus()),

      POST: async (req) => {
        const body = (await req.json()) as {
          name?: string;
          prompt?: string;
          durationSec?: number;
          bpm?: number;
          vocal?: boolean;
        };
        try {
          return json(
            await startGeneration({
              name: body.name,
              prompt: body.prompt,
              durationSec: Number(body.durationSec),
              bpm: body.bpm,
              vocal: body.vocal,
            }),
          );
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },

      DELETE: () => {
        cancelGeneration();
        return json(benchStatus());
      },
    },

    "/api/jobs": {
      GET: () =>
        json(
          listJobs().map((job) => ({
            ...job,
            steps: listSteps(job.id).map((s) => ({
              key: s.key,
              status: s.status,
              mode: s.mode,
            })),
          })),
        ),

      POST: async (req) => {
        const body = (await req.json()) as {
          title?: string;
          description?: string;
          targetSec?: number;
          voice?: string;
          musicMode?: MusicMode;
          musicTrack?: string | null;
          musicTracks?: string[];
          musicDurationSec?: number | null;
          modes?: Record<string, StepMode>;
          profiles?: unknown;
        };

        if (!body.title?.trim()) return bad("потрібна назва");
        const targetSec = Number(body.targetSec);
        if (!Number.isFinite(targetSec) || targetSec < 30) {
          return bad("тривалість має бути не менше 30 секунд");
        }

        const profiles = sanitizeProfiles(body.profiles);
        if (!profiles.ok) return bad(profiles.error);

        const modes = { ...config.defaultStepModes };
        for (const key of STEP_KEYS) {
          const mode = body.modes?.[key];
          if (mode === "auto" || mode === "confirm") modes[key] = mode;
        }

        // Пул звіряється з каталогом: у базу має лягти лише те, що справді
        // лежить на диску, — далі цей шлях піде просто в ffmpeg. Форма його не
        // передає: типово задача успадковує те, що відібрано на сторінці музики.
        const pool = body.musicTracks
          ? await knownTracks(body.musicTracks)
          : await knownTracks(musicPool());

        const job = createJob({
          id: crypto.randomUUID(),
          title: body.title.trim(),
          description: (body.description ?? "").trim(),
          targetSec: Math.round(targetSec),
          voice: body.voice || config.tts.voice,
          musicMode: body.musicMode ?? "pick",
          musicTrack: body.musicTrack ?? null,
          musicPool: pool,
          musicDurationSec: body.musicDurationSec ?? null,
          modes,
          profiles: profiles.value,
        });

        enqueue(job.id);
        return json(jobPayload(job.id), 201);
      },
    },

    "/api/jobs/:id": {
      GET: (req) => {
        const payload = jobPayload(req.params.id);
        return payload ? json(payload) : bad("немає такої задачі", 404);
      },

      /**
       * `?purge=1` прибирає й файли. Поки задача в роботі, це заборонено: крок
       * рендеру пише в ті самі теки, і видалення з-під нього дало б наполовину
       * стертий результат замість чистого.
       */
      DELETE: async (req) => {
        const id = req.params.id;
        const job = getJob(id);
        if (!job) return bad("немає такої задачі", 404);

        const purge = new URL(req.url).searchParams.get("purge") === "1";
        if (purge && currentJob() === id) {
          return bad("задача працює — спершу зупиніть її", 409);
        }

        cancel(id);
        const result = purge ? await purgeJob(job) : null;
        deleteJob(id);

        return json({ ok: true, purge: result });
      },
    },

    /** Що саме зникне з диска — щоб питання «Ви впевнені?» було предметним. */
    "/api/jobs/:id/purge": async (req) => {
      const job = getJob(req.params.id);
      if (!job) return bad("немає такої задачі", 404);
      return json({ ...(await planPurge(job)), running: currentJob() === job.id });
    },

    /**
     * Що модель робить прямо зараз. Потрібен окремо від SSE: вкладка може
     * відкритись посеред годинного виклику, і тоді потоку ще нічого не було.
     */
    "/api/jobs/:id/live": (req) => {
      if (!getJob(req.params.id)) return bad("немає такої задачі", 404);
      return json(getLive(req.params.id));
    },

    "/api/jobs/:id/profiles": {
      GET: (req) => {
        if (!getJob(req.params.id)) return bad("немає такої задачі", 404);
        return json({
          profiles: listProfiles(req.params.id),
          titles: PROFILE_TITLES,
          efforts: EFFORT_LEVELS,
        });
      },

      PATCH: async (req) => {
        const jobId = req.params.id;
        if (!getJob(jobId)) return bad("немає такої задачі", 404);

        const body = (await req.json()) as {
          model?: string;
          effort?: string | null;
          reset?: boolean;
        };

        // Вибір робиться один раз на все відео, тож одне значення лягає на всі
        // види викликів. Окремо по видах нікому не потрібно — інтерфейс такого
        // і не пропонує.
        if (body.effort !== undefined && body.effort !== null) {
          if (!EFFORT_LEVELS.includes(body.effort as never)) {
            return bad(`рівень міркування має бути одним із: ${EFFORT_LEVELS.join(", ")}`);
          }
        }

        for (const key of PROFILE_KEYS) {
          // Заголовок мініатюри — три рядки по п'ять слів. Спільний перемикач
          // моделі задуманий для двох довгих викликів; тягнути під нього ще й
          // це означало б платити за opus за назву картинки.
          if (key === "thumb") continue;
          if (body.reset) {
            clearProfile(jobId, key);
            continue;
          }
          const patch: { model?: string; effort?: string | null } = {};
          if (typeof body.model === "string" && body.model.trim()) patch.model = body.model.trim();
          if (body.effort !== undefined) patch.effort = body.effort;
          if (Object.keys(patch).length) setProfile(jobId, key, patch);
        }

        publishStateChange(jobId);
        return json({ profiles: listProfiles(jobId) });
      },
    },

    "/api/jobs/:id/calls": (req) => {
      if (!getJob(req.params.id)) return bad("немає такої задачі", 404);
      return json(listCalls(req.params.id));
    },

    "/api/jobs/:id/events": (req) => {
      const jobId = req.params.id;
      if (!getJob(jobId)) return bad("немає такої задачі", 404);

      const after = Number(new URL(req.url).searchParams.get("after") ?? 0);
      let unsubscribe = () => {};

      const stream = new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder();
          const send = (event: unknown) => {
            try {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
            } catch {
              unsubscribe();
            }
          };

          // Спершу історія з бази, потім жива стрічка: вкладка може відкритись
          // посеред двогодинного кроку, і склеювати одне з одним має сервер.
          for (const event of listEvents(jobId, after)) send(event);
          unsubscribe = subscribe(jobId, send);

          const ping = setInterval(() => send({ level: "ping", id: -1 }), 25_000);
          req.signal.addEventListener("abort", () => {
            clearInterval(ping);
            unsubscribe();
            try {
              controller.close();
            } catch {
              /* вже закритий */
            }
          });
        },
        cancel() {
          unsubscribe();
        },
      });

      return new Response(stream, {
        headers: {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive",
        },
      });
    },

    "/api/jobs/:id/approve": {
      POST: async (req) => {
        const jobId = req.params.id;
        const body = (await req.json()) as {
          step: StepKey;
          musicTrack?: string;
          musicMode?: MusicMode;
          musicDurationSec?: number;
        };

        const step = getStep(jobId, body.step);
        if (!step) return bad("немає такого кроку", 404);
        if (step.status !== "waiting" && step.status !== "awaiting_input") {
          return bad(`крок у стані «${step.status}», підтверджувати нічого`);
        }

        if (body.musicMode) patchJob(jobId, { music_mode: body.musicMode });
        if (body.musicTrack) patchJob(jobId, { music_track: body.musicTrack });
        if (body.musicDurationSec !== undefined) {
          patchJob(jobId, { music_duration_sec: body.musicDurationSec });
        }

        setStepInteracted(jobId, body.step);

        if (step.status === "awaiting_input") {
          // Крок ще не працював — повертаємо його в чергу з відповіддю людини.
          setStepStatus(jobId, body.step, "pending");
        } else {
          setStepStatus(jobId, body.step, "done");
        }

        enqueue(jobId);
        return json(jobPayload(jobId));
      },
    },

    "/api/jobs/:id/retry": {
      POST: async (req) => {
        const jobId = req.params.id;
        const body = (await req.json()) as { step?: StepKey };
        const from = body.step ?? "script";
        if (!STEP_KEYS.includes(from)) return bad("невідомий крок");
        // Без цієї перевірки неіснуючий id доходив до черги, а та писала подію
        // на порожній job_id — і сервер падав на зовнішньому ключі.
        if (!getJob(jobId)) return bad("немає такої задачі", 404);

        resetFrom(jobId, from);
        enqueue(jobId);
        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Правка мініатюри.
     *
     * Окремо від `/approve` навмисно: той знімає паузу кроку, а тут ідеться про
     * зміст. Дешеві дії робляться на місці, дорогі — через чергу, бо відеокарта
     * одна й серіалізує її саме черга.
     */
    "/api/jobs/:id/thumb": {
      POST: async (req) => {
        const jobId = req.params.id;
        const job = getJob(jobId);
        if (!job) return bad("немає такої задачі", 404);
        if (!getStep(jobId, "thumb")) return bad("крок не заведено в цій задачі", 404);

        const body = (await req.json()) as {
          title?: string;
          subtitle?: string | null;
          badge?: string | null;
          pick?: number;
          /** Побажання до макета — з ними Клод перемальовує композицію. */
          notes?: string;
          action?: "save" | "recompose" | "redraw" | "suggest";
        };
        const action = body.action ?? "save";

        // Скидати крок під задачею, яка саме працює, означало б переписати
        // рядки з-під прогону — а `enqueue` для неї все одно порожній.
        if (action !== "save" && currentJob() === jobId) {
          return bad("задача працює — дочекайтесь або зупиніть її", 409);
        }

        const state = getState(jobId);
        const patch: JobState = {};

        if (body.title !== undefined) {
          const title = body.title.trim();
          if (!title || title.length > 120) return bad("заголовок має бути від 1 до 120 символів");
          patch.thumbTitle = title;
        }
        if (body.subtitle !== undefined) patch.thumbSubtitle = body.subtitle?.trim() || null;
        if (body.badge !== undefined) patch.thumbBadge = body.badge?.trim() || null;
        if (body.notes !== undefined) patch.thumbNotes = body.notes?.trim() || undefined;

        if (body.pick !== undefined) {
          const total = state.thumbCandidates?.length ?? 0;
          if (!Number.isInteger(body.pick) || body.pick < 0 || body.pick >= total) {
            return bad("немає такого кандидата");
          }
          patch.thumbPick = body.pick;
        }

        if (action === "suggest") {
          try {
            const titles = await suggestTitles(
              {
                jobId,
                key: "thumb",
                signal: AbortSignal.timeout(300_000),
                cost: (usd) => addCost(jobId, "thumb", usd),
              },
              {
                title: job.title,
                description: job.description,
                scriptPath: state.scriptPath,
                current: state.thumbTitle ?? job.title,
              },
            );
            patch.thumbSuggestions = titles;
          } catch (error) {
            return bad(error instanceof Error ? error.message : String(error));
          }
        }

        const next = patchState(jobId, patch);

        if (action === "recompose" || action === "redraw") {
          // `compose` не чіпає Клода й перерендерює лише кадри — саме цим
          // правка заголовка коштує секунди, а не виклик моделі.
          patchState(jobId, { thumbStage: action === "recompose" ? "compose" : "all", thumbCustom: false });
          resetFrom(jobId, "thumb");
          enqueue(jobId);
        } else if (patch.thumbPick !== undefined && next.thumbCandidates?.[patch.thumbPick]) {
          // Кандидати вже на диску: підміна обраного — це копія файлу.
          const chosen = next.thumbCandidates[patch.thumbPick]!;
          if (!job.slug) return bad("у задачі ще немає slug — крок 1 не завершився");
          try {
            const { png, jpg } = await promotePick(thumbPaths(job.slug).outDir, chosen);
            patchState(jobId, { thumbPath: png, thumbJpg: jpg });
          } catch (error) {
            return bad(error instanceof Error ? error.message : String(error));
          }
        }

        // Панель малює артефакти кроку, а не стан, тож їх треба оновити разом.
        const step = getStep(jobId, "thumb");
        if (step) {
          const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
          const fresh = getState(jobId);
          setStepArtifacts(jobId, "thumb", {
            ...artifacts,
            title: fresh.thumbTitle ?? job.title,
            subtitle: fresh.thumbSubtitle ?? null,
            badge: fresh.thumbBadge ?? null,
            pick: fresh.thumbPick ?? 0,
            path: fresh.thumbPath ?? null,
            jpg: fresh.thumbJpg ?? null,
            suggestions: fresh.thumbSuggestions ?? [],
          });
        }

        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Своя мініатюра: файл із комп'ютера замість намальованої.
     *
     * Приходить multipart — це єдине місце в API, куди їде не JSON. Далі все як
     * завжди: той самий `thumb.png` у тій самій теці, тож решта пайплайну про
     * різницю не знає. Крок після цього не перемальовує нічого, поки не
     * натиснуть «перемалювати» явно.
     */
    "/api/jobs/:id/thumb/upload": {
      POST: async (req) => {
        const jobId = req.params.id;
        const job = getJob(jobId);
        if (!job) return bad("немає такої задачі", 404);
        if (!job.slug) return bad("у задачі ще немає slug — крок 1 не завершився");
        if (currentJob() === jobId) return bad("задача працює — дочекайтесь або зупиніть її", 409);

        const form = await req.formData().catch(() => null);
        const file = form?.get("file");
        if (!(file instanceof File)) return bad("потрібен файл у полі file");

        const ext = path.extname(file.name).toLowerCase();
        if (!IMAGE_EXTS.includes(ext)) {
          return bad(`картинка має бути ${IMAGE_EXTS.join(", ")}`);
        }
        if (file.size > 25_000_000) return bad("файл більший за 25 МБ");

        const paths = thumbPaths(job.slug);
        // Оригінал лягає поруч: із нього перескладають, якщо зіпсували кадр.
        const source = path.join(paths.outDir, `upload${ext}`);

        try {
          await mkdir(paths.outDir, { recursive: true });
          await Bun.write(source, file);
          const { png, jpg } = await installCustomThumb(paths.outDir, source);
          patchState(jobId, { thumbPath: png, thumbJpg: jpg, thumbCustom: true });
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }

        const step = getStep(jobId, "thumb");
        if (step) {
          const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
          const fresh = getState(jobId);
          setStepArtifacts(jobId, "thumb", {
            ...artifacts,
            custom: true,
            source,
            path: fresh.thumbPath ?? null,
            jpg: fresh.thumbJpg ?? null,
          });
          // Крок міг узагалі не доходити до роботи — тепер його результат є,
          // і лишається тільки підтвердити.
          if (step.status !== "done") setStepStatus(jobId, "thumb", "waiting");
        }

        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    "/api/jobs/:id/cancel": {
      POST: (req) => {
        cancel(req.params.id);
        return json(jobPayload(req.params.id));
      },
    },

    "/api/jobs/:id/steps/:key": {
      PATCH: async (req) => {
        const key = req.params.key as StepKey;
        if (!STEP_KEYS.includes(key)) return bad("невідомий крок");
        const body = (await req.json()) as { mode?: StepMode };
        if (body.mode !== "auto" && body.mode !== "confirm") return bad("режим auto або confirm");

        setStepMode(req.params.id, key, body.mode);
        publishStateChange(req.params.id);
        return json(jobPayload(req.params.id));
      },
    },

    "/api/studio": {
      GET: async () => json(await studioStatus()),
      POST: async (req) => {
        const body = (await req.json().catch(() => ({}))) as { slug?: string };
        try {
          return json({ running: true, url: await startStudio(body.slug) });
        } catch (err) {
          return bad((err as Error).message, 409);
        }
      },
      DELETE: () => {
        stopStudio();
        return json({ running: false, url: studioUrl() });
      },
    },

    // Стрічки лежать у ~/.claude, а не в керованих проєктах, тож `isReadable`
    // тут не годиться. Єдиний ключ — «цей ідентифікатор є в нашій базі»; без
    // цієї перевірки ендпоінт читав би будь-який файл чужої сесії.
    "/api/sessions/:sid": async (req) => {
      const sid = req.params.sid;
      if (!isKnownSession(sid)) return bad("невідома сесія", 403);

      const params = new URL(req.url).searchParams;
      const before = params.get("before");
      const page = await readSession(sid, {
        before: before === null ? undefined : Number(before),
        limit: Number(params.get("limit") ?? 400),
      });

      return page ? json(page) : bad("стрічку не знайдено на диску", 404);
    },

    "/api/sessions/:sid/raw": async (req) => {
      const sid = req.params.sid;
      if (!isKnownSession(sid)) return bad("невідома сесія", 403);

      const file = await locateSession(sid);
      if (!file) return bad("стрічку не знайдено на диску", 404);
      return new Response(Bun.file(file), {
        headers: { "content-type": "application/x-ndjson" },
      });
    },

    "/api/file": async (req) => {
      const target = new URL(req.url).searchParams.get("path");
      if (!target) return bad("потрібен параметр path");
      if (!isReadable(target)) return bad("шлях поза межами керованих проєктів", 403);

      const file = Bun.file(target);
      if (!(await file.exists())) return bad("немає такого файлу", 404);
      return new Response(file);
    },
  },

  error(err) {
    console.error(err);
    return json({ error: err.message }, 500);
  },
});

const problems = assertProjects();
if (problems.length) {
  console.error("⚠️  проблеми з оточенням:");
  for (const p of problems) console.error("   " + p);
}

resumeInterrupted();

console.log(`yt-content-builder → http://localhost:${server.port}`);
