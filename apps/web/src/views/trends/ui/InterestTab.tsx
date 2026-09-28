import { RefreshCwIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, ErrorNote, InfoTip, Note, TabPanel } from "@/shared/ui";
import { cn } from "@/shared/lib";
import { useRefreshInterest } from "@/entities/interest";
import { InterestChart, InterestTopics } from "@/widgets/interest-board";
import { useInterestFeed } from "../model/screen";

/**
 * Вкладка «Інтерес» — свій Google Trends із відкритих джерел.
 *
 * Дві інші вкладки відповідають, що вже зайшло і про що ще ніхто не зняв. Ця —
 * чи росте сама тема: скільки людей читають про неї у Вікіпедії, скільки
 * говорять розробники, скільки користуються пакетом. Модель тут не бере
 * участі, квота YouTube — теж: усе з відкритих API, історія — за два роки.
 *
 * Самостійною сторінкою ця вкладка не задумана. Її головна користь — на дошці
 * відео: тема, що росте, позначена просто на картці, а клік по позначці веде
 * сюди, до її кривої.
 */

/** Що це за графік — ⓘ біля заголовка. */
export function InterestTip() {
  return (
    <InfoTip>
      <p>Чи росте інтерес до тем, які ви додали: по тижнях, за два роки.</p>
      <ul>
        <li>Вікіпедія — скільки читали статтю, Hacker News — скільки говорили.</li>
        <li>Тема, що росте, позначена й на картках відео з нею в назві; клік по позначці — сюди.</li>
        <li>Джерело, період, масштаб і вибрані теми запам'ятовуються.</li>
      </ul>
    </InfoTip>
  );
}

/** Скільки тем ростуть і кнопка «перечитати» — у рядку шапки. */
export function InterestStatus() {
  const { data: board } = useInterestFeed();
  const refresh = useRefreshInterest();
  if (!board) return null;

  const rising = board.topics.filter((t) => t.lead?.rising).length;
  const busy = board.refreshing || refresh.isPending;

  return (
    <div className="order-last flex min-w-0 basis-full flex-wrap items-center gap-x-3 gap-y-1 lg:order-0 lg:flex-1 lg:basis-0">
      <span className="text-muted-foreground text-xs">
        {board.topics.length} тем{rising > 0 && ` · ${rising} ростуть`}
      </span>
      {refresh.data && refresh.data.failed.length > 0 && (
        <span className="text-warning flex items-center gap-1 text-xs">
          не все прочиталось
          <InfoTip>{refresh.data.failed.join("; ")}</InfoTip>
        </span>
      )}
      {/* Одразу за лічильником, а не з правого краю: там поверх шапки висить
          плашка лімітів і накрила б кнопку. */}
      <Button
        size="sm"
        variant="outline"
        disabled={busy || board.topics.length === 0}
        title="перечитати останні дні всіх тем зараз"
        onClick={() => refresh.mutate()}
      >
        <RefreshCwIcon className={cn(busy && "animate-spin")} />
        Оновити
      </Button>
      <ErrorNote error={refresh.error} />
    </div>
  );
}

export function InterestPanel({ id }: { id: string }) {
  const { data: board, isPlaceholderData } = useInterestFeed();

  return (
    <TabPanel
      id={id}
      value="interest"
      className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
    >
      <Card>
        <CardContent className={cn("transition-opacity", isPlaceholderData && "opacity-60")}>
          {board ? <InterestChart board={board} /> : <Note>читаю ряди…</Note>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1.5">
            Теми
            {board && <span className="font-mono">{board.topics.length}</span>}
          </CardTitle>
        </CardHeader>
        <CardContent>{board ? <InterestTopics board={board} /> : <Note>читаю список…</Note>}</CardContent>
      </Card>
    </TabPanel>
  );
}
