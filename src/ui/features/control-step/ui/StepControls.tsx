import type { Job, Step, StepMode } from "@/shared/api";
import { Button, Segmented } from "@/shared/ui";
import {
  useResumeStep,
  useRetryStep,
  useSetStepMode,
  useStopStep,
  useThumb,
} from "@/entities/job";

const MODE_OPTIONS: { value: StepMode; label: string }[] = [
  { value: "auto", label: "авто" },
  { value: "confirm", label: "підтвердити" },
];

/**
 * У мініатюри є третій варіант, і він відповідає на інше питання.
 *
 * `авто` й `підтвердити` кажуть, КОЛИ спинитись; `вручну` — ЧИ взагалі є кого
 * кликати: картинку приносить людина, а крок не чіпає ні Клода, ні Remotion.
 * Перемикач стоїть тут, а не тільки у формі створення, бо ліміт моделі
 * застає задачу вже посеред прогону — і саме тоді потрібен вихід, який не
 * залежить від моделі.
 */
const THUMB_OPTIONS = [...MODE_OPTIONS, { value: "manual", label: "вручну" }] as const;

type ThumbChoice = (typeof THUMB_OPTIONS)[number]["value"];

/**
 * Керування одним кроком: пауза перед наступним, обрив, продовження й перезапуск.
 *
 * Перезапуск доступний і для готового кроку — саме так переписують сценарій,
 * який не сподобався.
 *
 * «Продовжити» й «перезапустити» стоять поруч, бо після обриву питання рівно
 * одне: лишати зроблене чи ні. Продовження вертає задачу в чергу з цього ж
 * місця й нічого не чіпає на диску; перезапуск скидає крок і все, що за ним.
 * Спинену на сороковому шматку озвучку майже завжди хочуть саме продовжити —
 * тому ця кнопка йде першою.
 *
 * «Зупинити» стоїть окремо від зупинки задачі в шапці навмисно. Там спиняють
 * усе відео, тут — одну роботу, що пішла не так: зависла озвучка, рендер із
 * поламаною сценою. Крок після цього лишається з поміткою й кнопкою поруч, тож
 * «обірвати й перезапустити» — це два натискання в одному рядку, а не похід
 * у шапку й назад.
 */
export function StepControls({ job, step }: { job: Job; step: Step }) {
  const setMode = useSetStepMode(job.id);
  const thumb = useThumb(job.id);
  const retry = useRetryStep(job.id);
  const resume = useResumeStep(job.id);
  const stop = useStopStep(job.id);
  const rerunnable = step.status === "failed" || step.status === "done";
  const byHand = step.key === "thumb" && job.thumb_mode === "manual";

  return (
    <>
      {step.key === "thumb" ? (
        <Segmented<ThumbChoice>
          value={byHand ? "manual" : step.mode}
          options={THUMB_OPTIONS}
          disabled={setMode.isPending || thumb.isPending}
          onChange={(choice) => {
            // Режим самого кроку при переході на «вручну» не чіпаємо: з нього
            // ще вертатись, і повертатись треба туди ж, звідки пішли.
            if (choice === "manual") return thumb.mutate({ mode: "manual" });
            // Спершу режим мініатюри, потім режим кроку: два запити навздогін
            // один одному перезаписували б відповідь один одного в кеші.
            if (byHand) {
              thumb.mutate(
                { mode: "design" },
                { onSuccess: () => setMode.mutate({ step: step.key, mode: choice }) },
              );
              return;
            }
            setMode.mutate({ step: step.key, mode: choice });
          }}
        />
      ) : (
        <Segmented
          value={step.mode}
          options={MODE_OPTIONS}
          disabled={setMode.isPending}
          onChange={(mode) => setMode.mutate({ step: step.key, mode })}
        />
      )}

      {/* Відмову тут ніде більше не побачити: рядок кроку панелі не має. */}
      {(thumb.error ?? resume.error) && (
        <span className="text-destructive text-xs">
          {(thumb.error ?? resume.error)!.message}
        </span>
      )}

      {step.status === "running" && (
        <Button
          variant="outline"
          size="sm"
          disabled={stop.isPending}
          onClick={() => stop.mutate(step.key)}
        >
          зупинити
        </Button>
      )}

      {step.status === "failed" && (
        <Button
          variant="outline"
          size="sm"
          disabled={resume.isPending}
          onClick={() => resume.mutate(step.key)}
        >
          продовжити
        </Button>
      )}

      {rerunnable && (
        <Button
          variant="ghost"
          size="sm"
          disabled={retry.isPending}
          onClick={() => retry.mutate(step.key)}
        >
          перезапустити
        </Button>
      )}
    </>
  );
}
