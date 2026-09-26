import { Injectable } from "@nestjs/common";
import { readText } from "../../../../platform/files";
import { PythonServiceClient } from "../../../media/public-api";
import { Timeline } from "../../domain/parse/timings";

export type PlanCheck = { chunks: number; chars: number; estimatedSec: number };

/**
 * Довжина тексту — тим самим чанкером, що потім різатиме його на озвучку:
 * `tts /plan` за секунду каже, скільки вийде чанків і секунд аудіо.
 */
@Injectable()
export class ScriptMeter {
  constructor(private readonly services: PythonServiceClient) {}

  async plan(project: string, scriptPath: string, signal: AbortSignal): Promise<PlanCheck> {
    const res = await this.services.call<{
      chunks: { id: number; chars: number }[];
      estimate: { chars: number; total: number };
    }>(
      "tts",
      "plan",
      { project, script: scriptPath },
      // Розбиття тексту моделі не чіпає — відеокарта тут не потрібна.
      { signal, timeoutMs: 300_000, gpu: false },
    );
    return { chunks: res.chunks.length, chars: res.estimate.chars, estimatedSec: res.estimate.total };
  }

  async blocks(scriptPath: string): Promise<string[]> {
    return (await readText(scriptPath))
      .split(Timeline.BLOCK_SPLIT)
      .map((b) => b.trim())
      .filter(Boolean);
  }
}
