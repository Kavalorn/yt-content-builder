import { PlusIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { ErrorNote, InfoTip } from "@/shared/ui";
import { useThumbRefs, useUploadThumbRef } from "@/entities/catalog";
import type { RefLimits } from "../model/params";

/**
 * Референси моделі: еталони каналу й кадри пісочниці, додані з перегляду.
 *
 * Вибране світиться рамкою й носить номер — у такому порядку картинки йдуть
 * моделі, і саме за ним на них посилаються в промпті («перша — фон»).
 * Завантажене тут одразу вибране: картинку додають, щоб із нею малювати, а не
 * щоб потім шукати її серед еталонів і клацати ще раз.
 */
export function RefPicker({
  limits,
  refs,
  problem,
  onToggle,
}: {
  limits: RefLimits;
  refs: string[];
  problem: string | null;
  onToggle: (path: string) => void;
}) {
  const { data: thumbRefs = [] } = useThumbRefs();
  const upload = useUploadThumbRef();
  const known = new Set(thumbRefs.map((r) => r.path));
  const tiles = [
    ...thumbRefs.map((r) => ({ path: r.path, name: r.name })),
    ...refs
      .filter((p) => !known.has(p))
      .map((p) => ({ path: p, name: p.split(/[\\/]/).pop() ?? p })),
  ];
  const full = refs.length >= limits.max;

  // Файли по одному, у порядку вибору: сервер дописує номер до збіглого імені,
  // тож новий файл — той, якого не було в списку до завантаження.
  const add = async (files: File[]) => {
    let before = new Set(thumbRefs.map((r) => r.path));
    for (const file of files) {
      const list = await upload.mutateAsync(file).catch(() => null);
      if (!list) return;
      for (const r of list) if (!before.has(r.path) && !refs.includes(r.path)) onToggle(r.path);
      before = new Set(list.map((r) => r.path));
    }
  };

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-1 text-sm font-medium">
        Референси
        <InfoTip>
          Картинки, від яких модель відштовхується: фон, стиль і шрифт тексту, те, що має стояти в
          кадрі. Номер на плитці — порядок, у якому вони підуть моделі; у промпті на них посилаються
          так: «перша картинка — фон, друга — стиль тексту, по центру намалюй…». Клік вибирає чи
          знімає; «Додати» завантажує в еталони й одразу вибирає. Великі файли їдуть зменшеним JPEG.
          {!limits.known &&
            " Скільки картинок бере ця модель, каталог не каже — зайве відхилить OpenRouter."}
        </InfoTip>
        <span
          className={cn(
            "ml-auto text-xs font-normal tabular-nums",
            problem ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {problem ??
            (limits.known ? `${refs.length}/${limits.max}` : `${refs.length} · межа невідома`)}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
        {tiles.map((t) => {
          const order = refs.indexOf(t.path);
          const on = order >= 0;
          return (
            <button
              key={t.path}
              type="button"
              title={on ? `${order + 1}: ${t.name} — зняти` : `${t.name} — додати в референси`}
              aria-pressed={on}
              disabled={!on && full}
              onClick={() => onToggle(t.path)}
              className={cn(
                "bg-sunken relative aspect-video overflow-hidden rounded-md border-2 transition-all disabled:cursor-not-allowed disabled:opacity-40",
                on ? "border-primary" : "hover:border-primary/50 border-transparent opacity-80 hover:opacity-100",
              )}
            >
              <img
                src={`${fileUrl(t.path)}&w=420`}
                alt={t.name}
                className="size-full object-cover"
                loading="lazy"
              />
              {on ? (
                <span className="bg-primary text-primary-foreground absolute top-1 left-1 grid size-5 place-items-center rounded-full text-[11px] font-semibold tabular-nums">
                  {order + 1}
                </span>
              ) : (
                <span className="absolute top-1 left-1 grid size-5 place-items-center rounded-full border border-white/60 bg-black/50 text-white">
                  <PlusIcon className="size-3" />
                </span>
              )}
            </button>
          );
        })}

        <label
          className={cn(
            "bg-sunken hover:border-primary/50 text-muted-foreground hover:text-foreground flex aspect-video cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed text-xs transition-colors",
            (upload.isPending || full) && "pointer-events-none opacity-50",
          )}
        >
          <input
            type="file"
            className="sr-only"
            multiple
            accept="image/png,image/jpeg,image/webp"
            disabled={upload.isPending || full}
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              void add(files);
            }}
          />
          <PlusIcon className="size-4" />
          {upload.isPending ? "завантажую…" : "Додати"}
        </label>
      </div>

      <ErrorNote error={upload.error} />
    </div>
  );
}
