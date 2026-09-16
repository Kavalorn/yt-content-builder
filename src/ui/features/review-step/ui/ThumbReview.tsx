import { useState, type DragEvent } from "react";
import { UploadIcon } from "lucide-react";
import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  ActionPanel,
  Button,
  ErrorNote,
  Field,
  Input,
  Note,
  Textarea,
} from "@/shared/ui";
import { useApproveStep, useThumb, useUploadThumb } from "@/entities/job";
import { artifactsOf, type ThumbArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Мініатюра: серія кадрів від Krea 2 Turbo — або своя картинка.
 *
 * Головне тут — сітка кадрів, і вона така велика саме тому, що вибирають у ній
 * не композицію, а текст. Модель уміє літери, але не щоразу: з шести кадрів по
 * одному промпту два-три виходять із чистим написом, решта — із зайвою літерою
 * в слові. Побачити це можна тільки очима й тільки на повному розмірі, тож
 * кадри показані великими, а поруч — та сама картинка завширшки 168 пікселів,
 * як у стрічці телефона.
 *
 * Через це ж тут дві кнопки, а не одна. «Згенерувати» дописує серію новими
 * зернами того самого промпту — це найчастіша дія, бо промпт зазвичай хороший,
 * а от напис не вийшов. Промпт міняють рідше, і тоді просто правлять поле.
 *
 * `manual` — картинку дає людина, і тоді тут немає жодної кнопки, за якою
 * стоїть відеокарта: тільки поле для файлу.
 *
 * У режимі `авто` цю панель відкривають уже після роботи: промпт написав і кадр
 * обрав Клод, а зверху стоїть рядок про те, який саме текст він замовляв і чому
 * взяв цей кадр. Усі поля лишаються робочими — автомат не забирає в людини
 * право перебрати серію самому.
 */
/*
 * Ті самі розширення, що приймає сервер.
 *
 * Перевіряємо в себе не замість нього, а раніше за нього: відповідь про
 * невдалий файл приходить після того, як він поїхав на сервер, а двадцять
 * мегабайтів заради «це не картинка» — задовга дорога до очевидного. Ім'я, а
 * не MIME: сервер розбирає саме розширення, і розходитись тут із ним означало
 * б приймати те, що він потім відхилить.
 */
const IMAGE = /\.(png|jpe?g|webp)$/i;

export function ThumbReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ThumbArtifacts>(step);
  const thumb = useThumb(job.id);
  const upload = useUploadThumb(job.id);
  const approve = useApproveStep(job.id);
  const byHand = job.thumb_mode === "manual";

  const [prompt, setPrompt] = useState(a.prompt ?? "");
  const [count, setCount] = useState(6);
  // Шлях до картинки сталий, а файл за ним підмінюється — без позначки браузер
  // показував би попередню.
  const [stamp, setStamp] = useState(0);
  /** Файл тягнуть над полем просто зараз — поле має це показувати. */
  const [over, setOver] = useState(false);
  /** Відмова ще до відправки: не той файл або взагалі не файл. */
  const [refused, setRefused] = useState<string | null>(null);

  const candidates = a.candidates ?? [];
  const pick = a.pick ?? 0;

  /*
   * Картинку приймаємо навіть тоді, коли задача ще не починалась.
   *
   * Раніше тут стояла перевірка на slug: тека мініатюр названа ним, а заводив
   * його лише крок сценарію. Але обкладинку якраз і приносять наперед — вона
   * буває намальована до того, як написано текст, — тож тепер ім'я теки
   * заводить сам маршрут вивантаження, а поле більше нічого не чекає.
   */
  const locked = upload.isPending;

  /** Прогін до кроку ще не дійшов — картинку чи промпт приносять наперед. */
  const queued = step.status === "pending";
  const dirty = prompt.trim() !== (a.prompt ?? "").trim();

  /*
   * Крок стоїть і чекає людину — але не завжди є з чим його зрушити.
   *
   * `awaiting_input` тут означає три різні речі: «принеси картинку» в ручному
   * режимі, «впиши промпт» у звичайному й «я не знайшов кадру без вад» після
   * автоматичних спроб. Кнопка потрібна в першому й третьому: у першому вона
   * каже кроку передивитись теку, у третьому — взяти те, що ви обрали. У
   * другому рухати нема чим, і замість неї працює «Згенерувати».
   */
  const resumable = step.status === "awaiting_input" && (byHand || Boolean(a.path));
  const resumeBar = resumable && (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="outline"
        disabled={approve.isPending}
        onClick={() => approve.mutate({ step: step.key })}
      >
        {byHand ? "Перечитати теку" : "Продовжити з обраним"}
      </Button>
      <ErrorNote error={approve.error} />
    </div>
  );

  /** Файл із поля або з-під курсора — далі дорога одна. */
  const send = (file: File | null | undefined, after?: () => void) => {
    setRefused(null);
    if (!file) return;
    if (!IMAGE.test(file.name)) {
      setRefused(`${file.name}: картинка має бути png, jpg або webp`);
      // Поле теж чистимо: інакше повторний вибір ТОГО САМОГО файлу не викличе
      // події, і друга спроба виглядала б так, ніби нічого не сталось.
      after?.();
      return;
    }
    upload.mutate(file, {
      onSuccess: () => {
        after?.();
        setStamp(Date.now());
      },
    });
  };

  /*
   * Перетягування.
   *
   * `dragOver` доводиться перехоплювати щоразу: без `preventDefault` браузер
   * вважає, що тут кидати не можна, і показує курсор із перекресленим кружком
   * — навіть коли обробник кидання на місці.
   *
   * З-під курсора приходить не тільки файл. Картинка, перетягнута з іншої
   * вкладки, — це посилання, а не байти, і дістати їх ми не можемо: чужий сайт
   * не зобов'язаний віддавати нам свій файл. Тому такий випадок називається
   * словами, а не мовчазним нічим.
   */
  const drop = {
    onDragOver: (e: DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      if (!locked) setOver(true);
    },
    onDragLeave: (e: DragEvent<HTMLLabelElement>) => {
      // Курсор, що переповз на дитину поля, — це не вихід із поля.
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      setOver(false);
    },
    onDrop: (e: DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      setOver(false);
      if (locked) return;

      const file = e.dataTransfer.files?.[0];
      if (!file) {
        setRefused(
          "перетягніть файл із теки — картинку з іншої вкладки браузер віддає лише посиланням",
        );
        return;
      }
      send(file);
    },
  };

  const picker = (
    <label
      {...drop}
      className={cn(
        "bg-sunken hover:border-primary/50 flex cursor-pointer flex-wrap items-center gap-2 rounded-md border border-dashed p-3 text-sm transition-colors",
        locked && "pointer-events-none opacity-50",
        over && "border-primary bg-primary/5",
      )}
    >
      <input
        type="file"
        className="sr-only"
        accept="image/png,image/jpeg,image/webp"
        disabled={locked}
        onChange={(e) => send(e.target.files?.[0], () => (e.target.value = ""))}
      />
      <UploadIcon className="text-primary size-4" />
      {upload.isPending
        ? "завантажую…"
        : over
          ? "Відпустіть — візьму цей файл"
          : byHand
            ? "Вибрати картинку"
            : "Вставити свою картинку"}
      <span className="text-muted-foreground text-xs">
        png, jpg або webp — перетягніть сюди файл або тицьніть; впишеться в 1280×720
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

  if (byHand) {
    return (
      <ActionPanel className="gap-4">
        <Note>
          Мініатюра в ручному режимі: модель її не чіпає — крок бере той файл, що ви дасте.
          Повернути генерацію можна перемикачем у рядку кроку.
        </Note>

        {preview}
        {picker}
        <ErrorNote error={refused ?? upload.error} />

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

        {a.jpg && (
          <Note>
            Для завантаження: <code className="font-mono">{a.jpg}</code> — PNG 1280×720 із
            фотофоном не влазить у дозволені YouTube два мегабайти, тому поруч лежить jpeg.
          </Note>
        )}

        {resumeBar}

        <ErrorNote error={thumb.error} />
        <ContinueBar jobId={job.id} step={step} />
      </ActionPanel>
    );
  }

  return (
    <ActionPanel className="gap-4">
      {/* Слід автомата. Промпт і кадр обрала модель, і без цього рядка панель
          виглядала б так, ніби це зробила людина й забула, що саме. */}
      {a.auto && (
        <Note>
          Мініатюру вів Клод: сам написав промпт, подивився на кадри й вибрав.
          {a.top && (
            <>
              {" "}
              Текст: <b>«{a.top}»</b>
              {a.bottom && (
                <>
                  {" "}
                  / <b>«{a.bottom}»</b>
                </>
              )}
              .
            </>
          )}
          {a.verdict && <> {a.verdict}</>}
          {a.rounds ? ` Пачок знадобилось: ${a.rounds}.` : ""}
        </Note>
      )}

      <Field
        label="Промпт для Krea 2 Turbo"
        hint="англійською, і напис на кадрі — теж: кирилицю модель ламає майже завжди"
      >
        <Textarea
          value={prompt}
          rows={4}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            'cinematic YouTube thumbnail, a cracked GPU on a dark workbench, ' +
            'teal rim light, bold white text "LOCAL TTS BREAKS" across the top, high contrast'
          }
        />
      </Field>

      <div className="flex flex-wrap items-end gap-3">
        <Field label="Кадрів за прогін" className="w-40">
          <Input
            type="number"
            min={1}
            max={24}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          />
        </Field>
        <span className="text-muted-foreground pb-2 text-xs">
          приблизно хвилина на кадр, плюс півтори на завантаження ваг
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={thumb.isPending || !prompt.trim()}
          title="п'ять хвилин відеокарти — задача стане в чергу"
          onClick={() => thumb.mutate({ prompt, count, action: "generate" })}
        >
          {candidates.length > 0 ? "Згенерувати ще" : "Згенерувати"}
        </Button>
        <Button
          variant="outline"
          disabled={thumb.isPending || !dirty}
          onClick={() => thumb.mutate({ prompt, action: "save" })}
        >
          Зберегти промпт
        </Button>
        {candidates.length > 0 && (
          <Button
            variant="ghost"
            disabled={thumb.isPending}
            title="прибирає кадри зі списку; самі файли лишаються на диску"
            onClick={() => thumb.mutate({ action: "clear" })}
          >
            Очистити серію
          </Button>
        )}
      </div>

      {dirty && candidates.length > 0 && (
        <Note>Промпт змінено — кадри нижче намальовані попереднім.</Note>
      )}

      {a.custom && preview && (
        <div className="grid gap-1.5">
          {preview}
          <Note className="text-xs">своя картинка — згенеровані кадри нижче не діють</Note>
        </div>
      )}

      {candidates.length === 0 ? (
        <Note>
          {queued
            ? "Промпт можна вписати вже зараз — крок, дійшовши, візьме його й намалює серію."
            : "Кадрів ще немає. Впишіть промпт і натисніть «Згенерувати» — серія стане в чергу " +
              "до відеокарти й з'явиться тут уся."}
        </Note>
      ) : (
        <div className="grid gap-4">
          <span className="text-muted-foreground text-xs">
            {candidates.length} кадрів — тицьніть у той, де напис вийшов правильно
          </span>

          {candidates.map((src, i) => (
            <div className="grid gap-2" key={src}>
              <button
                type="button"
                title={i === pick ? "обрано" : "зробити обраним"}
                disabled={thumb.isPending}
                onClick={() => thumb.mutate({ pick: i })}
                className={cn(
                  "overflow-hidden rounded-md border-2 transition-colors disabled:opacity-50",
                  i === pick ? "border-primary" : "border-transparent hover:border-primary/40",
                )}
              >
                <img src={fileUrl(src)} alt={`кадр ${i + 1}`} className="w-full" />
              </button>

              {/* Той самий файл у розмірі стрічки телефона. Напис, який на весь
                  екран читається, тут часто зникає — і це єдиний чесний тест. */}
              <div className="flex items-end justify-between gap-3">
                <span className="text-muted-foreground text-xs">
                  кадр {i + 1}
                  {i === pick && " · обраний"}
                </span>
                <img
                  style={{ width: 168 }}
                  src={fileUrl(src)}
                  alt="168 пікселів завширшки"
                  title="168 px — як у стрічці телефона"
                  className="rounded-xs border"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {picker}
      <ErrorNote error={refused ?? upload.error} />

      {a.jpg && (
        <Note>
          Для завантаження: <code className="font-mono">{a.jpg}</code> — PNG 1280×720 із фотофоном
          не влазить у дозволені YouTube два мегабайти, тому поруч лежить jpeg.
        </Note>
      )}

      {resumeBar}

      <ErrorNote error={thumb.error} />
      <ContinueBar jobId={job.id} step={step} />
    </ActionPanel>
  );
}
