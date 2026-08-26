import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Users2Icon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Note } from "@/shared/ui";
import { useBoardPrefs, useTrendBoard, type TrendFilters } from "@/entities/trend";
import { ChannelBar } from "@/entities/youtube";
import { SweepBar, TrendBoard } from "@/widgets/trend-board";
import { NewsPeek } from "@/widgets/news-feed";
import { SearchSuggest, TrendIdeas, TrendPhrases } from "@/widgets/trend-topics";

/**
 * Тренди ніші: звідки беруться теми для наступного відео.
 *
 * Уся сторінка стоїть на одному спостереженні: тренд — це не «багато
 * переглядів», а «незвично багато для того, хто це зняв». Медіана каналу
 * перетворює друге на число, і далі все — арифметика над тим, що YouTube і так
 * віддає. Моделі в цьому ланцюжку немає ніде; вона з'являється хіба що
 * останнім необов'язковим кроком, щоб назвати знайдене словами.
 *
 * Три джерела, і вони різні за природою, тому й стоять окремо. Дошка — що
 * зайшло. Фрази — про що саме, тобто те, що повторюється в різних авторів.
 * Підказки пошуку — якими словами цього шукають; вони єдині тут не коштують
 * квоти взагалі.
 *
 * Складання самого списку каналів живе окремим екраном, і не через тісноту.
 * Це різні заняття з різним ритмом: сюди заходять щодня на хвилину подивитись,
 * що зайшло, а список збирають раз і надовго — з видачею, описами й рішенням
 * про кожен канал. Тут від нього лишилось посилання з лічильником: воно
 * відповідає на єдине питання, яке про список виникає з дошки, — «а чи є там
 * узагалі хтось».
 *
 * Смужка каналу вгорі — не прикраса й не дубль з дошки задач. Обхід іде тим
 * самим ключем і з тієї ж добової квоти, з якої публікуються відео, тож
 * питання «скільки лишилось» належить цій сторінці не менше, ніж кнопці
 * «Опублікувати».
 *
 * Фільтри живуть у стані сторінки, а не в адресі: це не місце, посиланням на
 * яке діляться, — це інструмент, у якому крутять ручки, поки дивляться.
 */
export function TrendsPage() {
  const [filters, setFilters] = useState<TrendFilters>({ sort: "heat", shorts: "none" });

  // Розмір сторінки — не фільтр, а звичка дивитись, і живе він у своєму
  // сховищі: питання міняється щодня, звичка — ні.
  const perPage = useBoardPrefs((s) => s.perPage);
  const { data: board, isLoading } = useTrendBoard({ ...filters, limit: perPage });

  /*
   * Зміна умов повертає на першу сторінку.
   *
   * Третя сторінка старого добору не має нічого спільного з третьою сторінкою
   * нового: після зміни вікна чи сортування там опиниться щось випадкове, і
   * найгірше — воно виглядатиме як відповідь на щойно поставлене питання.
   * Виняток один — сам зсув, бо це і є гортання.
   */
  const patch = (next: Partial<TrendFilters>) =>
    setFilters((prev) => ({ ...prev, ...next, offset: next.offset ?? 0 }));

  return (
    <>
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 className="text-lg font-semibold">Тренди ніші</h2>
        <span className="text-muted-foreground text-xs">
          що зайшло краще, ніж зазвичай заходить у тих самих авторів
        </span>

        <Button variant="outline" size="sm" className="ml-auto" asChild>
          <Link to="/trends/sources">
            <Users2Icon />
            Канали ніші
            {board && (
              <span className="text-muted-foreground">
                {board.channels.length || "порожньо"}
              </span>
            )}
          </Link>
        </Button>
      </div>

      <ChannelBar />

      {board && <SweepBar board={board} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="grid gap-5">
          <TrendBoard
            board={board}
            filters={filters}
            loading={isLoading}
            onFilters={patch}
          />
        </div>

        <div className="grid gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Раніше за відео</CardTitle>
            </CardHeader>
            <CardContent>
              <NewsPeek />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Про що говорять</CardTitle>
            </CardHeader>
            <CardContent>
              {board ? <TrendPhrases board={board} /> : <Note>рахую…</Note>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Як це шукають</CardTitle>
            </CardHeader>
            <CardContent>
              <SearchSuggest />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Теми словами</CardTitle>
            </CardHeader>
            <CardContent>{board ? <TrendIdeas board={board} /> : <Note>чекаю дошку…</Note>}</CardContent>
          </Card>

        </div>
      </div>
    </>
  );
}
