import { DownloadIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Badge, CopyButton } from "@/shared/ui";
import { letterOf } from "../model/view";

/**
 * Варіанти тесту — мініатюри рядком і назви списком.
 *
 * Той, що лишився на відео після тесту, підсвічений; решта приглушені, щоб
 * підсумок читався з першого погляду, а не з підпису.
 */

/** Літера варіанта: A, B, C. Та, що лишилась, — кольором. */
function Letter({ i, kept }: { i: number; kept: boolean }) {
  return <Badge variant={kept ? "default" : "secondary"}>{letterOf(i)}</Badge>;
}

export function AbThumbs({
  files,
  kept,
  decided,
  download,
  className,
}: {
  files: string[];
  kept: number | null;
  decided: boolean;
  /** Префікс імені файлу для завантаження. Порожньо — без кнопки завантаження. */
  download?: string;
  className?: string;
}) {
  // Контейнер, а не екран: набір стоїть і в широкій панелі, і в телефоні, і
  // підпис «завантажити» влазить у третину ширини лише від пів тисячі пікселів.
  return (
    <div className={cn("@container grid grid-cols-3 gap-2", className)}>
      {files.map((file, i) => {
        const won = decided && kept === i;
        return (
          <figure key={file} className="grid min-w-0 content-start gap-1">
            <img
              src={`${fileUrl(file)}&w=420`}
              alt={`мініатюра ${letterOf(i)}`}
              className={cn(
                "aspect-video w-full rounded-md border object-cover transition-opacity",
                won && "border-primary ring-primary ring-2",
                decided && !won && "opacity-50",
              )}
            />
            <figcaption className="flex items-center justify-between gap-2 text-xs">
              <Letter i={i} kept={won} />
              {download && (
                <a
                  className="text-primary inline-flex items-center gap-1 p-1 hover:underline"
                  href={fileUrl(file)}
                  download={`${download}-${letterOf(i)}.jpg`}
                  aria-label={`завантажити мініатюру ${letterOf(i)}`}
                  title="1280×720, jpg — як просить Studio"
                >
                  <DownloadIcon className="size-3.5 @lg:size-3" />
                  <span className="hidden @lg:inline">завантажити</span>
                </a>
              )}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

export function AbTitles({
  titles,
  kept,
  decided,
  copy = false,
}: {
  titles: string[];
  kept: number | null;
  decided: boolean;
  /** Кнопка «скопіювати» біля кожної — назви вставляють у Studio руками. */
  copy?: boolean;
}) {
  return (
    <ul className="grid gap-1.5">
      {titles.map((title, i) => {
        const won = decided && kept === i;
        return (
          <li
            key={`${i}-${title}`}
            className={cn("flex min-w-0 items-center gap-2 text-sm", decided && !won && "opacity-60")}
          >
            <Letter i={i} kept={won} />
            <span className={cn("min-w-0 flex-1 wrap-break-word", won && "font-medium")}>{title}</span>
            {copy && <CopyButton value={title} label={`скопіювати назву ${letterOf(i)}`} />}
          </li>
        );
      })}
    </ul>
  );
}
