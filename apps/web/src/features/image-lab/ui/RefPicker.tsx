import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { InfoTip, Note } from "@/shared/ui";
import { useThumbRefs } from "@/entities/catalog";

/**
 * Референси моделі: еталони каналу й кадри пісочниці, додані з перегляду.
 * Вибране світиться рамкою; коли модель більше не бере, решта гасне.
 */
export function RefPicker({
  limits,
  refs,
  problem,
  onToggle,
}: {
  limits: { min: number; max: number };
  refs: string[];
  problem: string | null;
  onToggle: (path: string) => void;
}) {
  const { data: thumbRefs = [] } = useThumbRefs();
  const known = new Set(thumbRefs.map((r) => r.path));
  const tiles = [
    ...thumbRefs.map((r) => ({ path: r.path, name: r.name })),
    ...refs
      .filter((p) => !known.has(p))
      .map((p) => ({ path: p, name: p.split(/[\\/]/).pop() ?? p })),
  ];
  const full = refs.length >= limits.max;

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-1 text-sm font-medium">
        Референси
        <InfoTip>
          Картинки, від яких модель відштовхується: стиль, композиція, обличчя. Тут еталони
          мініатюр із розділу нижче; свій кадр додається кнопкою «У референси» в його перегляді.
          Великі файли їдуть зменшеним JPEG.
        </InfoTip>
        <span
          className={cn(
            "ml-auto text-xs font-normal tabular-nums",
            problem ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {problem ?? `${refs.length}/${limits.max}`}
        </span>
      </div>
      {tiles.length ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
          {tiles.map((t) => {
            const on = refs.includes(t.path);
            return (
              <button
                key={t.path}
                type="button"
                title={t.name}
                aria-pressed={on}
                disabled={!on && full}
                onClick={() => onToggle(t.path)}
                className={cn(
                  "bg-sunken aspect-video overflow-hidden rounded-md border-2 transition-opacity disabled:cursor-not-allowed",
                  on ? "border-primary" : "border-transparent opacity-50 hover:opacity-80",
                )}
              >
                <img
                  src={`${fileUrl(t.path)}&w=420`}
                  alt={t.name}
                  className="size-full object-cover"
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      ) : (
        <Note className="text-xs">Еталонів немає — додайте нижче або з кадру</Note>
      )}
    </div>
  );
}
