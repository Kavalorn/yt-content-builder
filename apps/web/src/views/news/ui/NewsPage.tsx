import { useState } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Note } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { useNewsBoard, type NewsFilters } from "@/entities/news";
import { useActiveChannel } from "@/entities/youtube";
import { NewsFeed, NewsSources } from "@/widgets/news-feed";

/**
 * Раніше за відео.
 *
 * Екран заведено після заміру, а не з віри. На восьми останніх відео ніші двоє
 * знайшлись на Hacker News за вісім і чотири дні до виходу — «DeepSeek V4 Pro»
 * і стаття про математику й моделі. Решта були власними кутами: поїздка в MIT,
 * добірка, роздум. Тобто випередження існує, але приблизно для половини тем, і
 * обіцяти більше немає підстав.
 *
 * Через це головна колонка тут — не новина, а те, чи вже зняли про неї відео.
 * Сама новина цінності не має: вона й так відкрита в сусідній вкладці. Цінність
 * у поєднанні «багато уваги» + «ніхто ще не брався».
 *
 * Число випередження внизу — виміряне, а не обіцяне. Ми знаємо, коли побачили
 * новину, і бачимо, коли вийшло перше відео про неї; за місяць спостережень
 * там буде правда саме про вашу нішу.
 */
export function NewsPage() {
  const back = useGoBack();
  const [filters, setFilters] = useState<NewsFilters>({ status: "open", sort: "heat" });
  const { data: board, isLoading } = useNewsBoard(filters);
  // Стрічка — обраного каналу: свої джерела й своя ніша, з якою звіряється «чи зняли».
  const { channel } = useActiveChannel();

  const patch = (next: Partial<NewsFilters>) => setFilters((prev) => ({ ...prev, ...next }));

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon />
          назад
        </Button>
        <h2 className="text-lg font-semibold">Раніше за відео</h2>
        {channel && <span className="text-sm">для «{channel.title}»</span>}
        {board && (
          <span className="text-muted-foreground text-xs">
            {board.counts.open} вільних · {board.counts.starting} починають ·{" "}
            {board.counts.covered} зайнято
          </span>
        )}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <NewsFeed board={board} filters={filters} onFilters={patch} loading={isLoading} />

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
            <CardContent>{board ? <Lead board={board} /> : <Note>рахую…</Note>}</CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

/**
 * Власне випередження, виміряне на своїх даних.
 *
 * Єдине чесне число про всю цю затію, і воно з'являється не одразу: щоб його
 * порахувати, потрібні новини, які вже перетворились на відео в ніші. Поки
 * таких мало, показуємо, скільки саме, а не округлюємо натяк до факту.
 */
function Lead({ board }: { board: import("@/shared/api").NewsBoard }) {
  if (board.channels === 0) {
    return (
      <Note className="text-sm">
        Немає каналів ніші — міряти нема з чим. Стрічка працює, але колонка «чи вже зняли»
        поки що завжди каже «ніхто», бо порівнювати нема з ким.
      </Note>
    );
  }

  if (board.lead.samples === 0) {
    return (
      <Note className="text-sm">
        Жодна новина зі стрічки ще не перетворилась на відео в ніші. Число з'явиться саме —
        нічого робити не треба, лише почекати кілька тижнів.
      </Note>
    );
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-baseline gap-2">
        <b className="font-mono text-2xl">{board.lead.medianDays}</b>
        <span className="text-muted-foreground text-sm">
          днів медіанного випередження над відео
        </span>
      </div>
      <Note className="text-xs">
        Порахувано на {board.lead.samples}{" "}
        {board.lead.samples === 1 ? "випадку" : "випадках"}, коли новина зі стрічки згодом
        стала відео в ніші.
        {board.lead.samples < 10 &&
          " Менше десятка — це ще не статистика, а натяк: не робіть із цього висновків."}
      </Note>
    </div>
  );
}
