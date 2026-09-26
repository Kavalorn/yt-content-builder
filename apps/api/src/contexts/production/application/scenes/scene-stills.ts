import { mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { exists } from "../../../../platform/files";
import type { Act } from "../../domain/parse/timings";
import { RemotionCli } from "../../infrastructure/remotion/remotion-cli";
import type { StepContext } from "../pipeline/pipeline-step";
import type { SceneBrief } from "../prompts/scenes";
import { SceneWorkspace } from "./scene-workspace";

type Shot = { name: string; at: number };

/**
 * Кадр на акт і на кінцівку — єдина точка, де за пару хвилин видно, що
 * вийшло, перед годинним рендером. Після правки перезнімається лише змінене.
 */
@Injectable()
export class SceneStills {
  constructor(private readonly cli: RemotionCli) {}

  /** `only` — імена кадрів, які змінились; `null` — знімати все. Повертає всі кадри в порядку актів. */
  async shoot(ctx: StepContext, brief: SceneBrief, acts: Act[], only: Set<string> | null, total: number): Promise<string[]> {
    await mkdir(path.join(ctx.app.out, "stills", brief.slug), { recursive: true });
    const shots = SceneStills.shots(brief, acts);

    const plan: Shot[] = [];
    for (const shot of shots) {
      const has = await exists(SceneWorkspace.stillPath(ctx.app, brief.slug, shot.name));
      if (!has || !only || only.has(shot.name)) plan.push(shot);
    }
    if (plan.length < shots.length) ctx.log(`перезнімаю ${plan.length} із ${shots.length} кадрів — решта не змінилась`);

    for (const [i, shot] of plan.entries()) {
      const file = SceneWorkspace.stillPath(ctx.app, brief.slug, shot.name);
      const res = await this.cli.still(ctx.app, brief.compositionId, file, shot.at, ctx.signal);
      if (!res.ok) {
        const tail = res.output.split("\n").slice(-20).join("\n");
        throw new Error(`кадр «${shot.name}» не рендериться, отже і відео не збереться:\n${tail}`);
      }
      ctx.progress({ done: 2, total, message: `кадри: ${i + 1}/${plan.length}` });
    }
    return shots.map((shot) => SceneWorkspace.stillPath(ctx.app, brief.slug, shot.name));
  }

  /** Секунда всередину акта: на самій межі часто ще йде поява попередньої сцени. */
  private static shots(brief: SceneBrief, acts: Act[]): Shot[] {
    return [
      ...acts.map((a) => ({ name: SceneWorkspace.shotName(a.id), at: a.start + Math.min(2, (a.end - a.start) / 2) })),
      // Кінцівка не акт — без власного кадру її вперше бачив би рендер.
      { name: "outro", at: brief.voiceSec + Math.min(2, brief.outroSec / 2) },
    ];
  }
}
