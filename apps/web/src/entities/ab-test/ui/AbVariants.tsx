import { DownloadIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Badge, CopyButton } from "@/shared/ui";
import { letterOf } from "../model/view";

/**
 * Варіанти тесту — так, як їх побачить глядач: картинка, а під нею назва.
 *
 * Той, що лишився на відео після тесту, підсвічений; решта приглушені, щоб
 * підсумок читався з першого погляду, а не з підпису. Порожня назва варіанта
 * — «як у A»: він тестує лише мініатюру, і повторювати під ним назву A було б
 * шумом.
 */
export function AbCards({
  thumbs,
  titles,
  keptThumb,
  keptTitle,
  decided,
  download,
  copy = false,
  className,
}: {
  thumbs: string[];
  /** По одній на мініатюру; порожня — «як у A». */
  titles: string[];
  keptThumb: number | null;
  keptTitle: number | null;
  decided: boolean;
  /** Префікс імені файлу для завантаження. Порожньо — без кнопки завантаження. */
  download?: string;
  /** Кнопка «скопіювати» біля назви — назви вставляють у Studio руками. */
  copy?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-3", className)}>
      {thumbs.map((file, i) => {
        const letter = letterOf(i);
        const own = titles[i] ?? "";
        const wonThumb = decided && keptThumb === i;
        const wonTitle = decided && keptTitle === i && own !== "";
        const won = wonThumb || wonTitle;

        return (
          <figure key={file} className="grid min-w-0 content-start gap-2">
            <img
              src={`${fileUrl(file)}&w=420`}
              alt={`мініатюра ${letter}`}
              className={cn(
                "aspect-video w-full rounded-md border object-cover transition-opacity",
                wonThumb && "border-primary ring-primary ring-2",
                decided && !wonThumb && "opacity-50",
              )}
            />
            <figcaption className="grid gap-1">
              <div className="flex min-w-0 items-start gap-2">
                <Badge variant={won ? "default" : "secondary"}>{letter}</Badge>
                {own ? (
                  <span
                    className={cn(
                      "min-w-0 flex-1 text-sm leading-snug wrap-break-word",
                      wonTitle && "font-medium",
                      decided && !wonTitle && "opacity-60",
                    )}
                  >
                    {own}
                  </span>
                ) : (
                  <span className="text-muted-foreground min-w-0 flex-1 text-xs leading-5">
                    назва як у A
                  </span>
                )}
                {copy && own && <CopyButton value={own} label={`скопіювати назву ${letter}`} />}
              </div>
              {download && (
                <a
                  className="text-primary inline-flex w-fit items-center gap-1 text-xs hover:underline"
                  href={fileUrl(file)}
                  download={`${download}-${letter}.jpg`}
                  title="1280×720, jpg — як просить Studio"
                >
                  <DownloadIcon className="size-3" />
                  завантажити
                </a>
              )}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
