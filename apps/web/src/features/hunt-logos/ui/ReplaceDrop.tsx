import { useRef, useState, type DragEvent } from "react";
import { ImageUpIcon, LoaderIcon } from "lucide-react";
import { dataUrlFile, readDrop } from "@/shared/lib";
import { Button } from "@/shared/ui";

const ACCEPT = "image/svg+xml,image/png,image/jpeg,image/webp";

/** Свій знак: файл із диска або адреса картинки, яку перетягнули зі сторінки в браузері. */
export type Replacement = { file: File } | { url: string; name: string };

/**
 * Плитка, на яку можна кинути свій знак. Файл — перший із кинутих;
 * `data:`-картинку браузер розбирає сам, адресу забирає сервер. Кидок
 * ловиться й тоді, коли заміна вже йде: інакше браузер відкрив би картинку
 * замість сторінки.
 */
export function useReplaceDrop(onReplace: (r: Replacement) => void, busy: boolean) {
  const [over, setOver] = useState(false);
  const [missed, setMissed] = useState<string | null>(null);

  const drop = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      if (busy) e.dataTransfer.dropEffect = "none";
      else setOver(true);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOver(false);
      if (busy) return;
      const dropped = readDrop(e.dataTransfer);
      setMissed(dropped ? null : "тут немає картинки");
      if (!dropped) return;
      if ("files" in dropped) {
        if (dropped.files[0]) onReplace({ file: dropped.files[0] });
      } else if (dropped.url.startsWith("data:")) {
        void dataUrlFile(dropped.url, dropped.name).then(
          (file) => onReplace({ file }),
          () => setMissed("картинка не читається"),
        );
      } else onReplace({ url: dropped.url, name: dropped.name });
    },
  };

  return { over, missed, drop };
}

/** Поверх знаку, поки над ним тримають картинку чи поки заміна йде. */
export function ReplaceOverlay({ over, busy }: { over: boolean; busy: boolean }) {
  if (busy) {
    return (
      <span className="absolute inset-0 grid place-items-center bg-black/50">
        <LoaderIcon className="text-primary size-5 animate-spin" />
      </span>
    );
  }
  if (!over) return null;
  return (
    <span className="border-primary bg-primary/25 absolute inset-0 grid place-items-center rounded-md border-2 border-dashed text-xs font-medium text-white">
      замінити
    </span>
  );
}

/** Свій файл із диска на місце знаку. */
export function ReplaceButton({ onFile, busy }: { onFile: (file: File) => void; busy: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        title="замінити своїм файлом — чи перетягніть картинку на знак"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <ImageUpIcon className="size-3.5" />
      </Button>
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        accept={ACCEPT}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}
