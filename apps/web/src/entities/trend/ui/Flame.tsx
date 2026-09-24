import { useId } from "react";
import { FlameIcon } from "lucide-react";
import { cn } from "@/shared/lib";
import { BLAZING, HOTTEST } from "../model/view";

/**
 * Вогник множника — три стани, і кожен наступний гарячіший за попередній.
 *
 * До 10× — лише жовтий контур: рідкість, але ще не подія. Від 10× — разом із
 * неоновою вивіскою на плашці — вогник залитий, як справжній вогонь: знизу
 * світліша жовта серцевина, вгорі колір язика, від помаранчевого на 10× до
 * червоного на 50×. Від 50× він ще й мерехтить: таке трапляється рідко, і
 * проґавити його не можна.
 *
 * Колір між 10× і 50× — на логарифмічній шкалі: множники ростуть множенням, і
 * крок від 10× до 20× — таке саме «удвічі», як від 25× до 50×. Порядок жару —
 * звичний для ока, як на мапі погоди чи на шкалі гостроти, а не фізичний, де
 * найгарячіше біле й синє. Контур залитого — на тон темніший: він тримає
 * форму вогника там, де язик і тло близькі за світлотою.
 *
 * Мерехтіння вимикається, коли людина попросила систему менше рухатись.
 */

const oklch = (l: number, c: number, h: number) =>
  `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;

/** Жовтий контур до 10× — один на всіх: різниця між 4× і 9× видна в самому числі. */
const OUTLINE = oklch(0.87, 0.16, 95);

/** Кольори залитого вогню, від 10×: серцевина, язик і контур. */
export function fireOf(value: number): { core: string; tip: string; edge: string } {
  // 0 — 10×, 1 — 50× і більше.
  const t = Math.min(1, Math.max(0, Math.log(value / BLAZING) / Math.log(HOTTEST / BLAZING)));
  const hue = 72 - 50 * t;
  const light = 0.82 - 0.16 * t;
  const chroma = 0.18 + 0.04 * t;
  return {
    core: oklch(Math.min(0.97, light + 0.08), chroma - 0.03, Math.min(102, hue + 22)),
    tip: oklch(light, chroma, hue),
    edge: oklch(light - 0.3, chroma - 0.02, hue - 6),
  };
}

export function Flame({ value, className }: { value: number; className?: string }) {
  // Градієнт у кожного вогника свій: на сторінці їх десятки, і кольори різні.
  const id = `fire${useId().replace(/[^\w-]/g, "")}`;

  if (value < BLAZING) return <FlameIcon className={className} color={OUTLINE} aria-hidden />;

  const { core, tip, edge } = fireOf(value);
  return (
    <FlameIcon
      className={cn(value >= HOTTEST && "origin-bottom motion-safe:animate-flicker", className)}
      color={edge}
      strokeWidth={1.6}
      fill={`url(#${id})`}
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0.15" stopColor={core} />
          <stop offset="0.95" stopColor={tip} />
        </linearGradient>
      </defs>
    </FlameIcon>
  );
}
