import { mkdir } from "node:fs/promises";
import path from "node:path";
import { config, ttsProject } from "../../config";
import { patchJob } from "../../db";
import { refsOf } from "../../refs";
import { runPython } from "../../runners/python";
import { callClaude } from "../claude";
import { scriptPrompt, type ScriptBrief } from "../../prompts/script";
import {
  assetsDir,
  nextVideoNo,
  pascalCase,
  slugify,
  videoDirName,
} from "../naming";
import type { Step, StepContext } from "../types";

/**
 * Крок 1: текст для озвучки. Один виклик Claude і жодного більше.
 *
 * Довжина перевіряється не на око, а тим самим чанкером, який потім різатиме
 * текст на озвучку: `tts_run.py --plan-only` вантажить пакет без моделі й за
 * секунду каже, скільки вийде чанків і скільки секунд аудіо. Промах не
 * переписується автоматично — це був би ще один виклик; він показується в
 * інтерфейсі, і рішення переписати приймає людина кнопкою «Переписати».
 */

type PlanCheck = { chunks: number; chars: number; estimatedSec: number };

async function planCheck(
  ctx: StepContext,
  project: string,
  scriptPath: string,
): Promise<PlanCheck> {
  const res = await runPython<{
    chunks: { id: number; chars: number }[];
    estimate: { chars: number; total: number };
  }>({
    python: config.python.tts,
    script: ttsProject.runner,
    args: ["--project", project, "--plan-only", "--script", scriptPath],
    cwd: ttsProject.root,
    signal: ctx.signal,
    timeoutMs: 300_000,
  });

  return {
    chunks: res.chunks.length,
    chars: res.estimate.chars,
    estimatedSec: res.estimate.total,
  };
}

async function readBlocks(scriptPath: string): Promise<string[]> {
  const text = await Bun.file(scriptPath).text();
  return text
    .split(/^[ \t]*-{3,}[ \t]*$/m)
    .map((b) => b.trim())
    .filter(Boolean);
}

export const scriptStep: Step = {
  key: "script",

  async isDone(ctx) {
    const p = ctx.state.scriptPath;
    return Boolean(p && (await Bun.file(p).exists()));
  },

  async run(ctx) {
    const videoNo = ctx.state.videoNo ?? (await nextVideoNo());
    ctx.patch({ videoNo });

    // Ім'я відео рахується з назви, а не питається в моделі: окремий виклик
    // заради двох рядків не окупається жодною красою.
    if (!ctx.job.slug) {
      const slug = slugify(ctx.job.title) || videoDirName(videoNo);
      const compositionId = pascalCase(slug);
      patchJob(ctx.jobId, { slug, composition_id: compositionId });
      ctx.job.slug = slug;
      ctx.job.composition_id = compositionId;
      ctx.log(`slug: ${slug}, композиція: ${compositionId}`);
    }

    const refs = refsOf(ctx.job.refs_json);
    const b: ScriptBrief = {
      title: ctx.job.title,
      description: ctx.job.description,
      targetSec: ctx.job.target_sec,
      videoDir: videoDirName(videoNo),
      assetsDir: assetsDir(videoNo),
      refs,
    };
    const scriptPath = path.join(b.assetsDir, "script-en.md");
    const project = videoDirName(videoNo);

    await mkdir(b.assetsDir, { recursive: true });
    ctx.log(`відео ${project}, ціль ${ctx.job.target_sec} с`);

    if (refs.length > 0) ctx.log(`джерел: ${refs.length}`);

    /*
     * Що модель справді відкрила. Список джерел у промпті — це прохання, а не
     * факт: сторінка могла не віддатись, і без цього рядка різниця між
     * «прочитано» і «вигадано» лишалась би невидимою до перегляду відео.
     */
    const read = new Set<string>();
    const trace = (name: string, input: unknown) => {
      if (name !== "WebFetch" && name !== "WebSearch") return;
      const url = (input as { url?: string; query?: string } | undefined)?.url;
      const what = url ?? (input as { query?: string } | undefined)?.query;
      if (!what || read.has(what)) return;
      read.add(what);
      ctx.log(`${name === "WebFetch" ? "читаю" : "шукаю"}: ${what}`, "debug");
    };

    ctx.progress({ done: 0, total: 2, message: "пишу текст" });
    await callClaude(ctx, "script", "script", {
      prompt: scriptPrompt(b),
      profile: "script",
      onTool: trace,
    });

    // Мовчазний недобір джерел: половина списку лишилась непрочитаною.
    const missed = refs.filter((r) => ![...read].some((u) => u.startsWith(r.url)));
    if (missed.length > 0) {
      ctx.log(
        `не відкрито ${missed.length} з ${refs.length} джерел: ${missed
          .map((r) => r.url)
          .join(", ")}`,
        "warn",
      );
    }

    if (!(await Bun.file(scriptPath).exists())) {
      throw new Error(`claude не створив ${scriptPath}`);
    }

    ctx.progress({ done: 1, total: 2, message: "міряю довжину" });
    const check = await planCheck(ctx, project, scriptPath);
    const deviation = Math.abs(check.estimatedSec - ctx.job.target_sec) / ctx.job.target_sec;
    ctx.log(
      `сценарій: ${check.chars} символів, ${check.chunks} чанків, ` +
        `~${Math.round(check.estimatedSec)} с (ціль ${ctx.job.target_sec} с, ` +
        `розбіжність ${(deviation * 100).toFixed(1)}%)`,
    );

    const blocks = await readBlocks(scriptPath);
    const oversized = blocks.filter((x) => x.length > 3150).length;
    if (oversized > 0) {
      ctx.log(
        `${oversized} блок(ів) довші за 3150 символів — чанкер поділить їх, ` +
          `і акти вже не збігатимуться з блоками сценарію`,
        "warn",
      );
    }

    ctx.patch({
      scriptPath,
      scriptChars: check.chars,
      scriptBlocks: blocks.length,
      estimatedSec: check.estimatedSec,
    });

    ctx.setArtifacts({
      scriptPath,
      refs,
      refsRead: refs.filter((r) => [...read].some((u) => u.startsWith(r.url))).map((r) => r.url),
      chars: check.chars,
      blocks: blocks.length,
      chunks: check.chunks,
      estimatedSec: Math.round(check.estimatedSec),
      targetSec: ctx.job.target_sec,
      blockChars: blocks.map((x) => x.length),
    });

    ctx.progress({ done: 2, total: 2, message: "готово" });
  },
};
