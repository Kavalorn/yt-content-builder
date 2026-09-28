import { Injectable } from "@nestjs/common";
import { ThumbTemplateText, type ThumbValues } from "@ycb/contracts";
import { readText } from "../../../../platform/files";
import type { Job, JobState } from "../../domain/job";

/**
 * Значення змінних шаблону мініатюри — з самої задачі: сценарій із диска,
 * назва й опис. Складає їх спільна функція словника, та сама, що в пісочниці,
 * — щоб прев'ю збігалось із кроком.
 */
@Injectable()
export class ThumbVariables {
  async values(job: Job, state: JobState): Promise<ThumbValues> {
    const script = state.scriptPath ? await readText(state.scriptPath).catch(() => null) : null;
    return ThumbTemplateText.values({
      title: job.title,
      description: job.description,
      // Ручний сценарій теж лягає на диск, але до того лежить у задачі.
      script: script ?? (job.script_text || null),
    });
  }
}
