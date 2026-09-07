import { useState } from "react";
import { UploadIcon } from "lucide-react";
import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  ActionPanel,
  Badge,
  Button,
  ErrorNote,
  Field,
  FieldRow,
  Input,
  Note,
  Textarea,
} from "@/shared/ui";
import { useApproveStep, useThumb, useUploadThumb } from "@/entities/job";
import { artifactsOf, type ThumbArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Мініатюра: заголовок і варіанти макета на вибір — або своя картинка.
 *
 * Панель має два обличчя, і вирішує це не стан кроку, а режим мініатюри.
 *
 * `design` — намальована композиція: кандидати на вибір, дві кнопки перезбірки
 * й підказки заголовків від моделі. Дві кнопки розділені навмисно, бо коштують
 * вони по-різному. «Перезібрати» — це кадри Remotion із наявної композиції,
 * секунди; «перемалювати» — виклик Клода на кілька хвилин. Якби кнопка була
 * одна, кожна правка коми в заголовку коштувала б як нова робота.
 *
 * `manual` — картинку дає людина, і тоді тут немає жодної кнопки, за якою
 * стоїть модель: тільки поле для файлу й поля тексту. Це і є сенс режиму —
 * крок, що проходиться при вичерпаному ліміті, коли решта відео вже готова й
 * чекає однієї картинки.
 */
export function ThumbReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ThumbArtifacts>(step);
  const thumb = useThumb(job.id);
  const upload = useUploadThumb(job.id);
  const approve = useApproveStep(job.id);
  const byHand = job.thumb_mode === "manual";

  const [title, setTitle] = useState(a.title ?? job.title);
  const [subtitle, setSubtitle] = useState(a.subtitle ?? "");
  const [badge, setBadge] = useState(a.badge ?? "");
  const [notes, setNotes] = useState("");
  // Шлях до картинки сталий, а файл за ним підмінюється — без позначки браузер
  // показував би попередню.
  const [stamp, setStamp] = useState(0);

  const candidates = a.candidates ?? [];
  const pick = a.pick ?? 0;

  /*
   * Тека мініатюр названа по slug, а його дає крок сценарію — доти класти файл
   * просто нікуди, і сервер такий запит однаково відхилить. Краще сказати це
   * полем, ніж помилкою після вибору файлу.
   */
  const named = Boolean(job.slug);
  const locked = upload.isPending || !named;

  /** Прогін до кроку ще не дійшов — картинку приносять наперед. */
  const queued = step.status === "pending";

  const text = {
    title,
    subtitle: subtitle.trim() || null,
    badge: badge.trim() || null,
  };
  const dirty =
    title.trim() !== (a.title ?? job.title).trim() ||
    text.subtitle !== (a.subtitle ?? null) ||
    text.badge !== (a.badge ?? null);

  const picker = (
    <label
      className={cn(
        "bg-sunken hover:border-primary/50 flex cursor-pointer flex-wrap items-center gap-2 rounded-md border border-dashed p-3 text-sm transition-colors",
        locked && "pointer-events-none opacity-50",
      )}
    >
      <input
        type="file"
        className="sr-only"
        accept="image/png,image/jpeg,image/webp"
        disabled={locked}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          upload.mutate(file, {
            onSuccess: () => {
              e.target.value = "";
              setStamp(Date.now());
            },
          });
        }}
      />
      <UploadIcon className="text-primary size-4" />
      {upload.isPending ? "завантажую…" : byHand ? "Вибрати картинку" : "Вставити свою картинку"}
      <span className="text-muted-foreground text-xs">
        {named
          ? "png, jpg або webp — впишеться в 1280×720"
          : "теки ще немає — вона з'явиться разом зі slug, а його дає крок сценарію"}
      </span>
    </label>
  );

  const preview = a.path ? (
    <img
      src={`${fileUrl(a.path)}&v=${stamp || step.finished_at || 0}`}
      alt="мініатюра"
      className="border-primary w-full max-w-md rounded-md border-2"
    />
  ) : null;

  const fields = (
    <>
      <Field
        label="Заголовок на мініатюрі"
        hint={
          byHand
            ? "на вашу картинку він не наноситься — це підпис для картки кроку"
            : title.trim().split(/\s+/).filter(Boolean).length > 5
              ? "довше за п'ять слів — кегль підбереться, але дрібним"
              : undefined
        }
      >
        <Input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !dirty) return;
            thumb.mutate({ ...text, action: byHand ? "save" : "recompose" });
          }}
        />
      </Field>

      <FieldRow>
        <Field label="Підзаголовок">
          <Input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="необов'язково"
          />
        </Field>
        <Field label="Бейдж">
          <Input value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="розбір" />
        </Field>
      </FieldRow>
    </>
  );

  if (byHand) {
    return (
      <ActionPanel className="gap-4">
        <Note>
          Мініатюра в ручному режимі: ні Клод, ні Remotion її не чіпають — крок бере той файл,
          що ви дасте. Повернути малювання можна перемикачем у рядку кроку.
        </Note>

        {preview}
        {picker}
        <ErrorNote error={upload.error} />

        {queued && (
          <Note>
            {a.path
              ? "Картинка вже лежить на місці, хоч прогін до кроку ще не дійшов: він її просто " +
                "візьме й піде далі, ні про що не питаючи."
              : "Черги ця картинка не чекає — файл можна принести просто зараз, хоч посеред " +
                "озвучки. Крок, дійшовши, візьме те, що лежить, і піде далі."}
          </Note>
        )}

        {!a.path && !queued && (
          <Note>
            Крок стоїть і чекає картинку. Її можна не тільки вибрати тут, а й покласти файлом
            у <code className="font-mono">{a.dir ?? "теку мініатюр цього відео"}</code> під
            іменем <code className="font-mono">upload.png</code> — крок візьме те, що знайде
            на диску.
          </Note>
        )}

        {fields}

        <div className="flex flex-wrap gap-2">
          <Button
            disabled={thumb.isPending || !dirty}
            onClick={() => thumb.mutate({ ...text, action: "save" })}
          >
            Зберегти поля
          </Button>

          {/* Файл могли покласти в теку повз панель — крок про це не дізнається
              сам, бо він стоїть і нікуди не дивиться. Це і є те натискання, за
              яким він передивиться диск. */}
          {step.status === "awaiting_input" && (
            <Button
              variant="outline"
              disabled={approve.isPending}
              onClick={() => approve.mutate({ step: step.key })}
            >
              Перечитати теку
            </Button>
          )}
        </div>

        <ErrorNote error={approve.error} />

        {a.jpg && (
          <Note>
            Для завантаження: <code className="font-mono">{a.jpg}</code> — PNG 1280×720 із
            фотофоном не влазить у дозволені YouTube два мегабайти, тому поруч лежить jpeg.
          </Note>
        )}

        <ErrorNote error={thumb.error} />
        <ContinueBar jobId={job.id} step={step} />
      </ActionPanel>
    );
  }

  return (
    <ActionPanel className="gap-4">
      {fields}

      {(a.suggestions?.length ?? 0) > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {a.suggestions!.map((s) => (
            <Badge
              key={s}
              asChild
              variant={title === s ? "default" : "secondary"}
              className="cursor-pointer"
            >
              <button type="button" onClick={() => setTitle(s)}>
                {s}
              </button>
            </Badge>
          ))}
        </div>
      )}

      <Field label="Побажання до макета" hint="піде в перемальовування">
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="кадр із відео на весь правий бік, заголовок у два рядки на плашці"
        />
      </Field>

      {a.custom && preview && (
        <div className="grid gap-1.5">
          {preview}
          <Note className="text-xs">
            своя картинка — намальовані варіанти нижче не діють
          </Note>
        </div>
      )}

      {candidates.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {candidates.map((src, i) => (
            <button
              key={src}
              type="button"
              title={i === pick ? "обрано" : "зробити обраним"}
              disabled={thumb.isPending}
              onClick={() => thumb.mutate({ pick: i })}
              className={cn(
                "overflow-hidden rounded-md border-2 transition-colors disabled:opacity-50",
                i === pick ? "border-primary" : "border-transparent hover:border-primary/40",
              )}
            >
              <img src={fileUrl(src)} alt={`варіант ${i + 1}`} className="w-full" />
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={thumb.isPending}
          onClick={() => thumb.mutate({ ...text, action: "recompose" })}
        >
          Перезібрати
        </Button>
        <Button
          variant="outline"
          disabled={thumb.isPending}
          title="виклик Клода на кілька хвилин"
          onClick={() => thumb.mutate({ ...text, notes, action: "redraw" })}
        >
          Перемалювати
        </Button>
        <Button
          variant="ghost"
          disabled={thumb.isPending}
          onClick={() => thumb.mutate({ action: "suggest" })}
        >
          Заголовки від моделі
        </Button>
      </div>

      {picker}

      <ErrorNote error={upload.error} />

      {dirty && (
        <Note>Текст змінено — натисніть «Перезібрати», щоб побачити його на кадрі.</Note>
      )}
      {a.component && (
        <Note>
          Композиція: <code className="font-mono">{a.component}</code> — її видно в Remotion Studio
          й можна правити руками.
        </Note>
      )}
      {a.jpg && (
        <Note>
          Для завантаження: <code className="font-mono">{a.jpg}</code> — PNG 1280×720 із фотофоном
          не влазить у дозволені YouTube два мегабайти, тому поруч лежить jpeg.
        </Note>
      )}

      <ErrorNote error={thumb.error} />
      <ContinueBar jobId={job.id} step={step} />
    </ActionPanel>
  );
}
