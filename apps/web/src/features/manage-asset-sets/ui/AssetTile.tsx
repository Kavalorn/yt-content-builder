import { useEffect, useRef, useState } from "react";
import { TrashIcon } from "lucide-react";
import { fileUrl, type AssetFile } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Button, Input } from "@/shared/ui";
import { useDeleteAsset, useSetAssetAliases } from "@/entities/asset-set";

/** Тло каналу — на ньому знак і стоятиме в кадрі. */
const CHANNEL_BG = "#1a1e23";

const split = (text: string) =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * Файл набору: як він виглядає на тлі каналу і за якими назвами його
 * впізнають у тексті. Назви правляться одним рядком через кому й
 * зберігаються, коли поле втрачає фокус; порожній рядок — назад до назв з
 * імені файлу.
 */
export function AssetTile({ setId, file }: { setId: string; file: AssetFile }) {
  const shown = file.aliases.join(", ");
  const [text, setText] = useState(shown);
  // Escape відкочує поле, а blur, що йде слідом, бачить ще старий текст — його треба пропустити.
  const cancelled = useRef(false);
  const save = useSetAssetAliases();
  const remove = useDeleteAsset();

  // Сервер міг назви змінити (інша вкладка, повернення до авто) — поле їх наздоганяє.
  useEffect(() => setText(shown), [shown]);

  const error = save.error ?? remove.error;

  const commit = () => {
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const next = split(text);
    if (next.join(", ") === shown) return;
    save.mutate({ id: setId, name: file.name, aliases: next });
  };

  const raster = !file.name.toLowerCase().endsWith(".svg");

  return (
    <div className="grid content-start gap-1.5">
      <div
        className="grid aspect-square place-items-center overflow-hidden rounded-md border p-4"
        style={{ background: CHANNEL_BG }}
      >
        <img
          src={raster ? `${fileUrl(file.path)}&w=320` : fileUrl(file.path)}
          alt={file.name}
          className="max-h-full max-w-full object-contain"
          loading="lazy"
        />
      </div>

      <div className="flex min-w-0 items-center gap-1">
        <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs" title={file.name}>
          {file.name} · {fmt.size(file.bytes)}
        </span>
        {file.tone === "dark" && (
          <Badge variant="warning" title="на тлі каналу не видно — моделі про це сказано">
            темний
          </Badge>
        )}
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

      <Input
        value={text}
        aria-label={`назви ${file.name}`}
        title={file.auto ? "назви з імені файлу — впишіть свої через кому" : "назви через кому"}
        className={cn("h-7 text-xs", file.auto && "text-muted-foreground")}
        disabled={save.isPending}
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
      {error && <span className="text-destructive text-xs">{error.message}</span>}
    </div>
  );
}
