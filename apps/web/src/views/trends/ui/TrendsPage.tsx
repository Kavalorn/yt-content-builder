import { useId } from "react";
import { NewspaperIcon, SquarePlayIcon, type LucideIcon } from "lucide-react";
import { Tabs } from "@/shared/ui";
import { useTrendsScreen, type TrendsTab } from "../model/screen";
import { NewsPanel, NewsStatus, NewsTip } from "./NewsTab";
import { VideosPanel, VideosStatus, VideosTip } from "./VideosTab";

/**
 * Тренди ніші: звідки беруться теми для наступного відео.
 *
 * Дві вкладки дивляться в різні боки. «Відео» — що вже зайшло: тренд там не
 * «багато переглядів», а «незвично багато для того, хто це зняв», і медіана
 * каналу перетворює друге на число. «Статті» — про що ще ніхто не зняв. Моделі
 * в жодній немає: усе — арифметика над тим, що джерела й так віддають.
 *
 * У кожної вкладки праворуч те, з чого вона береться: канали ніші біля дошки,
 * джерела біля стрічки. Решту, що колись тут стояло (фрази з назв, підказки
 * пошуку, теми від моделі), прибрано: воно не допомагало вибрати тему, лише
 * відбирало увагу.
 *
 * Шапка — один рядок: заголовок, вкладки й стан відкритої. Вкладки стоять у
 * ній самі, поза вмістом, і це не лише про вигляд: вміст при перемиканні
 * змінюється цілком, і кнопки вкладок, якби жили всередині нього, щоразу
 * створювались би наново й губили б фокус після кожної стрілки.
 *
 * Вкладка й фільтри в кожній запам'ятовуються в браузері (`model/screen.ts`):
 * сюди заходять щодня з тим самим питанням.
 */

const TAB_OPTIONS: { value: TrendsTab; label: string; icon: LucideIcon }[] = [
  { value: "videos", label: "Відео", icon: SquarePlayIcon },
  { value: "news", label: "Статті", icon: NewspaperIcon },
];

export function TrendsPage() {
  const id = useId();
  const tab = useTrendsScreen((s) => s.tab);
  const setTab = useTrendsScreen((s) => s.setTab);
  const videos = tab === "videos";

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="flex items-center gap-1 text-lg font-semibold">
          Тренди ніші
          {videos ? <VideosTip /> : <NewsTip />}
        </h2>

        <Tabs id={id} value={tab} options={TAB_OPTIONS} onChange={setTab} label="Що дивитись" />

        {videos ? <VideosStatus /> : <NewsStatus />}
      </div>

      {videos ? <VideosPanel id={id} /> : <NewsPanel id={id} />}
    </>
  );
}
