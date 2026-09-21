import { mkdir } from "node:fs/promises";
import path from "node:path";
import { config, videoApp } from "../../../../../platform/config";
import { run } from "../../../../../platform/process";
import { stopStudio } from "../../../../media/public-api";
import { remotionEnv, remotionTemp, sweepRemotionTemp } from "../../../../media/public-api";
import type { Step } from "../types";
import { bfile } from "../../../../../platform/bunfile";

/**
 * Крок 6: рендер.
 *
 * Remotion малює кадри в headless-Chrome, тобто впирається в CPU, а не в GPU —
 * тому `--concurrency` за числом ядер, і тому цей крок нічим не конфліктує з
 * моделями, які щойно звільнили відеопам'ять.
 *
 * Прогрес витягується з живого виводу CLI: він перемальовується поверненням
 * каретки, і саме заради нього LineSplitter уміє різати по `\r`.
 */

const FRAME_PROGRESS = /(?:render|frame)\w*\D+(\d+)\s*\/\s*(\d+)/i;

export const renderStep: Step = {
  key: "render",

  async isDone(ctx) {
    const p = ctx.state.renderPath;
    return Boolean(p && (await bfile(p).exists()));
  },

  async run(ctx) {
    const slug = ctx.job.slug;
    const compositionId = ctx.job.composition_id;
    if (!slug || !compositionId) throw new Error("немає композиції — крок 5 не завершився");

    // Studio перегляду тримає власний бандлер і браузер; лишити його поруч із
    // рендером означає ділити ті самі шістнадцять ядер надвоє.
    stopStudio();

    const dropped = sweepRemotionTemp();
    if (dropped.length > 0) ctx.log(`прибрано ${dropped.length} тек від перерваних прогонів`);

    await mkdir(videoApp.out, { recursive: true });
    const outFile = path.join(videoApp.out, `${slug}.mp4`);

    ctx.log(`рендерю ${compositionId} → ${outFile}`);
    // Видно в логу кроку — щоб не гадати після падіння, чи підміна TEMP жива.
    ctx.log(`тимчасова тека: ${remotionTemp}`, "debug");
    const started = Date.now();
    let lastFrame = 0;
    let totalFrames = 0;

    const res = await run(
      "npx",
      [
        "remotion",
        "render",
        compositionId,
        outFile,
        "--concurrency",
        String(config.render.concurrency),
      ],
      {
        cwd: videoApp.root,
        env: remotionEnv(),
        shell: true,
        signal: ctx.signal,
        onStdout: (line) => {
          const clean = line.replace(/\[[0-9;]*m/g, "").trim();
          if (!clean) return;

          const m = FRAME_PROGRESS.exec(clean);
          if (m) {
            lastFrame = Number(m[1]);
            totalFrames = Number(m[2]);
            const elapsed = (Date.now() - started) / 1000;
            const fps = lastFrame / Math.max(elapsed, 1);
            ctx.progress({
              done: lastFrame,
              total: totalFrames,
              etaSec: fps > 0 ? Math.round((totalFrames - lastFrame) / fps) : undefined,
              message: `кадрів, ${fps.toFixed(1)} к/с`,
            });
            return;
          }
          ctx.log(clean, "debug");
        },
        onStderr: (line) => {
          const clean = line.replace(/\[[0-9;]*m/g, "").trim();
          if (clean) ctx.log(clean, "debug");
        },
      },
    );

    if (res.code !== 0) {
      throw new Error(
        `remotion render завершився з кодом ${res.code}:\n` +
          res.stderr.split("\n").slice(-30).join("\n"),
      );
    }

    const file = bfile(outFile);
    if (!(await file.exists())) throw new Error(`рендер не створив ${outFile}`);

    const elapsedSec = Math.round((Date.now() - started) / 1000);
    const fps = totalFrames ? totalFrames / Math.max(elapsedSec, 1) : null;

    ctx.patch({ renderPath: outFile, renderFps: fps ?? undefined });
    ctx.setArtifacts({
      path: outFile,
      bytes: file.size,
      frames: totalFrames || null,
      elapsedSec,
      fps: fps ? Math.round(fps * 10) / 10 : null,
    });

    ctx.log(
      `готово за ${Math.round(elapsedSec / 60)} хв: ${(file.size / 1e6).toFixed(0)} МБ` +
        (fps ? `, ${fps.toFixed(1)} к/с` : ""),
    );
  },
};
