import { useEffect, useState } from "react";
import { ArrowLeftRightIcon, DownloadIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Badge, Button, CopyButton, Input } from "@/shared/ui";
import { letterOf } from "../model/view";

/** Правка набору: назви й порядок. Тест у Studio збирають руками — блокувати тут нічого. */
export type AbEditing = {
  disabled: boolean;
  /** Усі назви разом, A перша; порожня у B чи C — «як у A». */
  onTitles: (titles: string[]) => void;
  /** Два варіанти міняються місцями цілими — картинка разом із назвою. */
  onSwap: (from: number, to: number) => void;
};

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
  edit,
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
  /** Є — назви стають полями, а біля варіантів з'являється обмін місцями. */
  edit?: AbEditing;
  className?: string;
}) {
  const saved = thumbs.map((_, i) => titles[i] ?? "");
  const [drafts, setDrafts] = useState(saved);
  const savedKey = JSON.stringify(saved);
  useEffect(() => setDrafts(saved), [savedKey]);

  /** Зберігається, коли поле відпустили, а не на кожну літеру. */
  const commit = () => {
    if (!edit || JSON.stringify(drafts) === savedKey) return;
    if (!drafts[0]?.trim()) {
      setDrafts(saved);
      return;
    }
    edit.onTitles(drafts);
  };

  return (
    <div className={cn("grid gap-3 sm:grid-cols-3", className)}>
      {thumbs.map((file, i) => {
        const letter = letterOf(i);
        const own = edit ? drafts[i]! : saved[i]!;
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
                {edit ? (
                  <Input
                    className="h-8 min-w-0 flex-1 text-sm"
                    value={own}
                    maxLength={100}
                    disabled={edit.disabled}
                    aria-label={`назва ${letter}`}
                    placeholder={i === 0 ? "назва A" : "назва як у A"}
                    onChange={(e) => setDrafts(drafts.map((v, j) => (j === i ? e.target.value : v)))}
                    onBlur={commit}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                  />
                ) : own ? (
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
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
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
                {edit && i > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-xs"
                    disabled={edit.disabled}
                    title={`поміняти місцями з ${letterOf(i - 1)} — картинку разом із назвою`}
                    onClick={() => edit.onSwap(i - 1, i)}
                  >
                    <ArrowLeftRightIcon className="size-3" />
                    {letterOf(i - 1)}
                  </Button>
                )}
              </div>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
