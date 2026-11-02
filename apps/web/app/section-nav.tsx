"use client";

import { Fragment, useEffect, useRef, useState, type PointerEvent } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRightIcon, ChevronDownIcon } from "lucide-react";
import { cn } from "@/shared/lib";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";
import { GROUPS, IDEAS, SECTIONS, sectionOf, warmAll, warmSection, type SectionGroup } from "./sections";

/**
 * Смуга розділів у шапці.
 *
 * Підсвітка тут — не властивість пункту, а окрема плашка, яка між ними
 * переїжджає. Різниця не косметична: коли фон просто перемикався з одного
 * пункту на інший, око не встигало простежити, куди він подівся, і щоразу
 * заново шукало, де ж ти зараз. Плашка, що їде, показує перехід сама — і їде
 * тим самим рухом, що й сторінка під нею.
 *
 * Їде вона на клацання, а не на приїзд сторінки. Це різні моменти: сторінка
 * приходить, коли довантажиться її код, і чекати на нього мовчки означає, що
 * натиснуте не озвалось нічим. Плашка рушає одразу — ще до того, як є що
 * показувати, — і ця мить різниці і є вся відповідь на «воно взагалі
 * почулося?».
 *
 * Розміри плашка знімає з живого пункту, а не рахує з тексту: пункти
 * переносяться на другий рядок на вузькому вікні, і будь-яка арифметика по
 * довжині підпису там розійшлася б із правдою. Звідси й спостерігач розміру —
 * перенесення не подія, про яку хтось повідомляє.
 *
 * Жирності в поточного пункту немає навмисно, хоч вона й напрошується: від неї
 * підпис ширшає, сусіди роз'їжджаються, і плашка їде до пункту, який тим часом
 * сам зсувається вбік. Колір і плашка кажуть те саме, нічого не розхитуючи.
 */

/** Де стоїть поточний пункт — у координатах самої смуги. */
type Box = { x: number; y: number; w: number; h: number };

/**
 * Пункт, у який зараз їдуть.
 *
 * Питати про це може лише те, що живе всередині самого посилання, — звідси
 * окремий порожній вузол замість поля. Малює він нічого: його робота — сказати
 * смузі, що клацнули саме сюди, поки сторінка ще їде.
 */
function Aiming({ at, mark }: { at: number; mark: (i: number | null) => void }) {
  const { pending } = useLinkStatus();

  useEffect(() => {
    if (!pending) return;
    mark(at);
    // Прибирається воно тоді ж, коли приїжджає сторінка: адреса й очікування
    // міняються одним кроком, тому плашка не встигає смикнутись назад.
    return () => mark(null);
  }, [pending, at, mark]);

  return null;
}

/** Однаковий вигляд пункту смуги — і посилання, і кнопки групи. */
const itemClass = (lit: boolean) =>
  cn(
    "group relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors duration-200",
    lit ? "text-primary" : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
  );

/**
 * Значок поточного розділу більший на десяту — рівно стільки, щоб різниця
 * читалась боковим зором і не помічалась прямим.
 */
const iconClass = (lit: boolean) =>
  cn(
    "size-4 motion-safe:transition motion-safe:duration-200",
    lit ? "scale-110" : "opacity-70 group-hover:opacity-100",
  );

/** Скільки меню чекає, поки курсор перейде з кнопки на список: між ними щілина. */
const HOVER_CLOSE_MS = 150;

/**
 * Меню, відкрите наведенням, не забирає фокус собі: курсор, що пройшов над
 * смугою, висмикував би його з поля, у якому саме друкують. Radix передає
 * `onOpenAutoFocus` униз до `FocusScope`, але в типах меню його не оголошує —
 * звідси обхід типу. Якщо Radix колись його перестане передавати, меню просто
 * знову братиме фокус, як до цього.
 */
const KEEP_FOCUS = { onOpenAutoFocus: (e: Event) => e.preventDefault() } as object;

/**
 * Кнопка групи на місці її першого розділу; самі розділи — у меню під нею.
 *
 * Меню відкривається наведенням миші, а не лише клацанням: кнопка групи стоїть
 * у смузі посилань, і там, де сусіди ведуть одним клацанням, тут інакше
 * виходило два. Закривається, коли курсор пішов і з кнопки, і зі списку, — із
 * затримкою на щілину між ними. Палець і клавіатура відкривають, як і раніше:
 * дотик теж шле «наведення», і тоді те саме торкання одразу б меню й закрило.
 * Меню не модальне: модальне глушить указівник поза собою, і повернення
 * курсора на кнопку вже не почулося б.
 *
 * Для плашки кнопка і є кожним розділом групи: вона стоїть у смузі за всіх
 * них, тож `anchor` записує її під номером кожного. Ціль переїзду пункт меню
 * ставить сам, на вибір: `Aiming` тут не спрацює, бо меню закривається від
 * того ж клацання й забирає посилання разом з його очікуванням.
 */
function GroupMenu({
  group,
  here,
  lit,
  aim,
  anchor,
}: {
  group: SectionGroup;
  here: number;
  lit: boolean;
  aim: (i: number) => void;
  anchor: (el: HTMLElement | null, i: number) => void;
}) {
  const { label, icon: Icon } = GROUPS[group];
  const members = SECTIONS.flatMap((s, i) => (s.group === group ? [{ ...s, i }] : []));

  const [open, setOpen] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Відкрито наведенням: тоді меню не бере фокус, а закриваючись — не вертає його на кнопку. */
  const [hovered, setHovered] = useState(false);

  const hold = () => {
    if (closing.current) clearTimeout(closing.current);
    closing.current = null;
  };
  useEffect(() => hold, []);

  const enter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    hold();
    if (!open) setHovered(true);
    setOpen(true);
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    hold();
    closing.current = setTimeout(() => setOpen(false), HOVER_CLOSE_MS);
  };

  return (
    <DropdownMenu
      modal={false}
      open={open}
      onOpenChange={(next) => {
        hold();
        // Клавіатура чи дотик: звичайне меню, з фокусом усередині.
        if (next) setHovered(false);
        setOpen(next);
      }}
    >
      <DropdownMenuTrigger
        ref={(el) => members.forEach(({ i }) => anchor(el, i))}
        onPointerEnter={(e) => {
          // Відкрите меню — майже напевно перехід у котрийсь із його розділів.
          members.forEach(({ i }) => warmSection(i));
          enter(e);
        }}
        onPointerLeave={leave}
        // Клацання миші лише відкриває: меню вже відкрило наведення, і
        // перемикач Radix закрив би його під курсором.
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          e.preventDefault();
          hold();
          setOpen(true);
        }}
        className={cn(itemClass(lit), !lit && "data-[state=open]:bg-accent/60 data-[state=open]:text-foreground")}
      >
        <Icon className={iconClass(lit)} />
        {label}
        <ChevronDownIcon className="size-3.5 opacity-60 motion-safe:transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="min-w-44"
        onPointerEnter={enter}
        onPointerLeave={leave}
        {...(hovered ? KEEP_FOCUS : {})}
        onCloseAutoFocus={(e) => {
          if (hovered) e.preventDefault();
        }}
      >
        {members.map(({ to, label: name, icon: ItemIcon, i }) => (
          <DropdownMenuItem key={to} asChild onSelect={() => aim(i)}>
            <Link
              href={to}
              onPointerEnter={() => warmSection(i)}
              onFocus={() => warmSection(i)}
              aria-current={here === i ? "page" : undefined}
              className={cn(here === i && "text-primary")}
            >
              <ItemIcon />
              {name}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Ім'я вкладки AFFiNE: за ним її знаходить і повторне клацання. */
const IDEAS_TAB = "affine";

/**
 * Відкрити AFFiNE — або повернутись у вже відкритий.
 *
 * Посилання з `target` теж знайшло б ту саму вкладку, але завантажило б її
 * заново з головної, і документ, у якому щойно працювали, закрився б. Тому
 * вкладку спершу питають за іменем, нічого в ній не міняючи, а на AFFiNE ведуть
 * лише щойно відкриту порожню. Адресу чужого сайту браузер прочитати не дає —
 * виняток і означає, що AFFiNE там уже відкритий.
 *
 * Без `noopener`: з ним вкладка опинилась би окремо від нашої, і за іменем її
 * вже не знайти — кожне клацання відкривало б нову.
 *
 * `false` — вікна не дали (блокувальник); тоді хай спрацює саме посилання.
 */
function openIdeas(): boolean {
  const tab = window.open("", IDEAS_TAB);
  if (!tab) return false;

  let fresh: boolean;
  try {
    fresh = tab.location.href === "about:blank";
  } catch {
    fresh = false;
  }
  if (fresh) tab.location.href = IDEAS.href;
  tab.focus();
  return true;
}

/** AFFiNE у смузі: виглядає як пункт, але веде за межі застосунку. */
function IdeasLink() {
  const Icon = IDEAS.icon;

  return (
    <a
      href={IDEAS.href}
      target={IDEAS_TAB}
      onClick={(e) => {
        // Клацання з модифікатором — людина сама вирішила, де відкривати.
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        if (openIdeas()) e.preventDefault();
      }}
      className={itemClass(false)}
    >
      <Icon className={iconClass(false)} />
      {IDEAS.label}
      <ArrowUpRightIcon className="size-3.5 opacity-60" />
    </a>
  );
}

export function SectionNav() {
  const here = sectionOf(usePathname());
  const [aim, setAim] = useState<number | null>(null);

  /** Куди дивиться плашка: у пункт, який клацнули, поки він їде, — інакше в поточний. */
  const target = aim ?? here;

  // Ціль, яку поставив пункт меню, знімає приїзд сторінки: сам він про приїзд
  // уже не дізнається (див. `GroupMenu`).
  useEffect(() => setAim(null), [here]);

  const strip = useRef<HTMLElement>(null);
  /** Вузол у смузі для кожного розділу; для розділів групи — її кнопка. */
  const items = useRef<(HTMLElement | null)[]>([]);
  const [box, setBox] = useState<Box | null>(null);

  useEffect(warmAll, []);

  useEffect(() => {
    const place = () => {
      const host = strip.current;
      const link = items.current[target];
      // Невідомий розділ — плашці нема за чим їхати, і координати лишаються
      // старими: згасне вона на місці, а не стрибне в кут. Повернення з такої
      // сторінки тоді виглядає як повернення, а не як поява смуги з нуля.
      if (!host || !link) return;

      const a = host.getBoundingClientRect();
      const b = link.getBoundingClientRect();
      setBox({ x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height });
    };

    place();

    const watch = new ResizeObserver(place);
    if (strip.current) watch.observe(strip.current);
    return () => watch.disconnect();
  }, [target]);

  return (
    <nav ref={strip} className="relative flex flex-wrap items-center gap-1 sm:ml-auto">
      {box && (
        /*
         * Плашка лежить під підписами й нічого не ловить: вона декорація, і
         * клацання має діставатись пункту, а не їй. Перша поява без руху —
         * переходи не грають на щойно створеному вузлі, і це саме те, що
         * потрібно: при завантаженні сторінки плашка вже на місці.
         */
        <span
          aria-hidden
          className={cn(
            "bg-primary/10 ring-primary/20 pointer-events-none absolute top-0 left-0 rounded-lg ring-1",
            "shadow-[0_0_18px_-8px_var(--primary)]",
            "motion-safe:transition-[transform,width,height,opacity] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]",
            // Сторінка поза розділами — 404. Підсвічувати там нічого, але й
            // прибирати плашку зовсім не можна: тоді вона з'явилась би наново
            // й уже без руху.
            target < 0 && "opacity-0",
          )}
          style={{
            transform: `translate(${box.x}px, ${box.y}px)`,
            width: box.w,
            height: box.h,
          }}
        />
      )}

      {SECTIONS.map((item, i) => {
        if (item.group) {
          // Група стає на місце свого першого розділу; решта її розділів — у меню.
          if (SECTIONS.findIndex((s) => s.group === item.group) !== i) return null;
          return (
            <GroupMenu
              key={item.group}
              group={item.group}
              here={here}
              lit={SECTIONS[target]?.group === item.group}
              aim={setAim}
              anchor={(el, at) => {
                items.current[at] = el;
              }}
            />
          );
        }

        const Icon = item.icon;
        const lit = target === i;

        return (
          <Fragment key={item.to}>
            <Link
              href={item.to}
              ref={(el) => {
                items.current[i] = el;
              }}
              /*
               * Код розділу гріється, поки на нього дивляться чи ведуть до нього
               * палець: наведення й фокус випереджають клацання на сотні
               * мілісекунд, а `pointerdown` — на десятки, і цього вистачає, щоб
               * сторінка приїхала разом із переходом, а не після нього.
               */
              onPointerEnter={() => warmSection(i)}
              onPointerDown={() => warmSection(i)}
              onFocus={() => warmSection(i)}
              // Озвучують поточну сторінку, а не ту, що їде: сказати про перехід
              // наперед означало б збрехати, якщо він не станеться.
              aria-current={here === i ? "page" : undefined}
              className={itemClass(lit)}
            >
              <Aiming at={i} mark={setAim} />
              <Icon className={iconClass(lit)} />
              {item.label}
            </Link>
            {item.to === IDEAS.after && <IdeasLink />}
          </Fragment>
        );
      })}
    </nav>
  );
}
