import { cn } from "@/shared/lib";

/**
 * Крива без осей — для плитки з числом.
 *
 * Лише форма: росло, падало чи стояло. Точні значення — на великому графіку
 * й у підказці; тут вони тільки заважали б числу, заради якого плитка.
 *
 * Полотно тягнеться під ширину, а товщина лінії — ні (`non-scaling-stroke`):
 * точок тут немає, розплющувати нема чого.
 */
export function Sparkline({ values, className }: { values: (number | null)[]; className?: string }) {
  const known = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (known.length < 2) return <div className={cn("h-8", className)} />;

  const top = Math.max(...known);
  const bottom = Math.min(0, ...known);
  const span = top - bottom || 1;
  const x = (i: number) => (i / (values.length - 1)) * 100;
  const y = (v: number) => 30 - ((v - bottom) / span) * 28;

  let path = "";
  let area = "";
  let start: number | null = null;
  values.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) {
      if (start !== null) area += ` L${x(i - 1)} 30 L${x(start)} 30 Z`;
      start = null;
      return;
    }
    const cmd = start === null ? "M" : "L";
    path += `${cmd}${x(i)} ${y(v)} `;
    area += `${cmd}${x(i)} ${y(v)} `;
    if (start === null) start = i;
  });
  if (start !== null) area += ` L${x(values.length - 1)} 30 L${x(start)} 30 Z`;

  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={cn("h-8 w-full", className)} aria-hidden>
      <path d={area} className="fill-primary/10" />
      <path
        d={path}
        className="stroke-primary"
        strokeWidth={1.5}
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
