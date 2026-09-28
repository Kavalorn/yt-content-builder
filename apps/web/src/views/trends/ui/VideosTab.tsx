import { useEffect } from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  InfoTip,
  Note,
  TabPanel,
} from "@/shared/ui";
import { useInterestPrefs } from "@/entities/interest";
import { SweepBar, TrendBoard } from "@/widgets/trend-board";
import { TrendSources } from "@/widgets/trend-sources";
import { useTrendsScreen, useVideosBoard } from "../model/screen";

/**
 * Вкладка «Відео»: дошка того, що вже зайшло, і поруч — ті, за ким дивимось.
 *
 * Список каналів стоїть праворуч так само, як джерела біля стрічки статей: це
 * те, звідки дошка береться, і звірятись із ним доводиться, дивлячись на неї, —
 * «чому цього каналу не видно», «чи додався той, що вчора знайшов». Пошук
 * словами лишився на окремому екрані: видача з описами у вузьку колонку не
 * влазить, а список складають раз, а не щодня.
 */

/** Що означають числа на дошці — ⓘ біля заголовка. */
export function VideosTip() {
  const { data: board } = useVideosBoard();
  return (
    <InfoTip>
      <p>Відео каналів ніші, що зайшли краще, ніж зазвичай заходить у тих самих авторів.</p>
      <ul>
        <li>
          <b className="font-medium">2,5×</b> — у стільки разів більше переглядів, ніж у типового
          відео каналу старшого за {board?.window.matureDays ?? 21} днів.
        </li>
        <li>
          Від 2× — помітно, від 4× — рідкість, від 10× — виняток. Вогник до 10× — жовтий контур,
          від 10× — залитий, від помаранчевого до червоного, від 50× — ще й мерехтить.
        </li>
        <li>
          «/год» — переглядів за годину між двома обходами; зі стрілкою — набирає швидше, ніж у
          середньому за життя.
        </li>
        <li>Клік по назві каналу — лише його відео.</li>
        <li>Вигляд (список, щільний список, сітка), фільтри й сторінка запам'ятовуються.</li>
      </ul>
    </InfoTip>
  );
}

/** Вік даних і ціна оновлення — у рядку шапки. */
export function VideosStatus() {
  const { data: board } = useVideosBoard();
  if (!board) return null;
  // На вузькому екрані поруч із заголовком і вкладками місця на рядок стану
  // немає — він переїжджає на власний рядок під шапкою.
  return <SweepBar board={board} className="order-last basis-full lg:order-0 lg:basis-0" />;
}

export function VideosPanel({ id }: { id: string }) {
  const filters = useTrendsScreen((s) => s.videos);
  const patch = useTrendsScreen((s) => s.patchVideos);
  const { data: board, isLoading, isPlaceholderData } = useVideosBoard();
  const setTab = useTrendsScreen((s) => s.setTab);
  const focusTopic = useInterestPrefs((s) => s.focus);

  /*
   * Збережений фільтр за каналом міг пережити сам канал: його прибрали зі
   * списку або в шапці перемкнули наш канал, а в того ніша своя. Дошка тоді
   * порожня без видимої причини — у виборі каналу такого пункту вже немає.
   */
  const stale =
    board !== undefined &&
    !isPlaceholderData &&
    Boolean(filters.channelId) &&
    !board.channels.some((c) => c.id === filters.channelId);
  useEffect(() => {
    if (stale) patch({ channelId: null });
  }, [stale, patch]);

  return (
    <TabPanel
      id={id}
      value="videos"
      className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
    >
      <TrendBoard
        board={board}
        filters={filters}
        loading={isLoading}
        updating={isPlaceholderData}
        onFilters={patch}
        onTopic={(mark) => {
          focusTopic(mark.id, mark.source);
          setTab("interest");
        }}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1.5">
            Канали ніші
            {board && <span className="font-mono">{board.channels.length}</span>}
          </CardTitle>
          <CardAction>
            <Link
              href="/trends/sources"
              className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
            >
              <SearchIcon className="size-3" />
              знайти
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          {board ? <TrendSources board={board} /> : <Note>читаю список…</Note>}
        </CardContent>
      </Card>
    </TabPanel>
  );
}
