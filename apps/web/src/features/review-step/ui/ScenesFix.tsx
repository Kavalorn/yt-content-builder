import { useEffect, useState, type ClipboardEvent } from "react";
import { ImagePlusIcon, XIcon } from "lucide-react";
import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  ActionPanel,
  Badge,
  Button,
  ErrorNote,
  Field,
  Label,
  LogBox,
  LogLine,
  Note,
  Textarea,
} from "@/shared/ui";
import { useFixScenes } from "@/entities/job";
import {
  choiceOf,
  modelOf,
  ModelPicker,
  PaidConfirm,
  useJobProfiles,
  type ProfileChoice,
} from "@/entities/profile";
import { artifactsOf, type ScenesArtifacts } from "../model/artifacts";

/**
 * Правка композиції словами.
 *
 * Кнопка «Переписати» в шапці кроку є й без цього, але вона про інше: вона
 * викидає годину роботи й дає нове відео, а не виправлене. Тут — те, заради
 * чого людина взагалі дивиться кадри: побачила одне місце, сказала про нього
 * своїми словами, решта лишилась як була.
 *
 * Таблетки актів не фільтр і не вибір — вони просто дописують номер із часом,
 * щоб «в акті такому-то» не доводилось згадувати, дивлячись на кадр.
 *
 * Знімок екрана — те саме, тільки пальцем. «Підпис налазить на графік» описує
 * одне з чотирьох місць кадру, і словами відрізнити їх довше, ніж показати;
 * модель дістає шлях до картинки разом зі словами й відкриває її сама. Вставка
 * з буфера тут головніша за вибір файлу: знімок екрана і так уже в буфері, а до
 * файлу його спершу довелось би зберегти.
 */

/** Що приймає сервер; заразом — імена для того, що прийшло з буфера без імені. */
const SHOT_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
export function ScenesFix({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ScenesArtifacts>(step);
  const fix = useFixScenes(job.id);
  const { data: profiles } = useJobProfiles(job.id);
  const [text, setText] = useState("");
  const [shot, setShot] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  /** Обрано саме для правок. `null` — те саме, що в кроці. */
  const [tuned, setTuned] = useState<ProfileChoice | null>(null);
  const [tuning, setTuning] = useState(false);
  /** Платну модель для правки теж підтверджують — витрати ті самі. */
  const [paid, setPaid] = useState(false);
  const [ask, setAsk] = useState<ProfileChoice | null>(null);

  // Локальне посилання на картинку живе рівно поки вибрана вона сама: без
  // прибирання кожен наступний знімок лишав би за собою копію в памʼяті вкладки.
  useEffect(() => {
    if (!shot) return setPreview(null);
    const url = URL.createObjectURL(shot);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [shot]);

  /*
   * Знімок екрана з буфера. Браузер віддає його файлом, у якого ім'я або
   * випадкове, або відсутнє, а сервер приймає за розширенням — тож ім'я
   * дописуємо тут, інакше вставлене з буфера відбивалось би як «не та картинка».
   */
  const paste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const file = Array.from(e.clipboardData.files).find((f) => SHOT_EXT[f.type]);
    if (!file) return;
    e.preventDefault();
    setShot(new File([file], `screenshot.${SHOT_EXT[file.type]}`, { type: file.type }));
  };

  const acts = a.acts ?? [];
  const fixes = a.fixes ?? [];

  /*
   * Модель кроку — вона ж і типова модель правки.
   *
   * Раніше правку мовчки зсувало на дешевшу модель: виклик дрібний, ходів
   * десяток. Дрібний він, однак, лише на вигляд — править він ту саму
   * композицію, і слабша модель ламає її так само легко, як пише. Тому типово
   * тут те саме, що й на всьому відео, а інше вибирає той, хто дивився кадри.
   */
  const current = tuned ?? choiceOf(profiles, "scenes");

  // Черга на сервері одна: поки задача в роботі, правку не приймуть — і кнопка
  // має гаснути одразу, а не після 409 у відповідь.
  const busy = fix.isPending || job.status === "running" || job.status === "pending";

  const mention = (label: string) =>
    setText((was) => (was.trim() ? `${was.trim()}\n${label}: ` : `${label}: `));

  return (
    <ActionPanel>
      <Field label="Що виправити" hint="Знімок екрана вставляється прямо в поле — Ctrl+V.">
        <Textarea
          value={text}
          rows={3}
          maxLength={4000}
          disabled={busy}
          placeholder="в акті 3 підпис налазить на графік — підніми його вище"
          onChange={(e) => setText(e.target.value)}
          onPaste={paste}
        />
      </Field>

      {shot && preview ? (
        <div className="bg-sunken flex flex-wrap items-center gap-3 rounded-md border p-2">
          <img
            src={preview}
            alt="знімок до правки"
            className="max-h-28 rounded-sm border object-contain"
          />
          <span className="text-muted-foreground text-xs">
            {shot.name} ·{" "}
            {shot.size < 1e6 ? `${Math.round(shot.size / 1e3)} КБ` : fmt.megabytes(shot.size)}
            <br />
            піде разом із текстом — модель відкриє картинку сама
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            disabled={busy}
            onClick={() => setShot(null)}
          >
            <XIcon className="size-4" />
            прибрати
          </Button>
        </div>
      ) : (
        <label
          className={cn(
            "bg-sunken hover:border-primary/50 flex w-fit cursor-pointer items-center gap-2 rounded-md border border-dashed px-3 py-2 text-sm transition-colors",
            busy && "pointer-events-none opacity-50",
          )}
        >
          <input
            type="file"
            className="sr-only"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setShot(file);
              e.target.value = "";
            }}
          />
          <ImagePlusIcon className="text-primary size-4" />
          Додати знімок екрана
          <span className="text-muted-foreground text-xs">png, jpg або webp</span>
        </label>
      )}

      {acts.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {acts.map((act) => (
            <Badge
              key={act.act}
              asChild
              variant="secondary"
              className="cursor-pointer hover:bg-accent"
            >
              <button
                type="button"
                disabled={busy}
                title={`${fmt.clock(act.start)}–${fmt.clock(act.end)}`}
                onClick={() =>
                  mention(`Акт ${act.act} (${fmt.clock(act.start)}–${fmt.clock(act.end)})`)
                }
              >
                Акт {act.act}
              </button>
            </Badge>
          ))}
          <Badge asChild variant="secondary" className="cursor-pointer hover:bg-accent">
            <button type="button" disabled={busy} onClick={() => mention("Кінцівка")}>
              Кінцівка
            </button>
          </Badge>
        </div>
      )}

      {profiles && current.model && (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="text-muted-foreground">Правка піде на</span>
            <Badge variant="secondary" className="font-mono">
              {current.model}
              {current.effort ? ` · ${current.effort}` : ""}
            </Badge>
            <span className="text-muted-foreground">
              {tuned ? "— обрано для правок" : "— модель кроку"}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setTuning((was) => !was)}
            >
              {tuning ? "сховати" : "змінити"}
            </Button>
            {tuned && (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setTuned(null);
                  setPaid(false);
                }}
              >
                повернути модель кроку
              </Button>
            )}
          </div>

          {tuning && (
            <div className="bg-sunken grid gap-3 rounded-md border p-3">
              <ModelPicker
                value={current}
                ability={profiles.abilities.scenes ?? "agent"}
                models={profiles.models}
                providers={profiles.providers}
                efforts={profiles.efforts}
                pricedAt={profiles.pricedAt}
                disabled={busy}
                onChange={(next) => {
                  if (modelOf(profiles, next)?.confirm) setAsk(next);
                  else {
                    setTuned(next);
                    setPaid(false);
                  }
                }}
              />
              <Note className="text-xs">
                Діє тільки на цю правку — модель самого кроку лишається тією ж. Лагодження,
                якщо композиція після правки не збереться, піде на ній же.
              </Note>
            </div>
          )}
        </div>
      )}

      <PaidConfirm
        model={ask ? modelOf(profiles, ask) : null}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          if (ask) {
            setTuned(ask);
            setPaid(true);
          }
          setAsk(null);
        }}
      />

      <ErrorNote error={fix.error} />

      <div className="flex flex-wrap items-start gap-3">
        <Button
          disabled={busy || !text.trim()}
          title={busy ? "задача працює — дочекайтесь або зупиніть її" : undefined}
          onClick={() =>
            fix.mutate(
              // Порожньо означає «модель кроку»: те, чого не вибирали, не
              // їде на сервер узагалі.
              {
                notes: text,
                shot,
                provider: tuned?.provider,
                model: tuned?.model,
                effort: tuned?.effort,
                confirmPaid: paid,
              },
              {
                onSuccess: () => {
                  setText("");
                  setShot(null);
                  setTuning(false);
                },
              },
            )
          }
        >
          Виправити
        </Button>
        <Note className="flex-1">
          Один виклик моделі: поправить лише назване, перевірить типи й перезніме кадри. Крок
          спиниться на них іще раз — буде видно, що вийшло.
        </Note>
      </div>

      {fixes.length > 0 && (
        <div className="grid gap-1.5">
          <Label asChild>
            <span>Уже виправлено</span>
          </Label>
          <LogBox className="max-h-40">
            {fixes.map((done) => (
              <LogLine key={done.at} ts={done.at}>
                {done.text}
                {done.shot && (
                  <a
                    className="text-primary ml-2 hover:underline"
                    href={fileUrl(done.shot)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    знімок
                  </a>
                )}
              </LogLine>
            ))}
          </LogBox>
        </div>
      )}
    </ActionPanel>
  );
}
