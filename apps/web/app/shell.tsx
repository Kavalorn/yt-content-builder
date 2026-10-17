"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlayIcon } from "lucide-react";
import { countStep } from "@/shared/lib";
import { TooltipProvider } from "@/shared/ui";
import { ChannelSwitcher } from "@/features/switch-channel";
import { EnvBanner } from "@/widgets/env-banner";
import { QueuePulse } from "@/widgets/queue-pulse";
import { UsageDock } from "@/widgets/usage-dock";
import { PageTransition } from "./page-transition";
import { SectionNav } from "./section-nav";

/**
 * Рама навколо будь-якого екрана: шапка, навігація, попередження про оточення.
 *
 * Смуга розділів винесена в `section-nav.tsx`, а самі розділи — у `sections.ts`:
 * список читає не лише вона, а й перехід між сторінками, якому треба знати,
 * котрий розділ лівіший.
 *
 * Поруч із назвою — пульс черги. Він у рамі, а не на сторінці, бо питання «чи
 * зайнята машина» не належить жодному розділу: воно виникає й на календарі, і
 * в каталозі музики. Звідси ж живиться заголовок вкладки — єдине, що видно,
 * коли вкладку згорнули на годину рендеру.
 *
 * Справа — перемикач каналів, з тієї ж причини: обраний канал вирішує, що
 * видно на кожному екрані, а не на одному.
 */

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  /*
   * Рахуємо власні переходи заради кнопки «назад» на сторінках, які
   * відкривають із двох різних місць. Перша адреса — це вхід, а не перехід:
   * із неї назад веде вже не в застосунок.
   */
  const entered = useRef(false);
  useEffect(() => {
    if (entered.current) countStep();
    else entered.current = true;
  }, [pathname]);

  /*
   * Висота шапки — у змінну `--shell-top`: під неї липнуть шапки таблиць.
   * Число не стале — на вузькому вікні шапка переноситься у два рядки.
   */
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const root = document.documentElement;
    const keep = () => root.style.setProperty("--shell-top", `${el.offsetHeight}px`);
    keep();
    const watch = new ResizeObserver(keep);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <TooltipProvider>
      <div className="flex min-h-dvh flex-col">
        {/*
         * Шапка липне до верху й розмиває те, що під нею. Прогін довгої задачі
         * — це довга сторінка, і до цього перехід між розділами починався з
         * прокрутки назад угору.
         */}
        <header
          ref={header}
          className="border-border/60 bg-background/75 sticky top-0 z-30 border-b backdrop-blur-md"
        >
          <div className="mx-auto flex w-full max-w-[1500px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-2.5 md:px-6">
            <Link href="/" className="group flex items-center gap-2.5">
              <span className="from-primary to-success text-primary-foreground grid size-8 place-items-center rounded-lg bg-gradient-to-br shadow-[0_0_20px_-6px_var(--primary)] transition-transform duration-200 group-hover:scale-105">
                <PlayIcon className="size-3.5 translate-x-px fill-current" />
              </span>
              <span className="text-base leading-none font-semibold tracking-tight">
                yt<span className="text-primary mx-px">·</span>content
                <span className="text-primary mx-px">·</span>
                <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                  builder
                </span>
              </span>
            </Link>

            <QueuePulse />

            <SectionNav />

            <ChannelSwitcher />
          </div>

          {/* Неонова нитка замість другої лінії межі: під розмиттям сама межа
              майже не читається, а вона тут і відділяє шапку від сторінки. */}
          <div className="via-primary/40 h-px bg-gradient-to-r from-transparent to-transparent" />
        </header>

        {/*
          * Обріз по горизонталі — через перегортання: сторінка заїжджає збоку,
          * і на вузькому вікні той зсув на мить виставляв би смугу прокрутки
          * унизу. `clip`, а не `hidden`: він нічого не робить прокручуваним і
          * не чіпає липку шапку, яка лишилась зовні.
          */}
        <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-5 overflow-x-clip p-4 md:p-6">
          <EnvBanner />

          <PageTransition>{children}</PageTransition>
        </main>

        {/* Баланс і ліміти — поза потоком, праворуч, на кожному екрані: гроші й
            ліміт підписки закінчуються не на якомусь одному розділі. */}
        <UsageDock />
      </div>
    </TooltipProvider>
  );
}
