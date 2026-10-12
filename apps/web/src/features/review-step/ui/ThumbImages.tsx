import { useState, type DragEvent } from "react";
import { PlusIcon, XIcon } from "lucide-react";
import type { ThumbImage } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Badge, Button, ErrorNote, InfoTip, Textarea } from "@/shared/ui";
import { useThumb, useUploadThumbImage } from "@/entities/job";

/** Ті самі межі й розширення, що на сервері. */
const IMAGES_MAX = 6;
const NOTE_MAX = 500;
const IMAGE = /\.(png|jpe?g|webp)$/i;

/**
 * Свої картинки для кадру — логотип, фото, скриншот — і що з кожною робити.
 *
 * Модель бачить референси пронумерованими, тож кожна картинка тут підписана
 * тим номером, під яким її отримає модель: `image 3` можна назвати й у
 * дописці до промпту. Номер рахується від референсів шаблону — свої йдуть
 * одразу за ними, раніше за бібліотеку.
 *
 * Примітка зберігається, щойно поле втрачає фокус, як і решта полів кроку.
 */
export function ThumbImages({
  jobId,
  images,
  first,
}: {
  jobId: string;
  images: ThumbImage[];
  /** Скільки референсів у шаблоні — свої картинки йдуть після них. */
  first: number;
}) {
  const thumb = useThumb(jobId);
  const upload = useUploadThumbImage(jobId);
  /** Примітки, які пишуть просто зараз; збережена — у `images`. */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [refused, setRefused] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const full = images.length >= IMAGES_MAX;
  const locked = full || upload.isPending;

  const noteOf = (image: ThumbImage) => drafts[image.path] ?? image.note;

  const save = (next: ThumbImage[]) =>
    thumb.mutate({ images: next.map((image) => ({ path: image.path, note: noteOf(image).trim() })) });

  const commit = (image: ThumbImage) => {
    if (noteOf(image).trim() !== image.note) save(images);
  };

  /** Кілька файлів — по черзі: сервер рахує місця, і навздогін двоє зайняли б одне. */
  const add = async (files: File[]) => {
    setRefused(null);
    for (const file of files.slice(0, IMAGES_MAX - images.length)) {
      if (!IMAGE.test(file.name)) {
        setRefused(`${file.name}: картинка має бути png, jpg або webp`);
        continue;
      }
      try {
        await upload.mutateAsync(file);
      } catch {
        return;
      }
    }
  };

  const drop = {
    onDragOver: (e: DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      if (!locked) setOver(true);
    },
    onDragLeave: (e: DragEvent<HTMLLabelElement>) => {
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      setOver(false);
    },
    onDrop: (e: DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      setOver(false);
      if (locked) return;
      const files = [...(e.dataTransfer.files ?? [])];
      if (files.length) void add(files);
      else setRefused("перетягніть файл із теки — картинку з іншої вкладки браузер віддає лише посиланням");
    },
  };

  return (
    <div className="grid gap-2">
      <span className="flex items-center gap-1 text-sm font-medium">
        Свої картинки
        <InfoTip>
          <p>
            Ідуть моделі референсами одразу після референсів шаблону — раніше за бібліотеку. Номер на
            картинці — той, під яким її бачить модель.
          </p>
          <p>
            Примітка стає в промпті рядком «Image 3: …» — пишіть її англійською, як і промпт. На
            картинку можна послатись номером і в дописці до промпту.
          </p>
          <p>Що не влізло в ліміт референсів моделі, не йде — про це рядок у журналі кроку.</p>
        </InfoTip>
        <span className="text-muted-foreground ml-auto text-xs font-normal tabular-nums">
          {images.length}/{IMAGES_MAX}
        </span>
      </span>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((image, i) => (
          <figure key={image.path} className="grid min-w-0 content-start gap-1.5">
            <img
              src={`${fileUrl(image.path)}&w=420`}
              alt={`image ${first + i + 1}`}
              className="bg-sunken aspect-video w-full rounded-md border object-contain"
            />
            <figcaption className="flex min-h-7 items-center justify-between gap-1">
              <Badge variant="secondary" className="font-mono">
                image {first + i + 1}
              </Badge>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={thumb.isPending}
                title="прибрати"
                aria-label={`прибрати image ${first + i + 1}`}
                onClick={() => save(images.filter((other) => other.path !== image.path))}
              >
                <XIcon />
              </Button>
            </figcaption>
            <Textarea
              rows={2}
              className="min-h-12 text-xs"
              placeholder="що з нею зробити"
              aria-label={`що зробити з image ${first + i + 1}`}
              value={noteOf(image)}
              maxLength={NOTE_MAX}
              onChange={(e) => setDrafts({ ...drafts, [image.path]: e.target.value })}
              onBlur={() => commit(image)}
            />
          </figure>
        ))}

        {!full && (
          <label
            {...drop}
            className={cn(
              "bg-sunken text-muted-foreground hover:border-primary/50 grid aspect-video cursor-pointer place-items-center rounded-md border border-dashed text-xs transition-colors",
              over && "border-primary bg-primary/5",
              locked && "pointer-events-none opacity-40",
            )}
          >
            <input
              type="file"
              multiple
              className="sr-only"
              accept="image/png,image/jpeg,image/webp"
              disabled={locked}
              aria-label="додати картинку"
              onChange={(e) => {
                const input = e.target;
                // Поле чистимо одразу: інакше повторний вибір того самого файлу не викличе події.
                const files = [...(input.files ?? [])];
                input.value = "";
                void add(files);
              }}
            />
            <span className="flex items-center gap-1 px-1 text-center">
              {upload.isPending ? (
                "завантажую…"
              ) : (
                <>
                  <PlusIcon className="size-3.5 shrink-0" />
                  {over ? "відпустіть" : "додати"}
                </>
              )}
            </span>
          </label>
        )}
      </div>

      <ErrorNote error={refused ?? upload.error ?? thumb.error} />
    </div>
  );
}
