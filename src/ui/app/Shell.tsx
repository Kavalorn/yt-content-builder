import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { cx } from "@/shared/lib";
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
    <div className="shell">
      <header className="masthead">
        <h1>
          yt<span>·</span>content<span>·</span>builder
        </h1>

        <nav className="nav">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} className={cx(isCurrent(item.to, item.under) && "on")}>
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <EnvBanner />

      <Outlet />
    </div>
  );
}
