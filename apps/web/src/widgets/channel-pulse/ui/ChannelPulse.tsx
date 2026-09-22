import type { AnalyticsBoard } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { LineChart, Note, type Point } from "@/shared/ui";

/**
 * Підсумок каналу: три числа й дві криві.
 *
 * Числа — це стан, криві — рух, і на сторінці потрібні обидва: «1 240
 * підписників» не каже, добре це чи погано, а «+12 за добу» без самого числа не
 * має масштабу.
 *
 * Криві дві, а не одна на дві лінії. Підписники й перегляди відрізняються на
 * три порядки, і спільне полотно вимагало б двох вертикальних осей — а те, як
 * їх вирівняти, нічим не задано. Така пара завжди малює зв'язок, якого в даних
 * немає; два полотна поруч кажуть те саме й не брешуть.
 */

/** Приріст: знак несе колір, а не сам знак — мінус на темному губиться. */
function Delta({ value, unit }: { value: number | null; unit: string }) {
  if (value === null) {
    return <span className="text-muted-foreground text-xs">порівняти ще нема з чим</span>;
  }

  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        value > 0 ? "text-success" : value < 0 ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {fmt.delta(value)} {unit} за добу
    </span>
  );
}

function Tile({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-card grid gap-1 rounded-lg border p-4">
      <span className="text-muted-foreground text-xs">{label}</span>
      {/*
        * Пропорційні цифри навмисно: `tabular-nums` дає кожній ширину нуля, і на
        * такому кеглі число розповзається. Вирівнювати тут нема чого — плитки
        * стоять поруч, а не стовпчиком.
        */}
      <b className="text-2xl leading-none font-semibold">{value}</b>
      {children}
    </div>
  );
}

export function ChannelPulse({ board }: { board: AnalyticsBoard }) {
  const { totals, history } = board;

  const subs: Point[] = history.map((h) => ({ label: h.day, value: h.subs }));
  const views: Point[] = history.map((h) => ({ label: h.day, value: h.views }));

  /*
   * Крива з однієї точки — не крива. Сказати про це словами чесніше, ніж
   * показати порожній прямокутник: історія тут не береться з YouTube, вона
   * накопичується щоденними знімками, і в перший день її просто немає.
   */
  const thin = board.days < 2;

  return (
    <section className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label="Підписники" value={totals.subs === null ? "приховані" : fmt.whole(totals.subs)}>
          <Delta value={totals.subsDay} unit="" />
        </Tile>
        <Tile label="Переглядів усього" value={fmt.whole(totals.views)}>
          <Delta value={totals.viewsDay} unit="" />
        </Tile>
        <Tile label="Відео на каналі" value={fmt.whole(totals.videos)}>
          {board.pace !== null && (
            <span className="text-muted-foreground text-xs tabular-nums">
              типове бере {fmt.whole(board.pace)} переглядів за добу
            </span>
          )}
        </Tile>
      </div>

      {thin ? (
        <Note>
          Крива почнеться завтра: YouTube віддає лише сьогоднішні підсумки, тож історія
          складається з наших щоденних знімків. Сьогодні знімок перший.
        </Note>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="bg-card grid gap-2 rounded-lg border p-4">
            <h3 className="text-sm font-medium">Підписники</h3>
            <LineChart points={subs} format={fmt.whole} />
          </div>
          <div className="bg-card grid gap-2 rounded-lg border p-4">
            <h3 className="text-sm font-medium">Перегляди каналу</h3>
            <LineChart points={views} format={fmt.whole} />
          </div>
        </div>
      )}
    </section>
  );
}
