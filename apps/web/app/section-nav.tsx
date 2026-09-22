"use client";

import { useEffect, useRef, useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib";
import { SECTIONS, sectionOf, warmAll, warmSection } from "./sections";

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

export function SectionNav() {
  const here = sectionOf(usePathname());
  const [aim, setAim] = useState<number | null>(null);

  /** Куди дивиться плашка: у пункт, який клацнули, поки він їде, — інакше в поточний. */
  const target = aim ?? here;

  const strip = useRef<HTMLElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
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
        const Icon = item.icon;
        const lit = target === i;

        return (
          <Link
            key={item.to}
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
            className={cn(
              "group relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors duration-200",
              lit ? "text-primary" : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
            )}
          >
            <Aiming at={i} mark={setAim} />
            {/*
              * Значок поточного розділу більший на десяту — рівно стільки, щоб
              * різниця читалась боковим зором і не помічалась прямим.
              */}
            <Icon
              className={cn(
                "size-4 motion-safe:transition motion-safe:duration-200",
                lit ? "scale-110" : "opacity-70 group-hover:opacity-100",
              )}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
