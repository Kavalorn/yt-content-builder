import { ExternalLinkIcon } from "lucide-react";
import type { AbTest } from "@/shared/api";
import { Button, ErrorNote, InfoTip, Note } from "@/shared/ui";
import { AbCards, keptLine, phaseOf, shortDay } from "@/entities/ab-test";
import { useAbTest } from "@/entities/job";

/**
 * Набір для A/B-тесту — те, що людина переносить у YouTube Studio.
 *
 * Запустити тест звідси не можна: API для нього немає. Тому панель робить усе
 * навколо: дає файли й назви так, щоб їх лишалось завантажити й вставити,
 * веде одразу на це відео в Studio і питає одне — чи тест запущено. Звідси
 * цього не видно, а без цього через два тижні записалось би «лишилась A» про
 * тест, якого не було.
 *
 * Варіант — картинка з назвою під нею, як у стрічці: A, B і C поруч. Назви й
 * порядок правляться будь-коли: у Studio набір однаково переносять руками.
 * Після підсумку підсвічений той варіант, що стоїть на відео, — і при обміні
 * місцями підсвітка їде разом із ним.
 */
export function AbKit({
  jobId,
  test,
  hidden,
  name,
}: {
  jobId: string;
  test: AbTest;
  /** Відео приховане без дати виходу: тест YouTube на ньому не запускається. */
  hidden: boolean;
  /** Початок імені файлів для завантаження. */
  name: string;
}) {
  const ab = useAbTest(jobId);
  const phase = phaseOf(test);
  const busy = ab.isPending;
  const decided = phase === "decided";
  const doing = busy ? ab.variables?.action : null;

  return (
    <div className="grid gap-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className="flex items-center gap-1 text-sm">
          A/B-тест
          <InfoTip label="Як запустити тест">
            <p>
              У Studio — це відео, біля назви чи мініатюри кнопка A/B Testing. Туди завантажують
              мініатюри й вставляють назви звідси.
            </p>
            <p>
              YouTube показує варіанти глядачам порівну й за кілька днів, найдовше за два тижні,
              лишає той, що дав більше часу перегляду.
            </p>
            <p>
              API для тесту немає. Запустивши його, натисніть «Тест запущено»: через два тижні
              панель сама подивиться, що лишилось на відео, і запише це в історію на сторінці
              «Мініатюри».
            </p>
          </InfoTip>
        </b>
        <a
          className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
          href={test.studioUrl}
          target="_blank"
          rel="noreferrer"
        >
          відкрити в Studio <ExternalLinkIcon className="size-3" />
        </a>
      </div>

      {hidden && phase === "ready" && (
        <Note className="text-warning flex items-center gap-1 text-xs">
          Приватне відео YouTube не тестує
          <InfoTip>
            Так пише довідка YouTube: A/B-тест не працює на приватних відео, Shorts і відео для
            дітей. Зробіть відео публічним або заплануйте вихід.
          </InfoTip>
        </Note>
      )}

      <AbCards
        thumbs={test.thumbs}
        titles={test.titles}
        keptThumb={test.keptThumb}
        keptTitle={test.keptTitle}
        decided={decided}
        download={name}
        copy
        edit={{
          disabled: busy,
          onTitles: (titles) => ab.mutate({ action: "retitle", titles }),
          onSwap: (from, to) => ab.mutate({ action: "swap", from, to }),
        }}
      />

      {test.problem && !decided && (
        <Note className="text-warning text-xs">Перевірка не вдалась: {test.problem}</Note>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {phase === "ready" && (
          <Button
            size="sm"
            disabled={busy}
            title="натисніть, коли тест уже йде в Studio"
            onClick={() => ab.mutate({ action: "launch" })}
          >
            Тест запущено
          </Button>
        )}

        {phase === "running" && (
          <>
            <span className="text-muted-foreground text-xs">
              іде з {shortDay(test.launchedAt!)}
              {test.dueAt && ` · підсумок ${shortDay(test.dueAt)}`}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              title="Studio вже показав підсумок — подивитись, що лишилось на відео"
              onClick={() => ab.mutate({ action: "settle" })}
            >
              {doing === "settle" ? "дивлюсь…" : "Уже скінчився"}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => ab.mutate({ action: "reset" })}>
              Скасувати
            </Button>
          </>
        )}

        {phase === "decided" && (
          <>
            <span className="text-sm">
              Лишились: <b className="font-medium">{keptLine(test)}</b>
            </span>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              title="прибрати підсумок і позначку «запущено» — наприклад, щоб тестувати ще раз"
              onClick={() => ab.mutate({ action: "reset" })}
            >
              Скинути
            </Button>
          </>
        )}
      </div>

      <ErrorNote error={ab.error} />
    </div>
  );
}
