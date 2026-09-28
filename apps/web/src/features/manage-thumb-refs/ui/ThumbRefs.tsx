import { TrashIcon, UploadIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Button, ErrorNote, Note } from "@/shared/ui";
import { useDeleteThumbRef, useThumbRefs, useUploadThumbRef } from "@/entities/catalog";

/**
 * Еталони мініатюр — картинки, які пісочниця дає моделям картинок референсами:
 * приклади стилю каналу й те, що має стояти в кадрі. Моделі бачать їх самі,
 * без переказу словами.
 */
export function ThumbRefs() {
  const { data: refs = [], isPending } = useThumbRefs();
  const upload = useUploadThumbRef();
  const remove = useDeleteThumbRef();

  return (
    <div className="grid gap-4">
      <label
        className={cn(
          "bg-sunken hover:border-primary/50 flex cursor-pointer flex-wrap items-center gap-2 rounded-md border border-dashed p-3 text-sm transition-colors",
          upload.isPending && "pointer-events-none opacity-50",
        )}
      >
        <input
          type="file"
          className="sr-only"
          multiple
          accept="image/png,image/jpeg,image/webp"
          disabled={upload.isPending}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            // Файли йдуть по одному: маршрут приймає один, а список у відповіді
            // щоразу повний, тож кеш лишається правдивим після кожного.
            for (const file of files) upload.mutate(file);
            e.target.value = "";
          }}
        />
        <UploadIcon className="text-primary size-4" />
        {upload.isPending ? "завантажую…" : "Додати еталони"}
        <span className="text-muted-foreground text-xs">png, jpg або webp</span>
      </label>

      <ErrorNote error={upload.error ?? remove.error} />

      {isPending ? (
        <Note>читаю теку…</Note>
      ) : refs.length === 0 ? (
        <Note>Порожньо — додайте мініатюри-приклади каналу</Note>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {refs.map((ref) => (
            <div key={ref.name} className="grid gap-1.5">
              <div className="bg-sunken aspect-video overflow-hidden rounded-md border">
                <img
                  src={`${fileUrl(ref.path)}&w=420`}
                  alt={ref.name}
                  className="size-full object-contain"
                  loading="lazy"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground truncate text-xs" title={ref.name}>
                  {ref.name} · {fmt.megabytes(ref.bytes)}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  title="прибрати з еталонів"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(ref.name)}
                >
                  <TrashIcon className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
