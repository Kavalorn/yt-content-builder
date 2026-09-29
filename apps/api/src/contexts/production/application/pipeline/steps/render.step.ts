import { mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { config } from "../../../../../platform/config";
import { exists, fileSize } from "../../../../../platform/files";
import { run } from "../../../../../platform/process";
import { RemotionProject, RemotionStudio, RemotionTemp } from "../../../../media/public-api";
import { PipelineStep, type StepContext } from "../pipeline-step";

const FRAME_PROGRESS = /(?:render|frame)\w*\D+(\d+)\s*\/\s*(\d+)/i;
const ANSI = /\[[0-9;]*m/g;

type Frames = { last: number; total: number };

/**
 * Крок 6: рендер. Remotion малює в headless-Chrome — це CPU, тож
 * `--concurrency` за ядрами. Прогрес — з живого виводу CLI, що
 * перемальовується поверненням каретки.
 */
@Injectable()
export class RenderStep extends PipelineStep {
  readonly key = "render" as const;

  constructor(private readonly studio: RemotionStudio) {
    super();
  }

  override async isDone(ctx: StepContext): Promise<boolean> {
    const p = ctx.state.renderPath;
    return Boolean(p && (await exists(p)));
  }

  async run(ctx: StepContext): Promise<void> {
    const { slug, composition_id: compositionId } = ctx.job;
    if (!slug || !compositionId) throw new Error("немає композиції — крок 5 не завершився");

    // Studio перегляду поруч із рендером ділив би ті самі ядра надвоє.
    this.studio.stop();
    const dropped = RemotionTemp.sweep(ctx.app);
    if (dropped.length > 0) ctx.log(`прибрано ${dropped.length} тек від перерваних прогонів`);

    await mkdir(ctx.app.out, { recursive: true });
    const outFile = path.join(ctx.app.out, `${slug}.mp4`);
    ctx.log(`рендерю ${compositionId} → ${outFile}`);
    ctx.log(`тимчасова тека: ${RemotionTemp.dir(ctx.app)}`, "debug");

    const started = Date.now();
    const frames: Frames = { last: 0, total: 0 };
    const { entry, publicDir } = RemotionProject.args(ctx.app);
    const res = await run(
      "npx",
      ["remotion", "render", entry, compositionId, outFile, publicDir, "--concurrency", String(config.render.concurrency)],
      {
        cwd: RemotionProject.cwd,
        env: RemotionTemp.env(ctx.app),
        shell: true,
        signal: ctx.signal,
        onStdout: (line) => RenderStep.onLine(ctx, line, frames, started),
        onStderr: (line) => {
          const clean = line.replace(ANSI, "").trim();
          if (clean) ctx.log(clean, "debug");
        },
      },
    );

    if (res.code !== 0) {
      throw new Error(`remotion render завершився з кодом ${res.code}:\n` + res.stderr.split("\n").slice(-30).join("\n"));
    }
    if (!(await exists(outFile))) throw new Error(`рендер не створив ${outFile}`);

    const elapsedSec = Math.round((Date.now() - started) / 1000);
    const fps = frames.total ? frames.total / Math.max(elapsedSec, 1) : null;
    ctx.patch({ renderPath: outFile, renderFps: fps ?? undefined });
    ctx.setArtifacts({
      path: outFile,
      bytes: fileSize(outFile),
      frames: frames.total || null,
      elapsedSec,
      fps: fps ? Math.round(fps * 10) / 10 : null,
    });
    ctx.log(
      `готово за ${Math.round(elapsedSec / 60)} хв: ${(fileSize(outFile) / 1e6).toFixed(0)} МБ` +
        (fps ? `, ${fps.toFixed(1)} к/с` : ""),
    );
  }

  private static onLine(ctx: StepContext, line: string, frames: Frames, started: number): void {
    const clean = line.replace(ANSI, "").trim();
    if (!clean) return;
    const m = FRAME_PROGRESS.exec(clean);
    if (!m) {
      ctx.log(clean, "debug");
      return;
    }
    frames.last = Number(m[1]);
    frames.total = Number(m[2]);
    const fps = frames.last / Math.max((Date.now() - started) / 1000, 1);
    ctx.progress({
      done: frames.last,
      total: frames.total,
      etaSec: fps > 0 ? Math.round((frames.total - frames.last) / fps) : undefined,
      message: `кадрів, ${fps.toFixed(1)} к/с`,
    });
  }
}
