import { TriangleAlertIcon } from "lucide-react";
import type { Job, Step } from "@/shared/api";
import { fmt } from "@/shared/lib";
import {
  ActionPanel,
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ErrorNote,
  InfoTip,
  Note,
  Stat,
  Stats,
} from "@/shared/ui";
import { useAcceptScenes, useRepairScenes } from "@/entities/job";
import { StudioPreview } from "@/features/preview-composition";
import { artifactsOf, type ScenesArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { ScenesFix } from "./ScenesFix";

/**
 * Композиція перед рендером.
 *
 * Під переглядом — не тільки «Продовжити». Побачити тут кострубате місце й
 * мати єдиним виходом «Переписати все» означало б платити годиною за підпис,
 * що налазить на графік, тож поруч стоїть правка словами.
 */
export function ScenesReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ScenesArtifacts>(step);
  const compositionId = a.compositionId ?? job.composition_id;
  const failed = step.status === "failed";

  return (
    <div className="grid gap-4">
      <Stats>
        <Stat label="актів">{a.acts?.length ?? 0}</Stat>
      </Stats>

      {/*
        Дві речі, які інакше лишились би невидимими, хоч і коштують грошей.
        Перша — що ліміт прийшов уже після роботи й догенерації не було. Друга
        — що композицію провели через крок без моделі взагалі.
      */}
      {a.limitedAfterWork && (
        <Note>Ліміт прийшов уже після роботи — решту крок дорахував сам</Note>
      )}
      {a.accepted && <Note>Прийнято як є — модель на цьому кроці не кликали</Note>}
      {job.state.scenesAccepted && !failed && (
        <Note>Прийнято як є — крок доробляється без моделі</Note>
      )}
      {job.state.scenesRepair && !failed && <Note>Модель лагодить композицію за помилкою</Note>}

      {failed && <FailedActions job={job} step={step} />}

      {compositionId && <StudioPreview compositionId={compositionId} jobId={job.id} />}

      <ScenesFix job={job} step={step} />

      {!failed && (
        <ContinueBar
          jobId={job.id}
          step={step}
          info="Перегляд вище показує все відео зі звуком. Рендер займе близько години, тож дивитись краще зараз."
        />
      )}
    </div>
  );
}

/**
 * Що робити зі збоєм кроку.
 *
 * «Виправити» віддає помилку моделі кроку: та отримує її текст і промпт
 * лагодження — знайти причину, доробити недороблене, нічого зайвого не
 * чіпати, — після чого крок, як завжди, перевіряє збірку й реєстрацію.
 * Найчастіше це те, чого лінт не бачить: композиція, яку забули
 * зареєструвати, файл, що падає вже під час рендеру.
 *
 * «Прийняти як є» — ручний вимикач догенерації. Потрібен через те, як
 * виглядає кінець ліміту зовні: виклик, обірваний на півдорозі, і виклик, який
 * усе дописав і аж тоді впрів у ліміт, дають однакову помилку. Крок здебільшого
 * розрізняє їх сам — дивиться, чи всі файли на місці, — але коли не розрізнив,
 * вирішувати має той, хто бачив перегляд. Кнопка не оголошує крок готовим і
 * нічого не пропускає. Вона забороняє ВИКЛИКИ: крок так само перевірить збірку,
 * і композиція, яка не збирається, готовою не стане.
 */
function FailedActions({ job, step }: { job: Job; step: Step }) {
  const accept = useAcceptScenes(job.id);
  const repair = useRepairScenes(job.id);
  // Черга на сервері одна: поки задача в роботі, дій не приймуть — і кнопки
  // мають гаснути одразу, а не після 409 у відповідь.
  const busy =
    accept.isPending || repair.isPending || job.status === "running" || job.status === "pending";

  return (
    <ActionPanel>
      {step.error && (
        <Alert variant="warning">
          <TriangleAlertIcon />
          <AlertTitle>Крок не дійшов до кінця</AlertTitle>
          <AlertDescription className="break-words whitespace-pre-wrap">
            {fmt.plain(step.error)}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {step.error && (
          <div className="flex items-center gap-1">
            <Button disabled={busy} onClick={() => repair.mutate()}>
              {repair.isPending ? "віддаю моделі…" : "Виправити"}
            </Button>
            <InfoTip>
              <p>
                Модель кроку отримає текст цієї помилки й полагодить композицію: знайде причину,
                доробить недороблене, решту не чіпатиме. Далі крок, як завжди, перевірить збірку.
              </p>
              <p>
                Це виклик моделі кроку — він витрачає ліміт так само, як правка словами. Не
                допомогло — можна натиснути ще раз: модель побачить уже нову помилку.
              </p>
            </InfoTip>
          </div>
        )}

        <div className="flex items-center gap-1">
          <Button variant="outline" disabled={busy} onClick={() => accept.mutate()}>
            {accept.isPending ? "приймаю…" : "Прийняти як є"}
          </Button>
          <InfoTip>
            <p>
              Якщо в перегляді вже все як треба: крок перевірить збірку й закінчиться — без жодного
              виклику моделі.
            </p>
            <p>Якщо композиція не збирається, це не допоможе — тоді «Виправити», правка словами або «Переписати».</p>
          </InfoTip>
        </div>
      </div>

      <ErrorNote error={repair.error ?? accept.error} />
    </ActionPanel>
  );
}
