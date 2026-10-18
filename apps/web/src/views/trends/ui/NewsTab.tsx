import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, InfoTip, Note, TabPanel } from "@/shared/ui";
import { NewsFeed, NewsSources } from "@/widgets/news-feed";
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
 * Звірки «чи вже зняли про це відео» тут немає: вона шукала збіг рідкісних
 * слів у назвах відео ніші й виявилась марною — прибрана 2026-10-10.
 */

/** Що це за стрічка — ⓘ біля заголовка. */
export function NewsTip() {
  return (
    <InfoTip>
      <p>Свіжі новини з джерел ніші.</p>
      <p>Дзвіночок біля джерела — його нові матеріали приходять у Telegram (бот — у налаштуваннях).</p>
      <p>Порядок, відбори й сторінка запам'ятовуються.</p>
    </InfoTip>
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

      <Card>
        <CardHeader>
          <CardTitle>Джерела</CardTitle>
        </CardHeader>
        <CardContent>
          {board ? (
            <NewsSources
              board={board}
              selected={filters.sourceId ?? null}
              onSelect={(sourceId) => patch({ sourceId })}
            />
          ) : (
            <Note>читаю список…</Note>
          )}
        </CardContent>
      </Card>
    </TabPanel>
  );
}
