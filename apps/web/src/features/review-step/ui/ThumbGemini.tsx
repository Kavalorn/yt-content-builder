import { useState } from "react";
import { ExternalLinkIcon, PencilIcon, PlusIcon } from "lucide-react";
import type { Job } from "@/shared/api";
import { ThumbTemplateText, fileUrl, useFileText } from "@/shared/api";
import { cn, readStored, writeStored } from "@/shared/lib";
import { Button, ErrorNote, InfoTip, Note } from "@/shared/ui";
import { useThumbRefs, useUploadThumbRef } from "@/entities/catalog";
import {
  GEMINI_IMAGES_MAX,
  GEMINI_LEVEL,
  GEMINI_MODEL,
  GEMINI_PROMPT,
  copyAndOpenGemini,
  copyImageAndOpenGemini,
  openInGemini,
  useGeminiExtension,
} from "../model/gemini";

/** Вибір еталонів один на всі задачі: стиль каналу від відео до відео той самий. */
const STORED = "thumb.gemini.refs";

const storedRefs = (): string[] => {
  try {
    const value: unknown = JSON.parse(readStored(STORED) ?? "[]");
    return Array.isArray(value) ? value.filter((p): p is string => typeof p === "string") : [];
  } catch {
    return [];
  }
};

/**
 * Мініатюра в чаті Gemini, а не моделлю OpenRouter: кнопка відкриває вкладку
 * з моделлю, промптом за назвою й сценарієм задачі та вибраними еталонами.
 * Надсилає людина. Готова картинка вертається кнопкою «у задачу», яку
 * розширення ставить на картинки у відповіді Gemini, або файлом у «Вставити
 * свою картинку» — далі крок про різницю не знає.
 *
 * `thumb` — мініатюра, що вже стоїть у задачі: «Редагувати в Gemini» відкриває
 * ту саму вкладку, але в полі лише її файл — ні тексту, ні еталонів.
 */
export function ThumbGemini({ job, thumb, className }: { job: Job; thumb?: string | null; className?: string }) {
  const extension = useGeminiExtension();
  const script = useFileText(job.state.scriptPath);
  const { data: thumbRefs = [] } = useThumbRefs();
  const upload = useUploadThumbRef();
  const [picked, setPicked] = useState(storedRefs);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  // Еталон, якого вже немає в теці, не рахуємо й не шлемо.
  const known = new Set(thumbRefs.map((r) => r.path));
  const refs = picked.filter((p) => known.has(p));
  const full = refs.length >= GEMINI_IMAGES_MAX;

  const keep = (next: string[]) => {
    setPicked(next);
    writeStored(STORED, JSON.stringify(next));
  };
  const toggle = (path: string) => keep(refs.includes(path) ? refs.filter((p) => p !== path) : [...refs, path]);

  // Завантажене одразу вибране — як у пісочниці: додають, щоб із ним малювати.
  const add = async (files: File[]) => {
    let before = known;
    let next = refs;
    for (const file of files) {
      const list = await upload.mutateAsync(file).catch(() => null);
      if (!list) break;
      for (const r of list) {
        if (!before.has(r.path) && !next.includes(r.path) && next.length < GEMINI_IMAGES_MAX) next = [...next, r.path];
      }
      before = new Set(list.map((r) => r.path));
    }
    keep(next);
  };

  const prompt = ThumbTemplateText.render(
    GEMINI_PROMPT,
    ThumbTemplateText.values({ title: job.title, description: job.description, script: script.data ?? null }),
  ).text;

  /** Вкладка Gemini: з розширенням — заповнена, без нього — порожня, а що вставити, лежить у буфері. */
  const launch = async (withExtension: () => Promise<void>, without: () => Promise<string>) => {
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      if (extension) {
        await withExtension();
        setDone("відкрито");
      } else {
        setDone(await without());
      }
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const open = () =>
    launch(
      () => openInGemini(prompt, refs, { id: job.id, title: job.title }),
      () => copyAndOpenGemini(prompt).then(() => "промпт у буфері"),
    );

  const edit = (path: string) =>
    launch(
      () => openInGemini("", [path], { id: job.id, title: job.title }),
      () => copyImageAndOpenGemini(path).then(() => "мініатюра в буфері"),
    );

  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-center gap-1 text-sm font-medium">
        Gemini
        <InfoTip>
          <p>
            Нова вкладка Gemini: {GEMINI_MODEL}, міркування {GEMINI_LEVEL}, промпт із назвою й
            сценарієм цієї задачі та вибрані еталони — у порядку номерів. «Надіслати» натискаєте
            самі.
          </p>
          <p>
            Готова картинка: наведіть на неї в Gemini й натисніть «у задачу» — вона стане
            мініатюрою цієї задачі. Або файлом у «Вставити свою картинку».
          </p>
          <p>
            «Редагувати в Gemini» — та сама вкладка, але в полі лише файл поточної мініатюри: ні
            тексту, ні еталонів. Що змінити, пишете самі.
          </p>
          <p>Вибір еталонів спільний для всіх задач. Що не вийшло, Gemini покаже табличкою вгорі праворуч.</p>
          <pre className="mt-2 max-h-60 overflow-y-auto border-t pt-2 font-mono text-xs whitespace-pre-wrap">{prompt}</pre>
        </InfoTip>
        <span className="text-muted-foreground ml-auto text-xs font-normal tabular-nums">
          {refs.length}/{GEMINI_IMAGES_MAX}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {thumbRefs.map((r) => {
          const order = refs.indexOf(r.path);
          const on = order >= 0;
          return (
            <button
              key={r.path}
              type="button"
              title={on ? `${order + 1}: ${r.name} — зняти` : `${r.name} — додати`}
              aria-pressed={on}
              disabled={!on && full}
              onClick={() => toggle(r.path)}
              className={cn(
                "bg-sunken relative aspect-video overflow-hidden rounded-md border-2 transition-all disabled:cursor-not-allowed disabled:opacity-40",
                on ? "border-primary" : "hover:border-primary/50 border-transparent opacity-80 hover:opacity-100",
              )}
            >
              <img src={`${fileUrl(r.path)}&w=420`} alt={r.name} className="size-full object-cover" loading="lazy" />
              {on ? (
                <span className="bg-primary text-primary-foreground absolute top-1 left-1 grid size-5 place-items-center rounded-full text-[11px] font-semibold tabular-nums">
                  {order + 1}
                </span>
              ) : (
                <span className="absolute top-1 left-1 grid size-5 place-items-center rounded-full border border-white/60 bg-black/50 text-white">
                  <PlusIcon className="size-3" />
                </span>
              )}
            </button>
          );
        })}

        <label
          className={cn(
            "bg-sunken hover:border-primary/50 text-muted-foreground hover:text-foreground flex aspect-video cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed text-xs transition-colors",
            (upload.isPending || full) && "pointer-events-none opacity-50",
          )}
        >
          <input
            type="file"
            className="sr-only"
            multiple
            accept="image/png,image/jpeg,image/webp"
            disabled={upload.isPending || full}
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              void add(files);
            }}
          />
          <PlusIcon className="size-4" />
          {upload.isPending ? "завантажую…" : "Додати"}
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          disabled={busy || !script.data}
          title={script.data ? undefined : "сценарію ще немає"}
          onClick={() => void open()}
        >
          <ExternalLinkIcon />
          {busy ? "відкриваю…" : "Відкрити в Gemini"}
        </Button>
        {thumb && (
          <Button variant="outline" disabled={busy} onClick={() => void edit(thumb)}>
            <PencilIcon />
            Редагувати в Gemini
          </Button>
        )}
        {done && <Note className="text-xs">{done}</Note>}
        {!extension && (
          <Note className="flex items-center gap-1 text-xs">
            без розширення — лише буфер
            <InfoTip>
              Модель, еталони й промпт у вкладку ставить розширення. Встановити: chrome://extensions →
              «Режим розробника» → «Завантажити розпаковане» → тека apps/gemini-extension, потім
              оновити цю сторінку. Без нього кнопки відкривають порожній Gemini, а в буфер кладуть
              промпт («Відкрити») чи саму мініатюру («Редагувати») — вставте її туди Ctrl+V.
            </InfoTip>
          </Note>
        )}
      </div>

      <ErrorNote error={error ?? upload.error} />
    </div>
  );
}
