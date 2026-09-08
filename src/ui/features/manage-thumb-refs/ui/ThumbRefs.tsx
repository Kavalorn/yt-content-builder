import { TrashIcon, UploadIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Button, ErrorNote, Note } from "@/shared/ui";
import { useDeleteThumbRef, useThumbRefs, useUploadThumbRef } from "@/entities/catalog";

/**
 * Еталони стилю каналу — те, на що Клод дивиться перед написанням промпта.
 *
 * Потрібні лише режиму `авто` на кроці 7: там нема кому сказати «зроби як
 * зазвичай», тож «як зазвичай» доводиться показувати картинками.
 *
 * Сторінка не приховує головного обмеження: у промпт іде лише перша четвірка за
 * абеткою, бо кожна картинка коштує токенів на кожному виклику. П'ятий файл
 * лежатиме в теці й не робитиме нічого — і краще, щоб це було видно позначкою,
 * ніж з'ясувалось через місяць за чужим виглядом мініатюр.
 */
const LIMIT_NOTE =
  "У промпт іде перша четвірка за абеткою — порядком керують іменем файлу (01-…, 02-…).";

export function ThumbRefs() {
  const { data: refs = [], isPending } = useThumbRefs();
  const upload = useUploadThumbRef();
  const remove = useDeleteThumbRef();

  const extra = refs.filter((r) => !r.used).length;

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
        <Note>
          Порожньо. Покладіть сюди 2–4 мініатюри, які вважаєте шаблоном каналу, — Клод
          подивиться на них перед тим, як писати промпт у режимі «авто». Поки порожньо, стиль
          тримається лише словесним описом, і виходить гірше.
        </Note>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {refs.map((ref) => (
              <div key={ref.name} className="grid gap-1.5">
                <div
                  className={cn(
                    "overflow-hidden rounded-md border",
                    ref.used ? "border-primary/50" : "opacity-50",
                  )}
                >
                  <img src={fileUrl(ref.path)} alt={ref.name} className="w-full" loading="lazy" />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground truncate text-xs" title={ref.name}>
                    {ref.name}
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

                <div className="flex items-center gap-2">
                  {ref.used ? (
                    <Badge variant="secondary">іде в промпт</Badge>
                  ) : (
                    <Badge variant="outline">поза лімітом</Badge>
                  )}
                  <span className="text-muted-foreground text-xs">
                    {fmt.megabytes(ref.bytes)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Note className="text-xs">
            {LIMIT_NOTE}
            {extra > 0 && ` Зайвих зараз ${extra} — вони лежать у теці й нікуди не йдуть.`}
          </Note>
        </>
      )}
    </div>
  );
}
