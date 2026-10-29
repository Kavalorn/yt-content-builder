import { useEffect, useRef, useState, type ComponentProps } from "react";
import { LoaderIcon, TrashIcon, XIcon } from "lucide-react";
import { fileUrl, type AssetFile } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Button, Input } from "@/shared/ui";
import {
  useDeleteAsset,
  useReplaceAsset,
  useSetAssetAliases,
  useSetAssetCategories,
  useSetAssetTags,
} from "@/entities/asset-set";
import { ReplaceButton, ReplaceOverlay, useReplaceDrop, type Replacement } from "@/features/hunt-logos";

/** Тло каналу — на ньому знак і стоятиме в кадрі. */
const CHANNEL_BG = "#1a1e23";

const split = (text: string) =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * Файл набору: як він виглядає на тлі каналу, за якими назвами його
 * впізнають у тексті і — де набір їх має — які в нього категорії й емоції.
 * Назви й мітки правляться одним рядком через кому й зберігаються, коли поле
 * втрачає фокус; порожні назви — назад до назв з імені файлу. Свій файл на
 * місце цього — кинути на плитку чи кнопкою.
 */
export function AssetTile({
  setId,
  file,
  tagged = false,
  pick,
}: {
  setId: string;
  file: AssetFile;
  /** Показувати поля категорій і емоцій: у наборі знаків брендів їх немає, і поля були б зайвими. */
  tagged?: boolean;
  /** Знаки бренду вибираються кліком — шукати інші; інші набори так не вміють. */
  pick?: { selected: boolean; hunting: boolean; onToggle: () => void };
}) {
  const save = useSetAssetAliases();
  const tag = useSetAssetTags();
  const category = useSetAssetCategories();
  const remove = useDeleteAsset();
  // Свій файл на місце цього — кинутий на плитку чи вибраний кнопкою; назви лишаються.
  const replace = useReplaceAsset();
  const put = (r: Replacement) =>
    replace.mutate(
      "file" in r ? { id: setId, name: file.name, file: r.file } : { id: setId, name: file.name, url: r.url, hint: r.name },
    );
  const own = useReplaceDrop(put, replace.isPending);

  const error =
    save.error?.message ??
    category.error?.message ??
    tag.error?.message ??
    remove.error?.message ??
    replace.error?.message ??
    own.missed;

  const raster = !file.name.toLowerCase().endsWith(".svg");
  // Розмір в адресі: замінений знак часто зветься так само, а браузер тримає картинку за адресою.
  const src = `${fileUrl(file.path)}${raster ? "&w=320" : ""}&s=${file.bytes}`;
  const face = (
    <img
      src={src}
      alt={file.name}
      className={cn("max-h-full max-w-full object-contain", (pick?.selected || pick?.hunting) && "opacity-40")}
      loading="lazy"
    />
  );

  const overlay = <ReplaceOverlay over={own.over} busy={replace.isPending} />;

  return (
    <div className="grid content-start gap-1.5" {...own.drop}>
      {pick ? (
        <button
          type="button"
          disabled={pick.hunting}
          aria-pressed={pick.selected}
          onClick={pick.onToggle}
          title={pick.hunting ? "Claude шукає інші" : pick.selected ? "зняти вибір" : "не підходить — вибрати"}
          className={cn(
            "hover:border-primary/60 relative grid aspect-square place-items-center overflow-hidden rounded-md border p-4 transition-colors",
            pick.selected && "border-destructive ring-destructive ring-2",
          )}
          style={{ background: CHANNEL_BG }}
        >
          {face}
          {pick.selected && (
            <span className="bg-destructive absolute top-1 right-1 grid size-5 place-items-center rounded-full text-white">
              <XIcon className="size-3.5" />
            </span>
          )}
          {pick.hunting && <LoaderIcon className="text-primary absolute size-5 animate-spin" />}
          {overlay}
        </button>
      ) : (
        <div
          className="relative grid aspect-square place-items-center overflow-hidden rounded-md border p-4"
          style={{ background: CHANNEL_BG }}
        >
          {face}
          {overlay}
        </div>
      )}

      <div className="flex min-w-0 items-center gap-1">
        <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs" title={file.name}>
          {file.name} · {fmt.size(file.bytes)}
        </span>
        {file.tone === "dark" && (
          <Badge variant="warning" title="на тлі каналу не видно — моделі про це сказано">
            темний
          </Badge>
        )}
        <ReplaceButton busy={replace.isPending} onFile={(f) => put({ file: f })} />
        <Button
          variant="ghost"
          size="sm"
          title="прибрати з набору"
          disabled={remove.isPending}
          onClick={() => remove.mutate({ id: setId, name: file.name })}
        >
          <TrashIcon className="size-3.5" />
        </Button>
      </div>

      <ListField
        value={file.aliases}
        aria-label={`назви ${file.name}`}
        title={file.auto ? "назви з імені файлу — впишіть свої через кому" : "назви через кому"}
        className={cn(file.auto && "text-muted-foreground")}
        disabled={save.isPending}
        onSave={(aliases) => save.mutate({ id: setId, name: file.name, aliases })}
      />
      {tagged && (
        <ListField
          value={file.categories}
          aria-label={`категорії ${file.name}`}
          title="категорії через кому: brainrot, класика, мультфільми…"
          placeholder="категорії через кому"
          disabled={category.isPending}
          onSave={(categories) => category.mutate({ id: setId, name: file.name, categories })}
        />
      )}
      {tagged && (
        <ListField
          value={file.tags}
          aria-label={`емоції ${file.name}`}
          title="емоції й теми через кому — за ними фільтр набору"
          placeholder="емоції через кому"
          disabled={tag.isPending}
          onSave={(tags) => tag.mutate({ id: setId, name: file.name, tags })}
        />
      )}
      {error && <span className="text-destructive text-xs">{error}</span>}
    </div>
  );
}

/**
 * Список одним рядком через кому. Зберігається, коли поле втрачає фокус;
 * Enter — те саме, Escape — назад до збереженого.
 */
function ListField({
  value,
  className,
  onSave,
  ...props
}: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "onBlur" | "onKeyDown"> & {
  value: string[];
  onSave: (next: string[]) => void;
}) {
  const shown = value.join(", ");
  const [text, setText] = useState(shown);
  // Escape відкочує поле, а blur, що йде слідом, бачить ще старий текст — його треба пропустити.
  const cancelled = useRef(false);

  // Сервер міг список змінити (інша вкладка, повернення до авто, малі літери) — поле його наздоганяє.
  useEffect(() => setText(shown), [shown]);

  const commit = () => {
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const next = split(text);
    if (next.join(", ") !== shown) onSave(next);
  };

  return (
    <Input
      {...props}
      value={text}
      className={cn("h-7 text-xs", className)}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          cancelled.current = true;
          setText(shown);
          e.currentTarget.blur();
        }
      }}
    />
  );
}
