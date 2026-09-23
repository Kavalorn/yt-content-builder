import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Note } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { useTrendBoard } from "@/entities/trend";
import { useActiveChannel } from "@/entities/youtube";
import { TrendDiscover, TrendSources } from "@/widgets/trend-sources";

/**
 * Ніша як список каналів — на власному екрані.
 *
 * Це не те саме заняття, що дивитись на дошку. Дошку відкривають щодня на
 * хвилину: глянути, що зайшло. Список складають раз — сідають на вечір,
 * пробують формулювання, читають описи, вирішують, хто тут справді свій. У
 * бічній колонці поруч із дошкою цим займатись було нічим: видача з двадцяти
 * каналів з описами не влазить у триста вісімдесят пікселів, а дошка збоку
 * лише відволікає від рішення, яке ухвалюється зараз.
 *
 * Порядок колонок саме такий: пошук ліворуч і ширший, бо в нього дивляться, а
 * список праворуч — бо в ньому лише звіряються, чи додалось.
 *
 * Відео сюди майже не веземо (`limit`): цьому екрану потрібні канали, а не
 * дошка. Кілька десятків усе ж беремо — з них рахуються фрази, а фрази тут
 * працюють підказками для пошуку.
 */
export function TrendSourcesPage() {
  const back = useGoBack();
  const { data: board } = useTrendBoard({ limit: 40 });
  // Список — обраного каналу: у кожного свій, і назва стоїть поруч, щоб не
  // складати ніші одного каналу, думаючи, що це інший.
  const { channel } = useActiveChannel();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon />
          назад
        </Button>
        <h2 className="text-lg font-semibold">Канали ніші</h2>
        {channel && <span className="text-sm">для «{channel.title}»</span>}
        {board && (
          <span className="text-muted-foreground text-xs">
            {board.channels.length} у списку · обхід{" "}
            {board.channels.filter((c) => c.enabled).length} каналів за {board.sweep.cost} одиниць
          </span>
        )}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <Card>
          <CardHeader>
            <CardTitle>Знайти канали</CardTitle>
          </CardHeader>
          <CardContent>
            {board ? <TrendDiscover board={board} /> : <Note>читаю список…</Note>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Під наглядом</CardTitle>
          </CardHeader>
          <CardContent>
            {board ? <TrendSources board={board} /> : <Note>читаю список…</Note>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
