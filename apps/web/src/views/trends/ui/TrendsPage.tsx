import { useState } from "react";
import Link from "next/link";
import { Users2Icon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, InfoTip } from "@/shared/ui";
import { useBoardPrefs, useTrendBoard, type TrendFilters } from "@/entities/trend";
import { SweepBar, TrendBoard } from "@/widgets/trend-board";
import { NewsPeek } from "@/widgets/news-feed";

/**
 * Тренди ніші: звідки беруться теми для наступного відео.
 *
 * Уся сторінка стоїть на одному спостереженні: тренд — це не «багато
 * переглядів», а «незвично багато для того, хто це зняв». Медіана каналу
 * перетворює друге на число, і далі все — арифметика над тим, що YouTube і так
 * віддає. Моделі в цьому ланцюжку немає.
 *
 * Поруч лише два джерела, і вони дивляться в різні боки. Дошка — що вже
 * зайшло; «раніше за відео» — про що ще ніхто не зняв. Решту, що колись тут
 * стояло (фрази з назв, підказки пошуку, теми від моделі), прибрано: воно не
 * допомагало вибрати тему, лише відбирало увагу в дошки.
 *
 * Шапка — один рядок: вік даних, ціна оновлення й шлях до списку каналів.
 * Складання самого списку живе окремим екраном, бо це інше заняття з іншим
 * ритмом: сюди заходять щодня на хвилину, а список збирають раз і надовго.
 *
 * Фільтри живуть у стані сторінки, а не в адресі: це не місце, посиланням на
 * яке діляться, — це інструмент, у якому крутять ручки, поки дивляться.
 */
export function TrendsPage() {
  const [filters, setFilters] = useState<TrendFilters>({ sort: "heat", shorts: "none" });

  // Розмір сторінки — не фільтр, а звичка дивитись, і живе він у своєму
  // сховищі: питання міняється щодня, звичка — ні.
  const perPage = useBoardPrefs((s) => s.perPage);
  const { data: board, isLoading, isPlaceholderData } = useTrendBoard({ ...filters, limit: perPage });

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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="flex items-center gap-1 text-lg font-semibold">
          Тренди ніші
          <InfoTip>
            <p>Відео каналів ніші, що зайшли краще, ніж зазвичай заходить у тих самих авторів.</p>
            <ul>
              <li>
                <b className="font-medium">2,5×</b> — у стільки разів більше переглядів, ніж у
                типового відео каналу старшого за {board?.window.matureDays ?? 21} днів.
              </li>
              <li>
                Від 2× — помітно, від 4× — рідкість, від 10× — виняток. Вогник до 10× — жовтий
                контур, від 10× — залитий, від помаранчевого до червоного, від 50× — ще й
                мерехтить.
              </li>
              <li>
                «/год» — переглядів за годину між двома обходами; зі стрілкою — набирає
                швидше, ніж у середньому за життя.
              </li>
              <li>Клік по назві каналу — лише його відео.</li>
              <li>Вигляд — список, щільний список або сітка — перемикається справа й запам'ятовується.</li>
            </ul>
          </InfoTip>
        </h2>

        {/* На вузькому екрані поруч із заголовком місця на рядок стану немає —
            він переїжджає на власний рядок під шапкою. */}
        {board && (
          <SweepBar board={board} className="order-last basis-full md:order-0 md:basis-0" />
        )}

        <Button variant="outline" size="sm" asChild>
          <Link href="/trends/sources">
            <Users2Icon />
            Канали ніші
            {board && (
              <span className="text-muted-foreground">{board.channels.length || "порожньо"}</span>
            )}
          </Link>
        </Button>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <TrendBoard
          board={board}
          filters={filters}
          loading={isLoading}
          updating={isPlaceholderData}
          onFilters={patch}
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1">
              Раніше за відео
              <InfoTip>Свіжі новини з джерел ніші, про які ще ніхто з каналів не зняв.</InfoTip>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <NewsPeek />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
