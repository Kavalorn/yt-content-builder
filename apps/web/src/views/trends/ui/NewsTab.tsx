import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, InfoTip, Note, TabPanel } from "@/shared/ui";
import { NewsFeed, NewsLead, NewsSources } from "@/widgets/news-feed";
import { useNewsFeed, useTrendsScreen } from "../model/screen";

/**
 * Вкладка «Статті» — раніше за відео.
 *
 * Вкладку заведено після заміру, а не з віри. На восьми останніх відео ніші
 * двоє знайшлись на Hacker News за вісім і чотири дні до виходу — «DeepSeek V4
 * Pro» і стаття про математику й моделі. Решта були власними кутами: поїздка в
 * MIT, добірка, роздум. Тобто випередження існує, але приблизно для половини
 * тем, і обіцяти більше немає підстав.
 *
 * Через це головна колонка тут — не новина, а те, чи вже зняли про неї відео.
 * Сама новина цінності не має: вона й так відкрита в сусідній вкладці. Цінність
 * у поєднанні «багато уваги» + «ніхто ще не брався».
 *
 * Число випередження праворуч — виміряне, а не обіцяне. Ми знаємо, коли
 * побачили новину, і бачимо, коли вийшло перше відео про неї; за місяць
 * спостережень там буде правда саме про вашу нішу.
 */

/** Що це за стрічка — ⓘ біля заголовка. */
export function NewsTip() {
  return (
    <InfoTip>
      <p>Свіжі новини з джерел ніші, про які ще ніхто з каналів не зняв.</p>
      <p>Вигляд, фільтри й сторінка запам'ятовуються.</p>
    </InfoTip>
  );
}

/** Скільки тем вільні, а скільки вже розібрали, — у рядку шапки. */
export function NewsStatus() {
  const { data: board } = useNewsFeed();
  if (!board) return null;
  return (
    <span className="text-muted-foreground text-xs">
      {board.counts.open} вільних · {board.counts.starting} починають · {board.counts.covered}{" "}
      зайнято
    </span>
  );
}

export function NewsPanel({ id }: { id: string }) {
  const filters = useTrendsScreen((s) => s.news);
  const patch = useTrendsScreen((s) => s.patchNews);
  const { data: board, isLoading, isPlaceholderData } = useNewsFeed();

  // Збережене джерело могло зникнути — прибрали його чи перемкнули канал, у
  // якого джерела свої. Тоді стрічка порожня без видимої причини.
  const stale =
    board !== undefined &&
    !isPlaceholderData &&
    Boolean(filters.sourceId) &&
    !board.sources.some((s) => s.id === filters.sourceId);
  useEffect(() => {
    if (stale) patch({ sourceId: null });
  }, [stale, patch]);

  return (
    <TabPanel
      id={id}
      value="news"
      className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
    >
      <NewsFeed
        board={board}
        filters={filters}
        onFilters={patch}
        loading={isLoading}
        updating={isPlaceholderData}
      />

      <div className="grid gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Джерела</CardTitle>
          </CardHeader>
          <CardContent>
            {board ? <NewsSources board={board} /> : <Note>читаю список…</Note>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Скільки фори це дає</CardTitle>
          </CardHeader>
          <CardContent>{board ? <NewsLead board={board} /> : <Note>рахую…</Note>}</CardContent>
        </Card>
      </div>
    </TabPanel>
  );
}
