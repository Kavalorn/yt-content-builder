import { TriangleAlertIcon } from "lucide-react";
import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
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
 * Кадрів на один більше, ніж актів: останній — усередині кінцівки. Вона не
 * акт, у timeline.csv її немає, і колись саме вона була єдиним шматком відео,
 * який ніхто не бачив до рендеру.
 *
 * Під кадрами — не тільки «Продовжити». Побачити тут кострубате місце й мати
 * єдиним виходом «Переписати все» означало б платити годиною за підпис, що
 * налазить на графік, тож поруч стоїть правка словами.
 */

/** `act-03.png` → «Акт 3», `outro.png` → «Кінцівка»: інакше кадри безіменні. */
function stillLabel(src: string, acts: ScenesArtifacts["acts"]): string {
  const name = src.split(/[\\/]/).pop()?.replace(/\.[a-z]+$/i, "") ?? src;
  const found = /^act-0*(\d+)$/.exec(name);
  if (!found) return name === "outro" ? "Кінцівка" : name;

  const act = Number(found[1]);
  const at = acts?.find((a) => a.act === act)?.start;
  return at === undefined ? `Акт ${act}` : `Акт ${act} · ${fmt.clock(at)}`;
}

export function ScenesReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ScenesArtifacts>(step);
  const compositionId = a.compositionId ?? job.composition_id;
  const failed = step.status === "failed";

  // Правка перезнімає кадри в ті самі файли, тож без мітки часу браузер показав
  // би старі — тобто рівно те місце, яке щойно просили виправити.
  const v = step.finished_at ?? step.started_at ?? 0;

  return (
    <div className="grid gap-4">
      <Stats>
        <Stat label="актів">{a.acts?.length ?? 0}</Stat>
        <Stat label="кадрів">{a.stills?.length ?? 0}</Stat>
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

      {(a.stills?.length ?? 0) > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {a.stills!.map((src) => (
            <figure key={src} className="grid gap-1">
              {/*
                Плитка завширшки з палець — і кадр під неї. Оригінал на два
                мегабайти відкривається за посиланням, коли кадр справді
                розглядають; шістнадцять таких у панелі — це півхвилини
                завантаження заради картинок, які й так видно лише в загальних рисах.
              */}
              <a href={`${fileUrl(src)}&v=${v}`} target="_blank" rel="noreferrer">
                <img
                  src={`${fileUrl(src)}&v=${v}&w=420`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="hover:border-primary/50 w-full rounded-md border transition-colors"
                />
              </a>
              <figcaption className="text-muted-foreground text-xs">
                {stillLabel(src, a.acts)}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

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
 * чіпати, — після чого крок, як завжди, перевіряє збірку й знімає кадри.
 * Найчастіше це рендер кадру, якого лінт не бачить: композиція, яку забули
 * зареєструвати, файл, що падає вже під час рендеру.
 *
 * «Прийняти як є» — ручний вимикач догенерації. Потрібен через те, як
 * виглядає кінець ліміту зовні: виклик, обірваний на півдорозі, і виклик, який
 * усе дописав і аж тоді впрів у ліміт, дають однакову помилку. Крок здебільшого
 * розрізняє їх сам — дивиться, чи всі файли на місці, — але коли не розрізнив,
 * вирішувати має той, хто бачив кадри. Кнопка не оголошує крок готовим і
 * нічого не пропускає. Вона забороняє ВИКЛИКИ: крок так само перевірить збірку
 * й зніме кадри, і композиція, яка не збирається, готовою не стане.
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
                доробить недороблене, решту не чіпатиме. Далі крок, як завжди, перевірить збірку й
                зніме кадри.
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
              Якщо кадри вище вже такі, як треба: крок перевірить збірку, зніме кадри й закінчиться —
              без жодного виклику моделі.
            </p>
            <p>Якщо композиція не збирається, це не допоможе — тоді «Виправити», правка словами або «Переписати».</p>
          </InfoTip>
        </div>
      </div>

      <ErrorNote error={repair.error ?? accept.error} />
    </ActionPanel>
  );
}
