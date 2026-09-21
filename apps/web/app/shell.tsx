"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDaysIcon,
  ImageIcon,
  LayoutListIcon,
  MusicIcon,
  PlayIcon,
  SettingsIcon,
  TrendingUpIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn, countStep } from "@/shared/lib";
import { TooltipProvider } from "@/shared/ui";
import { EnvBanner } from "@/widgets/env-banner";
import { QueuePulse } from "@/widgets/queue-pulse";

/**
 * Рама навколо будь-якого екрана: шапка, навігація, попередження про оточення.
 *
 * Розділи, які людина відкриває сама. Сторінки задачі й створення в навігації
 * немає навмисно: у першу заходять із списку, у другу — кнопкою звідти ж, і
 * обидві мають зрозумілий шлях назад.
 *
 * `under` — адреси, які теж належать розділу, хоч і не збігаються з ним.
 * Сторінка задачі — продовження списку, а не окремий розділ: підсвічувати в
 * навігації треба те, звідки людина прийшла. Через це не годиться готове
 * `activeProps` у `Link`: воно знає лише про власну адресу.
 *
 * Значки — не прикраса: у смузі з пʼяти слів однакової довжини око щоразу
 * читало всі пʼять. Форма впізнається швидше за текст.
 *
 * Поруч із назвою — пульс черги. Він у рамі, а не на сторінці, бо питання «чи
 * зайнята машина» не належить жодному розділу: воно виникає й на календарі, і
 * в каталозі музики. Звідси ж живиться заголовок вкладки — єдине, що видно,
 * коли вкладку згорнули на годину рендеру.
 */
const NAV: { to: string; label: string; icon: LucideIcon; under?: string[] }[] = [
  { to: "/", label: "Задачі", icon: LayoutListIcon, under: ["/jobs", "/new"] },
  { to: "/calendar", label: "Календар", icon: CalendarDaysIcon },
  { to: "/trends", label: "Тренди", icon: TrendingUpIcon, under: ["/trends"] },
  { to: "/thumbs", label: "Мініатюри", icon: ImageIcon },
  { to: "/music", label: "Музика", icon: MusicIcon },
  { to: "/settings", label: "Налаштування", icon: SettingsIcon },
];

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

  const isCurrent = (to: string, under: string[] = []) =>
    pathname === to || under.some((p) => pathname === p || pathname.startsWith(p + "/"));

  return (
    <TooltipProvider>
      <div className="flex min-h-dvh flex-col">
        {/*
         * Шапка липне до верху й розмиває те, що під нею. Прогін довгої задачі
         * — це довга сторінка, і до цього перехід між розділами починався з
         * прокрутки назад угору.
         */}
        <header className="border-border/60 bg-background/75 sticky top-0 z-30 border-b backdrop-blur-md">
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

            <nav className="flex flex-wrap items-center gap-1 sm:ml-auto">
              {NAV.map((item) => {
                const Icon = item.icon;
                const current = isCurrent(item.to, item.under);

                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
                      current
                        ? "bg-primary/10 text-primary ring-primary/20 font-medium ring-1"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
                    )}
                  >
                    <Icon className={cn("size-4", !current && "opacity-70")} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Неонова нитка замість другої лінії межі: під розмиттям сама межа
              майже не читається, а вона тут і відділяє шапку від сторінки. */}
          <div className="via-primary/40 h-px bg-gradient-to-r from-transparent to-transparent" />
        </header>

        <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-5 p-4 md:p-6">
          <EnvBanner />

          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
