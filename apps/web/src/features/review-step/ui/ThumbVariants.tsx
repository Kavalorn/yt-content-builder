import { useState, type DragEvent } from "react";
import { PlusIcon, XIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Badge, Button, ErrorNote, InfoTip } from "@/shared/ui";
import { letterOf } from "@/entities/ab-test";
import { useThumb, useUploadThumbVariant } from "@/entities/job";

/**
 * Мініатюри для A/B-тесту: A — головна, B і C — поруч із нею.
 *
 * Три місця рядком, бо саме так їх і порівнюють — поруч. B і C беруться звідки
 * завгодно: кадр серії кнопкою «у тест» або своя картинка просто сюди. Друге —
 * єдиний шлях у ручному режимі: серії там немає зовсім.
 *
 * Порожнє місце приймає файл лише наступне по черзі. Варіанти стоять списком, і
 * картинка, кинута в C при порожньому B, однаково стала б B, — краще, щоб це
 * було видно одразу.
 */

/** Ті самі розширення, що приймає сервер. */
const IMAGE = /\.(png|jpe?g|webp)$/i;

export function ThumbVariants({
  jobId,
  main,
  mainStamp,
  test,
  locked,
}: {
  jobId: string;
  /** Головна мініатюра — A. `null` — її ще немає. */
  main: string | null;
  /** Версія головної: шлях сталий, а файл за ним підмінюється. */
  mainStamp: number;
  /** B і C — шляхами. */
  test: string[];
  /** Головну саме завантажують — чіпати варіанти зарано. */
  locked: boolean;
}) {
  const thumb = useThumb(jobId);
  const upload = useUploadThumbVariant(jobId);
  const [refused, setRefused] = useState<string | null>(null);
  const busy = locked || thumb.isPending || upload.isPending;

  const add = (file: File, after?: () => void) => {
    setRefused(null);
    if (!IMAGE.test(file.name)) {
      setRefused(`${file.name}: картинка має бути png, jpg або webp`);
      after?.();
      return;
    }
    upload.mutate(file, { onSettled: after });
  };

  const remove = (file: string) => {
    setRefused(null);
    thumb.mutate({ test: test.filter((f) => f !== file) });
  };

  return (
    <div className="grid gap-2">
      <span className="flex items-center gap-1 text-sm font-medium">
        A/B-тест
        <InfoTip>
          <p>
            A — головна мініатюра, вона й поїде на канал. B і C — варіанти для A/B-тесту в YouTube
            Studio: свої картинки сюди або кадри серії кнопкою «у тест».
          </p>
          <p>
            Назви до них і вибір, котрий варіант стане головним, — у картці публікації: там варіант
            видно цілим, картинкою з назвою.
          </p>
          <p>
            Кожна вписується в 1280×720, як і головна: YouTube стискає всі варіанти тесту до 480p,
            щойно хоч один менший. Після публікації всі три чекають у панелі публікації.
          </p>
        </InfoTip>
      </span>

      <div className="grid max-w-xl grid-cols-3 gap-2">
        <Slot letter="A" src={main ? `${fileUrl(main)}&v=${mainStamp}` : null} />
        {[0, 1].map((i) => {
          const file = test[i];
          const letter = letterOf(i + 1);
          return file ? (
            <Slot
              key={file}
              letter={letter}
              src={`${fileUrl(file)}&w=420`}
              busy={busy}
              onRemove={() => remove(file)}
            />
          ) : (
            <Drop
              key={`empty-${letter}`}
              letter={letter}
              active={i === test.length}
              busy={busy}
              uploading={upload.isPending && i === test.length}
              onFile={add}
              onRefuse={setRefused}
            />
          );
        })}
      </div>

      <ErrorNote error={refused ?? upload.error ?? thumb.error} />
    </div>
  );
}

/**
 * Заповнене місце. B і C можна прибрати з тесту; A змінюють головною
 * картинкою вище — або в картці публікації, обмінявши з варіантом.
 */
function Slot({
  letter,
  src,
  busy = false,
  onRemove,
}: {
  letter: string;
  src: string | null;
  busy?: boolean;
  onRemove?: () => void;
}) {
  return (
    <figure className="grid min-w-0 content-start gap-1">
      {src ? (
        <img
          src={src}
          alt={`мініатюра ${letter}`}
          className="aspect-video w-full rounded-md border object-cover"
        />
      ) : (
        <div className="bg-sunken text-muted-foreground grid aspect-video place-items-center rounded-md border border-dashed text-xs">
          ще немає
        </div>
      )}
      <figcaption className="flex min-h-7 items-center justify-between gap-1">
        <Badge variant="secondary">{letter}</Badge>
        {onRemove && (
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={busy}
            title="прибрати з тесту"
            aria-label={`прибрати ${letter} з тесту`}
            onClick={onRemove}
          >
            <XIcon />
          </Button>
        )}
      </figcaption>
    </figure>
  );
}

/**
 * Порожнє місце варіанта: клік відкриває вибір файлу, файл можна й кинути.
 *
 * Картинка, перетягнута з іншої вкладки, — це посилання, а не байти, і
 * дістати їх ми не можемо. Такий випадок називається словами, а не мовчазним
 * нічим — так само, як біля головної.
 */
function Drop({
  letter,
  active,
  busy,
  uploading,
  onFile,
  onRefuse,
}: {
  letter: string;
  /** Наступне по черзі місце — лише воно приймає файл. */
  active: boolean;
  busy: boolean;
  uploading: boolean;
  onFile: (file: File, after?: () => void) => void;
  onRefuse: (text: string) => void;
}) {
  const [over, setOver] = useState(false);
  const disabled = !active || busy;

  const drop = {
    onDragOver: (e: DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      if (!disabled) setOver(true);
    },
    onDragLeave: (e: DragEvent<HTMLLabelElement>) => {
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      setOver(false);
    },
    onDrop: (e: DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      setOver(false);
      if (disabled) return;
      const file = e.dataTransfer.files?.[0];
      if (file) onFile(file);
      else onRefuse("перетягніть файл із теки — картинку з іншої вкладки браузер віддає лише посиланням");
    },
  };

  return (
    <figure className="grid min-w-0 content-start gap-1">
      <label
        {...drop}
        className={cn(
          "bg-sunken text-muted-foreground hover:border-primary/50 grid aspect-video cursor-pointer place-items-center rounded-md border border-dashed text-xs transition-colors",
          over && "border-primary bg-primary/5",
          disabled && "pointer-events-none opacity-40",
        )}
      >
        <input
          type="file"
          className="sr-only"
          accept="image/png,image/jpeg,image/webp"
          disabled={disabled}
          aria-label={`додати мініатюру ${letter}`}
          onChange={(e) => {
            const input = e.target;
            const file = input.files?.[0];
            // Поле чистимо й після відмови: інакше повторний вибір того самого
            // файлу не викличе події, і друга спроба виглядала б як ніщо.
            if (file) onFile(file, () => (input.value = ""));
          }}
        />
        <span className="flex items-center gap-1 px-1 text-center">
          {uploading ? (
            "завантажую…"
          ) : (
            <>
              <PlusIcon className="size-3.5 shrink-0" />
              {over ? "відпустіть" : `додати ${letter}`}
            </>
          )}
        </span>
      </label>
      <figcaption className="flex min-h-7 items-center">
        <Badge variant="outline">{letter}</Badge>
      </figcaption>
    </figure>
  );
}
