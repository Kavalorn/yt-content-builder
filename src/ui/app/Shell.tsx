import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { cn } from "@/shared/lib";
import { Separator, TooltipProvider } from "@/shared/ui";
import { EnvBanner } from "@/widgets/env-banner";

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
 */
const NAV: { to: string; label: string; under?: string[] }[] = [
  { to: "/", label: "Задачі", under: ["/jobs", "/new"] },
  { to: "/calendar", label: "Календар" },
  { to: "/thumbs", label: "Мініатюри" },
  { to: "/music", label: "Музика" },
  { to: "/settings", label: "Налаштування" },
];

export function Shell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const isCurrent = (to: string, under: string[] = []) =>
    pathname === to || under.some((p) => pathname === p || pathname.startsWith(p + "/"));

  return (
    <TooltipProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-[1500px] flex-col gap-5 p-4 md:p-6">
        <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <h1 className="text-base font-semibold tracking-tight">
            yt<span className="text-primary">·</span>content
            <span className="text-primary">·</span>builder
          </h1>

          <Separator orientation="vertical" className="hidden h-5 sm:block" />

          <nav className="flex flex-wrap items-center gap-1">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors",
                  isCurrent(item.to, item.under)
                    ? "bg-accent text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <EnvBanner />

        <Outlet />
      </div>
    </TooltipProvider>
  );
}
