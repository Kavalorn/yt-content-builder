import { mkdir } from "node:fs/promises";
import path from "node:path";
import { config, myVideo } from "../../config";
import { parseTimelineCsv, type Act } from "../../parse/timings";
import { parseToon } from "../../parse/toon";
import { sharedApi } from "../../parse/shared-api";
import { run } from "../../runners/proc";
import {
  scenesFixPrompt,
  scenesPrompt,
  scenesRepairPrompt,
  type SceneBrief,
  type SceneFacts,
} from "../../prompts/scenes";
import { LimitError } from "../../runners/claude";
import { callClaude } from "../claude";
import { assetsDir, videoDirName } from "../naming";
import type { Step, StepContext } from "../types";

/**
 * Крок 5: сцени Remotion. Один виклик Claude на все відео.
 *
 * Виклик пише timeline, Main, реєстрацію в Root і всі сцени, а лінт ганяє сам —
 * це вимога промпту, а не окреме звернення. Ми після нього лише перевіряємо, що
 * складається, і рендеримо по кадру на акт: це єдина точка, де за пару хвилин
 * видно, що вийшло, перед рендером, який іде годину.
 *
 * Ознака готовності — саме кадри. Вони останні в ланцюжку, тож перезапуск
 * сервера посеред роботи не оголосить крок зробленим, маючи на диску композицію
 * без сцен. Це коштувало живого багу: Remotion падає цілком, `Root.tsx` збирає
 * всі відео разом, і один відсутній файл сцени гасить решту композицій.
 */

const OUTRO_SEC = 7;

async function brief(ctx: StepContext): Promise<SceneBrief> {
  const videoNo = ctx.state.videoNo!;
  const slug = ctx.job.slug!;
  const dir = assetsDir(videoNo);

  return {
    title: ctx.job.title,
    description: ctx.job.description,
    slug,
    compositionId: ctx.job.composition_id!,
    videoDir: videoDirName(videoNo),
    assetsDir: dir,
    scriptPath: ctx.state.scriptPath!,
    toonPath: path.join(dir, path.basename(ctx.state.toonPath ?? "")),
    timelineCsvPath: path.join(dir, "timeline.csv"),
    srcDir: path.join(myVideo.src, slug),
    voiceStatic: `audio/${slug}-voice.wav`,
    bedStatic: `audio/${slug}-bed.mp3`,
    bedVolume: config.music.bedVolume,
    voiceSec: ctx.state.voiceSec!,
    outroSec: OUTRO_SEC,
  };
}

async function readActs(b: SceneBrief): Promise<Act[]> {
  const file = Bun.file(b.timelineCsvPath);
  if (!(await file.exists())) return [];
  return parseTimelineCsv(await file.text());
}

const stillPath = (slug: string, name: string) =>
  path.join(myVideo.out, "stills", slug, `${name}.png`);

const actStill = (slug: string, act: number) =>
  stillPath(slug, `act-${String(act).padStart(2, "0")}`);

/**
 * Факти, які раніше модель добувала з диска сама.
 *
 * Обидва розбори м'які: не вийшло — повертаємо порожнє, і промпт сам
 * переходить на старі шляхи. Крок не має падати через кривий `.toon` за
 * годину до рендеру, коли озвучка вже записана.
 */
async function facts(b: SceneBrief, ctx: StepContext): Promise<SceneFacts> {
  const out: SceneFacts = { sentences: [], sharedApi: "" };

  const toon = Bun.file(b.toonPath);
  if (await toon.exists()) {
    out.sentences = parseToon(await toon.text()).sentences;
  }
  if (out.sentences.length === 0) {
    ctx.log(`не читаються таймінги ${b.toonPath} — модель шукатиме їх сама`, "warn");
  }

  out.sharedApi = await sharedApi(path.join(myVideo.src, "shared"));
  if (!out.sharedApi) {
    ctx.log("не зібрався довідник src/shared — модель читатиме файли сама", "warn");
  }

  return out;
}

/**
 * Інструменти, яких на цьому кроці не буде.
 *
 * Опис кожного інструмента лежить у системному промпті, а системний промпт
 * читається на КОЖНОМУ ході — на цьому кроці їх під сотню. Тож інструмент, яким
 * не скористались жодного разу, все одно оплачується сотню разів.
 *
 * Заміряно на порожньому виклику: як є — 41 інструмент і 29 730 токенів
 * системного промпту; з цим списком і `--strict-mcp-config` — 9 інструментів і
 * 16 311. Тринадцять тисяч токенів на хід за те, чим композиція не
 * користується: конектори облікового запису (Google Drive приїжджає в headless
 * сам собою), керування іншими сесіями, крони, воркдері, нотифікації.
 *
 * `Task` у цьому списку окремо шкідливий: підагент заводить власний контекст
 * поверх нашого й множить вартість там, де ділити роботу нема на що — композиція
 * одна. `WebSearch` і `WebFetch` зайві, бо сцени малюються з начитки, а вона вже
 * в промпті.
 *
 * Лишається рівно те, чим крок працює: файли, пошук, оболонка, список справ — і
 * `Skill`, бо в `my-video/.claude/skills/` лежать довідки по Remotion.
 */
const OFF = [
  "Task",
  "WebSearch",
  "WebFetch",
  "Artifact",
  "CronCreate",
  "CronDelete",
  "CronList",
  "DesignSync",
  "EnterWorktree",
  "ExitWorktree",
  "ListAgents",
  "Monitor",
  "NotebookEdit",
  "PowerShell",
  "PushNotification",
  "RemoteTrigger",
  "ReportFindings",
  "ScheduleWakeup",
  "SendMessage",
  "TaskOutput",
  "TaskStop",
];

async function lint(ctx: StepContext): Promise<{ ok: boolean; output: string }> {
  const res = await run("npm", ["run", "lint"], {
    cwd: myVideo.root,
    shell: true,
    signal: ctx.signal,
    timeoutMs: 900_000,
  });
  return { ok: res.code === 0, output: `${res.stdout}\n${res.stderr}`.trim() };
}

export const scenesStep: Step = {
  key: "scenes",

  async isDone(ctx) {
    const slug = ctx.job.slug;
    if (!slug || ctx.state.videoNo === undefined) return false;

    const csv = path.join(assetsDir(ctx.state.videoNo), "timeline.csv");
    const file = Bun.file(csv);
    if (!(await file.exists())) return false;

    const acts = parseTimelineCsv(await file.text());
    if (acts.length === 0) return false;

    for (const act of acts) {
      if (!(await Bun.file(actStill(slug, act.id)).exists())) return false;
    }
    // Кінцівка теж має кадр: вона не акт, і без цього єдиний шматок відео, який
    // ніхто не бачив до рендеру, — саме вона.
    return Bun.file(stillPath(slug, "outro")).exists();
  },

  async run(ctx) {
    if (!ctx.state.voiceSec || !ctx.job.slug || !ctx.job.composition_id) {
      throw new Error("немає озвучки або ідентифікатора — попередні кроки не завершились");
    }

    const b = await brief(ctx);
    const acts = await readActs(b);
    if (acts.length === 0) throw new Error(`не читається ${b.timelineCsvPath}`);

    ctx.log(`${acts.length} актів, ${b.voiceSec.toFixed(1)} с озвучки`);

    const mainPath = path.join(b.srcDir, "Main.tsx");
    const total = 3;

    const trace = (name: string, input: unknown) => {
      const f = input as { file_path?: string } | undefined;
      if ((name === "Write" || name === "Edit") && f?.file_path) {
        ctx.log(`${name}: ${path.basename(f.file_path)}`, "debug");
      }
    };

    const known = await facts(b, ctx);
    const built = await Bun.file(mainPath).exists();

    if (!built) {
      ctx.progress({ done: 0, total, message: "будую композицію" });
      await callClaude(ctx, "scenes", "scenes", {
        prompt: scenesPrompt(b, acts, known),
        profile: "scenes",
        disallowedTools: OFF,
        strictMcpConfig: true,
        onTool: trace,
      });

      if (!(await Bun.file(mainPath).exists())) {
        throw new Error(`не створено ${mainPath}`);
      }
    }

    /*
     * Правка, замовлена словами: «в акті 3 підпис налазить на графік».
     *
     * Це не перезапуск кроку. Композиція збирається, кадри людина подивилась —
     * і бачить одне місце, яке треба поправити. Переписувати заради нього все
     * означало б викинути годину роботи й отримати нове відео замість
     * виправленого, тож модель дістає рівно ці слова й нічого більше.
     *
     * Знімаємо замовлення ЛИШЕ після вдалого виклику. Ліміт посеред правки
     * лишає її на місці: крок після відновлення почнеться спочатку, і без цього
     * він перевірив би типи, відрендерив кадри й оголосив зроблене готовим —
     * тільки правки в ньому не було б.
     */
    const fix = ctx.state.scenesFix?.trim();

    if (fix && !built) {
      ctx.log("композицію щойно написано наново — правка з минулого разу вже ні про що", "warn");
      ctx.patch({ scenesFix: undefined });
    } else if (fix) {
      ctx.progress({ done: 0, total, message: "вношу правку" });
      ctx.log(`правка: ${fix}`);

      await callClaude(ctx, "scenes-fix", "scenes", {
        prompt: scenesFixPrompt(b, acts, fix),
        profile: "scenes",
        disallowedTools: OFF,
        strictMcpConfig: true,
        onTool: trace,
      });

      ctx.patch({
        scenesFix: undefined,
        scenesFixLog: [...(ctx.state.scenesFixLog ?? []), { at: Date.now(), text: fix }].slice(-20),
      });
    }

    /*
     * Лінт агент ганяє сам — це вимога промпту. Але наявність `Main.tsx` не
     * означає, що робота дійшла до кінця: виклик буває обірваний посеред
     * редагування — скінчився ліміт сесії, впав процес, зупинили прогін. На
     * диску тоді лишається timeline, який імпортує сцену під старим ім'ям, і
     * акт із недописаною змінною.
     *
     * Раніше це був глухий кут: `Main.tsx` на місці, отже модель більше не
     * кличемо; лінт падає, крок падає — і так на кожному перезапуску, вічно.
     * Тому зламану композицію віддаємо назад моделі разом із виводом лінта.
     * Спроби рахуємо: якщо два звернення поспіль не зійшлися, справа не в
     * дрібниці, і далі це вже спалювання грошей.
     */
    const REPAIRS = 2;

    for (let attempt = 0; ; attempt++) {
      ctx.progress({ done: 1, total, message: "перевіряю типи" });
      const checked = await lint(ctx);

      if (checked.ok) {
        ctx.log(attempt === 0 ? "lint пройшов" : `lint пройшов після ${attempt} лагоджень`);
        break;
      }

      const tail = checked.output.split("\n").slice(-40).join("\n");

      if (attempt >= REPAIRS) {
        throw new Error(`композиція не збирається після ${REPAIRS} спроб полагодити:\n${tail}`);
      }

      ctx.log(
        `композиція не збирається — прошу полагодити (спроба ${attempt + 1} з ${REPAIRS})`,
        "warn",
      );
      ctx.log(tail, "debug");

      try {
        await callClaude(ctx, "scenes-repair", "scenes", {
          prompt: scenesRepairPrompt(b, tail, known),
          profile: "scenes",
          disallowedTools: OFF,
          strictMcpConfig: true,
          onTool: trace,
        });
      } catch (error) {
        // Ліміт — не поламаний код, і лагодити тут нічого. Кажемо про це прямо,
        // щоб людина не шукала помилку в композиції.
        if (error instanceof LimitError) {
          throw new Error(
            `ліміт моделі вичерпано, композиція лишилась недобудованою: ${error.message}. ` +
              "Перезапустіть крок, коли ліміт відновиться — недороблене доробиться, " +
              "заново все не переписуватиметься.",
          );
        }
        throw error;
      }
    }

    const stillsDir = path.join(myVideo.out, "stills", b.slug);
    await mkdir(stillsDir, { recursive: true });
    const stills: string[] = [];

    // Кінцівка йде останнім кадром. Вона не акт, тож у timeline.csv її нема, —
    // і саме тому на ній горіло: композиція збиралась, кадри актів виходили, а
    // кінцівку вперше бачив рендер, годину потому. Тут вона коштує двох хвилин.
    const shots: { name: string; at: number }[] = [
      // Секунда всередину акта: на самій межі часто ще йде поява попередньої сцени.
      ...acts.map((a) => ({
        name: `act-${String(a.id).padStart(2, "0")}`,
        at: a.start + Math.min(2, (a.end - a.start) / 2),
      })),
      { name: "outro", at: b.voiceSec + Math.min(2, b.outroSec / 2) },
    ];

    for (const shot of shots) {
      const file = stillPath(b.slug, shot.name);
      const res = await run(
        "npx",
        ["remotion", "still", b.compositionId, file, "--frame", String(Math.round(shot.at * 30))],
        { cwd: myVideo.root, shell: true, signal: ctx.signal, timeoutMs: 600_000 },
      );
      if (res.code === 0) {
        stills.push(file);
      } else {
        // Кадр не вийшов — це не косметика, а зламаний рендер на цьому відрізку.
        const tail = `${res.stderr || res.stdout}`.split("\n").slice(-20).join("\n");
        throw new Error(
          `кадр «${shot.name}» не рендериться, отже і відео не збереться:\n${tail}`,
        );
      }
      ctx.progress({ done: 2, total, message: `кадри: ${stills.length}/${shots.length}` });
    }

    ctx.patch({ stills });
    ctx.setArtifacts({
      srcDir: b.srcDir,
      compositionId: b.compositionId,
      acts: acts.map((a) => ({ act: a.id, start: a.start, end: a.end })),
      stills,
      // Панель малює артефакти, а не стан: без цього список внесених правок
      // зникав би з екрана рівно тоді, коли крок їх вносить.
      fixes: ctx.state.scenesFixLog ?? [],
    });

    ctx.progress({ done: 3, total, message: "готово" });
  },
};
