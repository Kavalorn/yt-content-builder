import { CHARS_PER_SEC } from "@ycb/contracts";
import { exists, writeFile } from "../../../platform/files";
import { videoDirName } from "../domain/naming";
import { BLOCK_MARK } from "../domain/parse/timings";
import {
  getJob,
  getState,
  getStep,
  patchState,
  setStepArtifacts,
} from "../infrastructure/persistence/jobs.repository";
import { publish, publishStateChange } from "./journal";
import { planCheck, readBlocks, type PlanCheck } from "./pipeline/steps/01-script";

/**
 * Правка сценарію руками — просто в картці кроку, поки він чекає «далі».
 *
 * Досі текст можна було правити лише у файлі на диску, редактором, і це
 * працювало тільки за тим самим комп'ютером. Тепер текст приходить із картки,
 * лягає в той самий файл і міряється тим самим чанкером, що й після моделі, —
 * без моделі й без відеокарти. Лічильники картки (символи, блоки, чанки,
 * хвилини) оновлюються одразу: саме за ними вирішують, чи йти далі.
 *
 * Правити можна лише на паузі кроку. Коли озвучка вже пішла, новий текст
 * розійшовся б із тим, що вона начитала, — і ніхто б цього не помітив.
 */

export class ScriptEditError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ScriptEditError";
  }
}

/** Більше — це вже не сценарій ролика, а книжка. */
const MAX_CHARS = 200_000;

/** Блок довший за це чанкер поділить навпіл — і акт перестане збігатися з блоком. */
const BLOCK_SPLIT_AT = 3150;

/**
 * Оцінка без чанкера — коли сервіс озвучки не відповів.
 *
 * Та сама арифметика, що в `q.plan`: блок до 3150 символів — один чанк, довший
 * ріжеться на `max(ceil(n/3150), round(n/2625))`; секунди — з темпу моделі.
 */
function estimate(blocks: string[]): PlanCheck {
  const chars = blocks.reduce((n, b) => n + b.length, 0);
  const chunks = blocks.reduce(
    (n, b) => n + Math.max(Math.ceil(b.length / BLOCK_SPLIT_AT), Math.round(b.length / 2625) || 1),
    0,
  );
  return { chars, chunks, estimatedSec: chars / CHARS_PER_SEC };
}

export async function editScript(jobId: string, raw: unknown): Promise<void> {
  if (!getJob(jobId)) throw new ScriptEditError("немає такої задачі", 404);
  const step = getStep(jobId, "script");
  if (!step) throw new ScriptEditError("у задачі немає кроку сценарію", 404);
  if (step.status !== "waiting") {
    throw new ScriptEditError(
      `сценарій правиться, поки крок чекає на «далі», а зараз він у стані «${step.status}»`,
      409,
    );
  }

  const state = getState(jobId);
  const scriptPath = state.scriptPath;
  if (!scriptPath || state.videoNo === undefined || !(await exists(scriptPath))) {
    throw new ScriptEditError("файлу сценарію немає — перепишіть крок", 409);
  }

  if (typeof raw !== "string") throw new ScriptEditError("текст сценарію має бути рядком", 400);
  const text = raw.replace(/\r\n?/g, "\n").trim();
  if (!text) throw new ScriptEditError("порожній сценарій — озвучувати нічого", 400);
  if (text.length > MAX_CHARS) {
    throw new ScriptEditError(`задовгий сценарій: ${text.length} символів, межа — ${MAX_CHARS}`, 400);
  }

  await writeFile(scriptPath, `${text}\n`);
  const blocks = await readBlocks(scriptPath);

  let check: PlanCheck;
  let guessed = false;
  try {
    check = await planCheck(videoDirName(state.videoNo), scriptPath, AbortSignal.timeout(120_000));
  } catch (error) {
    // Текст уже на диску; без чанкера лічильники — оцінкою, і про це сказано.
    check = estimate(blocks);
    guessed = true;
    publish(
      jobId,
      "script",
      `чанкер озвучки не відповів (${error instanceof Error ? error.message : String(error)}) — довжина оцінена за темпом`,
      "warn",
    );
  }

  let artifacts: Record<string, unknown> = {};
  try {
    artifacts = JSON.parse(step.artifacts_json ?? "{}") as Record<string, unknown>;
  } catch {
    /* биті артефакти — пишемо лічильники заново */
  }
  // Джерела, прочитане й решта звіту моделі лишаються: змінився лише текст.
  setStepArtifacts(jobId, "script", {
    ...artifacts,
    chars: check.chars,
    blocks: blocks.length,
    chunks: check.chunks,
    estimatedSec: Math.round(check.estimatedSec),
    blockChars: blocks.map((b) => b.length),
    editedAt: Date.now(),
  });
  patchState(jobId, { scriptChars: check.chars, scriptBlocks: blocks.length, estimatedSec: check.estimatedSec });

  publish(
    jobId,
    "script",
    `сценарій виправлено вручну: ${check.chars} символів, ${blocks.length} блоків, ${check.chunks} чанків, ` +
      `${guessed ? "≈" : "~"}${Math.round(check.estimatedSec)} с`,
  );
  const oversized = blocks.filter((b) => b.length > BLOCK_SPLIT_AT).length;
  if (oversized > 0) {
    publish(
      jobId,
      "script",
      `${oversized} блок(ів) довші за ${BLOCK_SPLIT_AT} символів — чанкер поділить їх, і акти вже не збігатимуться з блоками (межа блоку — рядок ${BLOCK_MARK})`,
      "warn",
    );
  }
  publishStateChange(jobId);
}
