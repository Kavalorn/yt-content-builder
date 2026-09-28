import { useId, type ReactNode } from "react";
import { ChartSplineIcon, NewspaperIcon, SquarePlayIcon, type LucideIcon } from "lucide-react";
import { Tabs, useTabEnter } from "@/shared/ui";
import { TABS, useTrendsScreen, type TrendsTab } from "../model/screen";
import { InterestPanel, InterestStatus, InterestTip } from "./InterestTab";
import { NewsPanel, NewsStatus, NewsTip } from "./NewsTab";
import { VideosPanel, VideosStatus, VideosTip } from "./VideosTab";

/**
 * Тренди ніші: звідки беруться теми для наступного відео.
 *
 * Три вкладки дивляться в різні боки. «Відео» — що вже зайшло: тренд там не
 * «багато переглядів», а «незвично багато для того, хто це зняв», і медіана
 * каналу перетворює друге на число. «Статті» — про що ще ніхто не зняв.
 * «Інтерес» — чи росте сама тема: Вікіпедія й Hacker News по тижнях.
 * Моделі в жодній немає: усе — арифметика над тим, що джерела й так віддають.
 *
 * У кожної вкладки праворуч те, з чого вона береться: канали ніші біля дошки,
 * джерела біля стрічки, теми біля графіка. Решту, що колись тут стояло (фрази з назв, підказки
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
  { value: "interest", label: "Інтерес", icon: ChartSplineIcon },
];

const TIPS: Record<TrendsTab, () => ReactNode> = {
  videos: VideosTip,
  news: NewsTip,
  interest: InterestTip,
};
const STATUSES: Record<TrendsTab, () => ReactNode> = {
  videos: VideosStatus,
  news: NewsStatus,
  interest: InterestStatus,
};

export function TrendsPage() {
  const id = useId();
  const tab = useTrendsScreen((s) => s.tab);
  const setTab = useTrendsScreen((s) => s.setTab);
  const Tip = TIPS[tab];
  const Status = STATUSES[tab];
  const enter = useTabEnter(tab, TABS);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="flex items-center gap-1 text-lg font-semibold">
          Тренди ніші
          <Tip />
        </h2>

        <Tabs id={id} value={tab} options={TAB_OPTIONS} onChange={setTab} label="Що дивитись" />

        <Status />
      </div>

      {/* Ключ вкладкою — щоб вміст заїжджав заново на кожне перемикання. */}
      <div key={tab} className={enter}>
        {tab === "videos" && <VideosPanel id={id} />}
        {tab === "news" && <NewsPanel id={id} />}
        {tab === "interest" && <InterestPanel id={id} />}
      </div>
    </>
  );
}
