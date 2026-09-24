import { useEffect, useState, type ClipboardEvent, type DragEvent } from "react";
import { ImagePlusIcon, TrashIcon, XIcon } from "lucide-react";
import type { JobNote } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { ActionPanel, Button, ErrorNote, Field, InfoTip, Label, Note, Textarea } from "@/shared/ui";
import { useAddNote, useDeleteNote } from "@/entities/job";

/**
 * Замітки до відео.
 *
 * Окремо від журналу, і це головне в панелі. Журнал пише конвеєр — він про те,
 * що вже сталося, і його не можна ні доповнити, ні виправити. Замітка ж про те,
 * що треба не забути: «у другому акті голос глитає закінчення», «обкладинку
 * взяти з кадру на 3:12». Прогін іде годинами, і за цей час таке забувається
 * рівно до моменту, коли вже пізно.
 *
 * Картинка тут не прикраса. Показати кадр коротше, ніж описати його словами, —
 * з тієї ж причини знімок екрана їде разом із правкою сцен. Тому вставка з
 * буфера головніша за вибір файлу: знімок і так уже в буфері, а до файлу його
 * спершу довелось би зберегти.
 */

/** Те саме, що приймає сервер. Ім'я, а не MIME: він розбирає розширення. */
const IMAGE = /\.(png|jpe?g|webp)$/i;

/** Що приймає буфер обміну й під яким іменем це зберігати. */
const PASTED: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/** Скільки картинок має сенс в одній замітці — стільки ж, скільки на сервері. */
const SHOTS_MAX = 6;

export function JobNotes({ jobId, notes }: { jobId: string; notes: JobNote[] }) {
  const add = useAddNote(jobId);
  const drop = useDeleteNote(jobId);

  const [text, setText] = useState("");
  const [shots, setShots] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);

  // Локальні посилання живуть рівно поки вибрані картинки: без прибирання кожна
  // наступна замітка лишала б за собою копію в пам'яті вкладки.
  useEffect(() => {
    const urls = shots.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [shots]);

  const busy = add.isPending || drop.isPending;

  const take = (files: File[]) => {
    setRefused(null);
    const good = files.filter((f) => IMAGE.test(f.name));
    if (good.length < files.length) setRefused("картинка має бути png, jpg або webp");
    if (!good.length) return;

    setShots((was) => {
      const next = [...was, ...good].slice(0, SHOTS_MAX);
      if (was.length + good.length > SHOTS_MAX) {
        setRefused(`більше за ${SHOTS_MAX} картинок в одній замітці не вміщу`);
      }
      return next;
    });
  };

  /*
   * Знімок екрана з буфера. Браузер віддає його файлом, у якого ім'я або
   * випадкове, або відсутнє, а сервер приймає за розширенням — тож ім'я
   * дописуємо тут, інакше вставлене з буфера відбивалось би як «не та картинка».
   */
  const paste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files).filter((f) => PASTED[f.type]);
    if (!files.length) return;
    e.preventDefault();
    take(files.map((f) => new File([f], `screenshot.${PASTED[f.type]}`, { type: f.type })));
  };

  const send = () =>
    add.mutate(
      { text, shots },
      {
        onSuccess: () => {
          setText("");
          setShots([]);
          setRefused(null);
        },
      },
    );

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-1">
        <Label asChild>
          <span>Замітки</span>
        </Label>
        <InfoTip>
          Те, чого конвеєр не знає: що перезняти, звідки взяти кадр, на що зважати наступного разу.
        </InfoTip>
      </div>

      <ActionPanel
        onDragOver={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          if (!busy) setOver(true);
        }}
        onDragLeave={(e: DragEvent<HTMLDivElement>) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setOver(false);
        }}
        onDrop={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          setOver(false);
          if (busy) return;
          const files = Array.from(e.dataTransfer.files);
          if (!files.length) {
            setRefused("перетягніть файл із теки — картинку з вкладки браузер віддає посиланням");
            return;
          }
          take(files);
        }}
        className={cn(over && "border-primary bg-primary/5")}
      >
        <Field
          label="Що записати"
          info="Знімок екрана вставляється прямо в поле — Ctrl+V. Файл можна й перетягнути сюди."
        >
          <Textarea
            value={text}
            rows={3}
            maxLength={4000}
            disabled={busy}
            placeholder="у другому акті голос глитає закінчення — перезняти"
            onChange={(e) => setText(e.target.value)}
            onPaste={paste}
          />
        </Field>

        {shots.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {shots.map((file, i) => (
              <div className="bg-sunken relative rounded-md border p-1" key={`${file.name}-${i}`}>
                {previews[i] && (
                  <img
                    src={previews[i]}
                    alt={file.name}
                    className="max-h-24 rounded-sm object-contain"
                  />
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="absolute top-0.5 right-0.5"
                  disabled={busy}
                  title="прибрати"
                  onClick={() => setShots((was) => was.filter((_, at) => at !== i))}
                >
                  <XIcon className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={busy || (!text.trim() && shots.length === 0)} onClick={send}>
            {add.isPending ? "зберігаю…" : "Зберегти замітку"}
          </Button>

          <label
            className={cn(
              "bg-sunken hover:border-primary/50 flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-3 py-1.5 text-sm transition-colors",
              busy && "pointer-events-none opacity-50",
            )}
          >
            <input
              type="file"
              className="sr-only"
              multiple
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={(e) => {
                take(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            <ImagePlusIcon className="text-primary size-4" />
            Додати картинку
          </label>
        </div>

        <ErrorNote error={refused ?? add.error ?? drop.error} />
      </ActionPanel>

      {notes.length === 0 ? (
        <Note className="text-xs">Заміток ще немає</Note>
      ) : (
        <div className="grid gap-2">
          {notes.map((note) => (
            <div className="bg-sunken grid gap-2 rounded-md border p-2.5" key={note.id}>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-muted-foreground font-mono text-xs tabular-nums">
                  {fmt.stamp(note.created_at)}
                </span>
                {note.text && (
                  <span className="min-w-0 flex-1 text-sm whitespace-pre-wrap">{note.text}</span>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="ml-auto"
                  disabled={busy}
                  title="прибрати замітку разом із картинками"
                  onClick={() => drop.mutate(note.id)}
                >
                  <TrashIcon className="size-3.5" />
                </Button>
              </div>

              {note.shots.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {note.shots.map((shot) => (
                    <a href={fileUrl(shot)} target="_blank" rel="noreferrer" key={shot}>
                      <img
                        src={`${fileUrl(shot)}&w=420`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="hover:border-primary/50 max-h-40 rounded-sm border transition-colors"
                      />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
