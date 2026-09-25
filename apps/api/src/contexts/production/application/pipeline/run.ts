import {
  GATED_STEPS,
  STEP_LANE,
  STEP_TITLES,
  type Lane,
  type StepKey,
  type StepMode,
} from "../../../../platform/config";
import {
  addCost,
  clearRedo,
  getJob,
  getState,
  getStep,
  patchState,
  setJobStatus,
  setStepArtifacts,
  setStepStatus,
} from "../../infrastructure/persistence/jobs.repository";
import { publish, publishStateChange } from "../journal";
import { AssistantBridge, LimitError } from "../../../assistant/public-api";
import { NeedsInput, stoppedStep, type Step, type StepContext } from "./types";
import { appOfJob } from "../video-apps";
import { scriptStep } from "./steps/01-script";
import { voiceStep } from "./steps/02-voice";
import { musicStep } from "./steps/03-music";
import { assetsStep } from "./steps/04-assets";
import { scenesStep } from "./steps/05-scenes";
import { renderStep } from "./steps/06-render";
import { thumbStep } from "./steps/07-thumb";
import { publishStep } from "./steps/08-publish";

/**
 * Конечний автомат пайплайну.
 *
 * Проходить кроки по черзі й на кожному питає не базу, а диск: `isDone` дивиться,
 * чи артефакт уже лежить на місці. Через це перезапуск сервера посеред
 * двогодинної озвучки не коштує нічого — крок, чий wav і .toon уже готові,
 * просто пропускається.
 *
 * Пауза буває двох видів. Крок із режимом `confirm` спиняється ПІСЛЯ роботи, щоб
 * людина глянула на результат. `NeedsInput` спиняє ДО роботи, коли без вибору
 * людини робити нічого (наприклад, треба обрати трек). Прапорець `interacted`
 * розрізняє їх: інакше крок вибору музики спинявся б двічі — спершу заради
 * вибору, потім заради підтвердження вибраного.
 *
 * Прогін іде не по всіх кроках, а по кроках ОДНІЄЇ смуги (`STEP_LANE`). Дійшовши
 * до чужого кроку, автомат не робить його, а повертає `handoff`: черга звільняє
 * слот і ставить задачу в наступну смугу. Робота від цього не подвоюється —
 * слот на сервері однаково один, — але точка, у якій черга може передумати,
 * з'являється: поки задача чекала рендеру, могло дозріти чуже відео, якому
 * лишилась мініатюра на дві хвилини.
 */

const STEPS: Step[] = [
  scriptStep,
  voiceStep,
  musicStep,
  assetsStep,
  scenesStep,
  renderStep,
  thumbStep,
  publishStep,
];

type RunOutcome = "done" | "waiting" | "failed" | "cancelled" | "handoff";

/**
 * Прогрес приходить куди частіше, ніж його варто зберігати: Remotion звітує про
 * кожен кадр, тобто про шість тисяч подій за один рендер. Тому в базу й у стрічку
 * йде не більше одного оновлення на дві секунди — плюс завжди останнє, щоб
 * завершений крок не лишався з написом «574 з 5966».
 */
const PROGRESS_INTERVAL_MS = 2000;

/**
 * Текст помилки для кроку, який обірвали кнопкою.
 *
 * Живе тут, а не в маршруті, бо ставиться з двох місць: звідси — коли крок
 * справді працював, і з `/steps/:key/stop` — коли процесу під ним уже немає,
 * а рядок у базі лишився в `running` після перезапуску сервера.
 */
export const STOPPED_BY_HAND = "зупинено вручну";

function makeContext(
  jobId: string,
  key: StepKey,
  mode: StepMode,
  signal: AbortSignal,
): StepContext {
  const job = getJob(jobId)!;
  let lastProgressAt = 0;

  return {
    job,
    jobId,
    app: appOfJob(job),
    key,
    mode,
    signal,
    state: getState(jobId),
    patch(patch) {
      this.state = patchState(jobId, patch);
    },
    log(message, level = "info") {
      publish(jobId, key, message, level);
    },
    progress(p) {
      const now = Date.now();
      const last = p.total > 0 && p.done >= p.total;
      if (!last && now - lastProgressAt < PROGRESS_INTERVAL_MS) return;
      lastProgressAt = now;

      const parts = [`${p.done}/${p.total}`];
      if (p.message) parts.push(p.message);
      if (p.etaSec !== undefined && p.etaSec > 0) {
        parts.push(`лишилось ~${Math.round(p.etaSec / 60)} хв`);
      }
      publish(jobId, key, `▸ ${parts.join(" · ")}`, "progress" as "info");
    },
    cost(usd) {
      addCost(jobId, key, usd);
    },
    setArtifacts(artifacts) {
      setStepArtifacts(jobId, key, artifacts);
    },
  };
}

export async function runJob(
  jobId: string,
  signal: AbortSignal,
  lane: Lane,
): Promise<RunOutcome> {
  /*
   * Тести: задача стає в чергу, але конвеєр не рушає.
   *
   * Перевірка тут, у самому прогоні, а не підміною модуля: підміна залежить від
   * того, хто кого імпортував першим, і одного разу черга вже бачила
   * справжній прогін, поки тест бачив підмінений. Ціна тієї помилки — справжній
   * `claude` на підписці й тека зі сценарієм у робочій відео-аппі на кожен
   * прогін тестів.
   */
  if (process.env.YCB_NO_PIPELINE === "1") return "waiting";

  setJobStatus(jobId, "running");
  publishStateChange(jobId);

  for (const step of STEPS) {
    if (signal.aborted) {
      setJobStatus(jobId, "cancelled");
      publishStateChange(jobId);
      return "cancelled";
    }

    const record = getStep(jobId, step.key);
    // Крок, заведений після створення задачі. Догін у `db.ts` це лікує, але
    // страховка лишається: новий ключ не має валити двогодинний прогін.
    if (!record) {
      publish(jobId, step.key, `крок «${step.key}» не заведено в цій задачі — пропускаю`, "warn");
      continue;
    }
    if (record.status === "done" || record.status === "skipped") continue;

    /*
     * Крок чужої смуги — цей прогін тут і закінчується.
     *
     * Перевірка стоїть саме тут: після пропуску зробленого (інакше задача, у
     * якої вся смуга вже пройдена, віддавала б слот, так його й не використавши)
     * і ДО перевірки на паузу — бо крок, що чекає людину, має стати в чергу
     * СВОЄЇ смуги, з її пріоритетом, а не рахуватись паузою в цій.
     */
    if (STEP_LANE[step.key] !== lane) return "handoff";

    if (record.status === "waiting" || record.status === "awaiting_input") {
      // Чекаємо людину — задача не рухається, поки не натиснуть.
      setJobStatus(jobId, "waiting");
      publishStateChange(jobId);
      return "waiting";
    }

    const title = STEP_TITLES[step.key];
    const ctx = makeContext(jobId, step.key, record.mode, signal);

    // Ручний перезапуск переважує диск: `redo` виставляє `resetFrom`.
    const alreadyDone = record.redo === 0 && Boolean(await step.isDone?.(ctx));

    /*
     * Дозвіл на ЗАПУСК дорогого кроку.
     *
     * Питати про рендер після рендеру пізно: година відеокарти вже витрачена.
     * Тому кроки зі списку `GATED_STEPS` у режимі «підтвердити» спиняються ще
     * до роботи — і спиняються ще раз після неї, вже щоб показати результат.
     *
     * Перевірка йде після `isDone`: просити дозвіл на роботу, якої не буде,
     * означало б смикати людину заради рядка «артефакти вже на місці».
     */
    const gated = GATED_STEPS.includes(step.key);

    if (!alreadyDone && gated && record.mode === "confirm" && record.started_ok === 0) {
      publish(jobId, step.key, `${title}: чекаю дозволу на запуск`);
      setStepStatus(jobId, step.key, "awaiting_input");
      setJobStatus(jobId, "waiting");
      publishStateChange(jobId);
      return "waiting";
    }

    setStepStatus(jobId, step.key, "running");
    publishStateChange(jobId);

    try {
      if (alreadyDone) {
        publish(jobId, step.key, `${title}: артефакти вже на місці, пропускаю`);
      } else {
        publish(jobId, step.key, `${title}: почав`);
        await step.run(ctx);
      }
      clearRedo(jobId, step.key);
      // Крок пройшов — минулий ліміт більше нічого не означає.
      AssistantBridge.limits.clear(jobId);
    } catch (err) {
      if (err instanceof NeedsInput) {
        publish(jobId, step.key, `${title}: ${err.message}`, "warn");
        setStepStatus(jobId, step.key, "awaiting_input");
        setJobStatus(jobId, "waiting");
        publishStateChange(jobId);
        return "waiting";
      }

      if (signal.aborted) {
        /*
         * Обрив буває двох видів, і слід від них різний.
         *
         * Зупинили задачу — крок повертається в `pending`: продовження почне
         * його заново, і писати про це нічого. Зупинили САМЕ ЦЕЙ крок — лишаємо
         * помітку: інакше натиснуте «зупинити» виглядало б як тиха відмова, а
         * крок без `failed` не показав би кнопку «перезапустити».
         *
         * Ключ звіряємо, бо між натисканням і прильотом обриву крок міг
         * змінитись — тоді помітка дісталась би не тому, кого спиняли.
         */
        if (stoppedStep(signal) === step.key) {
          publish(jobId, step.key, `${title}: ${STOPPED_BY_HAND}`, "warn");
          setStepStatus(jobId, step.key, "failed", STOPPED_BY_HAND);
        } else {
          setStepStatus(jobId, step.key, "pending");
        }

        setJobStatus(jobId, "cancelled");
        publishStateChange(jobId);
        return "cancelled";
      }

      const message = (err as Error).message ?? String(err);

      /*
       * Ліміт моделі — не поломка, а пауза. Задача однаково лишається впалою і
       * видимою, але з міткою «коли пробувати далі»: за нею вартовий підніме її
       * з ЦЬОГО ж кроку, коли ліміт відпустить.
       *
       * Мітку ставимо незалежно від галочки: її вмикають і після того, як усе
       * стало, і тоді ці задачі мають підхопитись без ручного перезапуску.
       */
      const limited = err instanceof LimitError || LimitError.matches(message);
      if (limited) {
        const retryAt = AssistantBridge.limits.mark(jobId, message);
        const when = new Date(retryAt).toLocaleTimeString("uk-UA");
        publish(
          jobId,
          step.key,
          AssistantBridge.limits.autoResume()
            ? `${title}: ліміт моделі — спробую далі після ${when}`
            : `${title}: ліміт моделі. Автопродовження вимкнене — увімкніть його в налаштуваннях`,
          "warn",
        );
      } else {
        publish(jobId, step.key, `${title}: помилка — ${message}`, "error");
      }

      setStepStatus(jobId, step.key, "failed", message);
      setJobStatus(jobId, "failed", message);
      publishStateChange(jobId);
      return "failed";
    }

    // Підтвердження просимо лише в того, хто ще нічого не відповідав на цьому кроці.
    if (record.mode === "confirm" && record.interacted === 0) {
      publish(jobId, step.key, `${title}: чекаю підтвердження`);
      setStepStatus(jobId, step.key, "waiting");
      setJobStatus(jobId, "waiting");
      publishStateChange(jobId);
      return "waiting";
    }

    setStepStatus(jobId, step.key, "done");
    publish(jobId, step.key, `${title}: готово`);
    publishStateChange(jobId);
  }

  setJobStatus(jobId, "done");
  publish(jobId, null, "усі кроки пройдені");
  publishStateChange(jobId);
  return "done";
}
