import { useState, type DragEvent } from "react";
import { UploadIcon } from "lucide-react";
import type { Job, Step } from "@/shared/api";
import { defaultTemplateOf, fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  ActionPanel,
  Badge,
  Button,
  ErrorNote,
  Field,
  InfoTip,
  Input,
  Note,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import { LETTERS, letterOf } from "@/entities/ab-test";
import { useThumbTemplates } from "@/entities/catalog";
import { useActiveChannel } from "@/entities/youtube";
import { useApproveStep, useThumb, useUploadThumb } from "@/entities/job";
import { artifactsOf, type ThumbArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { ThumbVariants } from "./ThumbVariants";

/**
 * Мініатюра: серія кадрів від моделі OpenRouter за шаблоном — або своя картинка.
 *
 * Головне тут — сітка кадрів, і вона така велика саме тому, що вибирають у ній
 * не композицію, а текст. Модель уміє літери, але не щоразу: з кількох кадрів
 * по одному промпту частина виходить із зайвою літерою в слові. Побачити це
 * можна тільки очима й тільки на повному розмірі, тож кадри показані великими,
 * а поруч — та сама картинка завширшки 168 пікселів, як у стрічці телефона.
 *
 * «Згенерувати» дописує серію новими кадрами того самого шаблону — це
 * найчастіша дія, бо шаблон зазвичай хороший, а от напис не вийшов. Шаблон
 * міняють рідше, і тоді просто обирають інший у списку.
 *
 * `manual` — картинку дає людина, і тоді тут немає жодної кнопки, за якою
 * стоять платні кадри: тільки поле для файлу.
 *
 * У режимі `авто` з перевіркою напису цю панель відкривають уже після роботи:
 * кадр обрав Клод, а зверху стоїть рядок про те, чому саме цей. Усі поля
 * лишаються робочими — автомат не забирає в людини право перебрати серію самому.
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

  const { data: templates } = useThumbTemplates();
  const { channels, active } = useActiveChannel();
  /** Канал задачі — або обраний, якщо свого вже немає: так само шукає й сервер. */
  const channel = channels.some((c) => c.id === job.channel_id) ? job.channel_id : active;
  /** Свій шаблон задачі; без нього крок бере типовий її каналу. */
  const templateId = job.state.thumbTemplate ?? null;
  const fallback = templates?.templates.find((t) => t.id === defaultTemplateOf(templates, channel)) ?? null;
  const template = templateId ? (templates?.templates.find((t) => t.id === templateId) ?? null) : fallback;
  // Кадр моделі OpenRouter — платний запит: і за замовчуванням їх стільки, скільки в шаблоні.
  const [count, setCount] = useState(template?.count ?? 1);
  // Шлях до картинки сталий, а файл за ним підмінюється — без позначки браузер
  // показував би попередню. Сервер віддає час зміни файлу (`at`); своя мітка —
  // запас на мить, поки свіжа відповідь ще не приїхала.
  const [stamp, setStamp] = useState(0);
  const version = a.at || stamp || step.finished_at || 0;
  /** Файл тягнуть над полем просто зараз — поле має це показувати. */
  const [over, setOver] = useState(false);
  /** Відмова ще до відправки: не той файл або взагалі не файл. */
  const [refused, setRefused] = useState<string | null>(null);

  const candidates = a.candidates ?? [];
  const pick = a.pick ?? 0;
  /** Кадри B і C для A/B-тесту; обраний — сам по собі A. */
  const test = a.test ?? [];
  const testFull = test.length >= LETTERS.length - 1;

  const toggleTest = (src: string) =>
    thumb.mutate({ test: test.includes(src) ? test.filter((f) => f !== src) : [...test, src] });

  /*
   * Картинку приймаємо навіть тоді, коли задача ще не починалась.
   *
   * Раніше тут стояла перевірка на slug: тека мініатюр названа ним, а заводив
   * його лише крок сценарію. Але обкладинку якраз і приносять наперед — вона
   * буває намальована до того, як написано текст, — тож тепер ім'я теки
   * заводить сам маршрут вивантаження, а поле більше нічого не чекає.
   */
  const locked = upload.isPending;

  /** Прогін до кроку ще не дійшов — картинку приносять наперед. */
  const queued = step.status === "pending";

  /*
   * Крок стоїть і чекає людину — але не завжди є з чим його зрушити.
   *
   * `awaiting_input` тут означає три різні речі: «принеси картинку» в ручному
   * режимі, «обери шаблон», коли малювати нема чим, і «я не знайшов кадру без
   * вад» після автоматичних спроб. Кнопка потрібна в першому й третьому: у
   * першому вона каже кроку передивитись теку, у третьому — взяти те, що ви
   * обрали. У другому рухати нема чим, і замість неї працює «Згенерувати».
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
      <span className="text-muted-foreground text-xs">png, jpg, webp → 1280×720</span>
    </label>
  );

  /*
   * PNG із фотофоном не влазить у два мегабайти, які YouTube дозволяє на
   * мініатюру, — тому поруч лежить jpeg, і саме його шлях тут показано.
   */
  const jpeg = a.jpg && (
    <Note className="flex flex-wrap items-center gap-x-1">
      Для завантаження: <code className="font-mono break-all">{a.jpg}</code>
      <InfoTip>PNG 1280×720 із фотофоном не влазить у дозволені YouTube 2 МБ, тому поруч лежить jpeg.</InfoTip>
    </Note>
  );

  const preview = a.path ? (
    <img
      src={`${fileUrl(a.path)}&v=${version}`}
      alt="мініатюра"
      className="border-primary w-full max-w-md rounded-md border-2"
    />
  ) : null;

  /** Набір для A/B-тесту: головна й ще два варіанти — своїми файлами або кадрами серії. */
  const variants = (
    <ThumbVariants
      jobId={job.id}
      main={a.path ?? null}
      mainStamp={version}
      test={test}
      locked={locked}
    />
  );

  if (byHand) {
    return (
      <ActionPanel className="gap-4">
        <Note className="flex items-center gap-1">
          Ручний режим — крок бере ваш файл
          <InfoTip>
            Модель мініатюру не чіпає. Повернути генерацію можна перемикачем у рядку кроку.
          </InfoTip>
        </Note>

        {preview}
        {picker}
        <ErrorNote error={refused ?? upload.error} />

        {variants}

        {queued && (
          <Note>
            {a.path
              ? "Картинка на місці — крок візьме її й піде далі"
              : "Файл можна принести вже зараз — крок візьме його, коли дійде"}
          </Note>
        )}

        {!a.path && !queued && (
          <Note className="flex items-center gap-1">
            Крок чекає картинку
            <InfoTip>
              Можна й покласти файлом у{" "}
              <code className="break-all">{a.dir ?? "теку мініатюр цього відео"}</code> під іменем{" "}
              <code>upload.png</code> — крок візьме те, що знайде на диску.
            </InfoTip>
          </Note>
        )}

        {jpeg}

        {resumeBar}

        <ErrorNote error={thumb.error} />
        <ContinueBar jobId={job.id} step={step} />
      </ActionPanel>
    );
  }

  return (
    <ActionPanel className="gap-4">
      {/* Чим малювати: свій шаблон задачі чи типовий. Змінити можна й тут —
          скажімо, коли шаблон видалили. */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-sm font-medium">
          Шаблон
          <InfoTip>
            Кадри малює модель OpenRouter за промптом шаблону зі змінними цієї задачі й
            референсами — без Клода. «Типовий» — той, що обрано на сторінці «Мініатюри», коли крок
            дійде.
          </InfoTip>
        </span>
        <Select
          value={templateId ?? DEFAULT}
          disabled={thumb.isPending}
          onValueChange={(v) => thumb.mutate({ template: v === DEFAULT ? null : v, action: "save" })}
        >
          <SelectTrigger className="h-8 max-w-64 min-w-48 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={DEFAULT}>{fallback ? `типовий · ${fallback.name}` : "типовий — не обрано"}</SelectItem>
            {(templates?.templates ?? []).map((t) => (
              <SelectItem key={t.id} value={t.id} hint={t.note}>
                {t.name}
              </SelectItem>
            ))}
            {/* Видалений шаблон лишається в задачі, доки не оберуть інший. */}
            {templateId && !template && <SelectItem value={templateId}>видалений шаблон</SelectItem>}
          </SelectContent>
        </Select>
        {template && <span className="text-muted-foreground font-mono text-xs">{template.model}</span>}
      </div>

      {/* Слід автомата. Кадр обрала модель, і без цього рядка панель виглядала б
          так, ніби це зробила людина й забула, чому саме. */}
      {a.auto && (
        <Note className="flex flex-wrap items-center gap-x-1">
          Кадр обрав Клод — напис без помилок
          {a.rounds ? ` · пачок: ${a.rounds}` : ""}
          {a.verdict && <InfoTip label="Чому цей кадр">{a.verdict}</InfoTip>}
        </Note>
      )}

      <RecipeNote recipe={a.recipe} />

      <Field label="Кадрів за прогін" className="w-40" info="Кожен кадр — окремий платний запит до OpenRouter.">
        <Input type="number" min={1} max={8} value={count} onChange={(e) => setCount(Number(e.target.value))} />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={thumb.isPending || !template}
          title={template ? "платні кадри OpenRouter — задача стане в чергу" : "немає шаблону — оберіть його вище"}
          onClick={() => thumb.mutate({ count, action: "generate" })}
        >
          {candidates.length > 0 ? "Згенерувати ще" : "Згенерувати"}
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

      {a.custom && preview && (
        <div className="grid gap-1.5">
          {preview}
          <Note className="text-xs">своя картинка — згенеровані кадри нижче не діють</Note>
        </div>
      )}

      {candidates.length === 0 ? (
        <Note>Кадрів ще немає</Note>
      ) : (
        <div className="grid gap-4">
          <span className="text-muted-foreground flex items-center gap-1 text-xs">
            {candidates.length} кадрів — оберіть той, де напис правильний
            <InfoTip label="A/B-тест">
              Обраний кадр — мініатюра A, вона й поїде на канал. Ще два можна позначити «у тест»:
              вони стануть B і C у наборі для A/B-тесту в YouTube Studio — разом із назвами B і C
              з картки публікації.
            </InfoTip>
          </span>

          {candidates.map((src, i) => {
            const main = i === pick && !a.custom;
            const slot = test.indexOf(src);
            return (
              <div className="grid gap-2" key={src}>
                <button
                  type="button"
                  title={
                    i === pick
                      ? "обрано"
                      : slot >= 0
                        ? "зробити обраним — з тесту він вийде разом зі своєю назвою"
                        : "зробити обраним"
                  }
                  disabled={thumb.isPending}
                  onClick={() => thumb.mutate({ pick: i })}
                  className={cn(
                    "overflow-hidden rounded-md border-2 transition-colors disabled:opacity-50",
                    i === pick
                      ? "border-primary"
                      : slot >= 0
                        ? "border-primary/45"
                        : "border-transparent hover:border-primary/40",
                  )}
                >
                  <img src={fileUrl(src)} alt={`кадр ${i + 1}`} className="w-full" />
                </button>

                {/* Той самий файл у розмірі стрічки телефона. Напис, який на весь
                    екран читається, тут часто зникає — і це єдиний чесний тест. */}
                <div className="flex items-end justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground text-xs">
                      кадр {i + 1}
                      {i === pick && " · обраний"}
                    </span>
                    {slot >= 0 && <Badge variant="secondary">{letterOf(slot + 1)}</Badge>}
                    {!main && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        disabled={thumb.isPending || (slot < 0 && testFull)}
                        title={
                          slot >= 0
                            ? "прибрати з A/B-тесту"
                            : testFull
                              ? "у тесті вже два кадри поруч з обраним"
                              : "узяти в A/B-тест поруч з обраним"
                        }
                        onClick={() => toggleTest(src)}
                      >
                        {slot >= 0 ? "з тесту" : "у тест"}
                      </Button>
                    )}
                  </div>
                  <img
                    style={{ width: 168 }}
                    src={fileUrl(src)}
                    alt="168 пікселів завширшки"
                    title="168 px — як у стрічці телефона"
                    className="rounded-xs border"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {picker}
      <ErrorNote error={refused ?? upload.error} />

      {variants}

      {jpeg}

      {resumeBar}

      <ErrorNote error={thumb.error} />
      <ContinueBar jobId={job.id} step={step} />
    </ActionPanel>
  );
}

/** Значення «типовий шаблон» у списку: Radix не приймає порожній рядок. */
const DEFAULT = "__default";

/**
 * Що пішло моделі за шаблоном: промпт із підставленими змінними ховається за
 * ⓘ (у ньому може бути весь сценарій), а порожні й невідомі змінні видно
 * одразу — через них кадр і виходить не таким.
 */
function RecipeNote({ recipe }: { recipe: ThumbArtifacts["recipe"] }) {
  if (!recipe) return <Note className="text-xs">Кадри намалює модель шаблону, коли крок дійде</Note>;
  return (
    <div className="grid gap-1 text-xs">
      <span className="text-muted-foreground flex flex-wrap items-center gap-x-1">
        «{recipe.name}» · {recipe.model}
        {recipe.refs > 0 && ` · референсів ${recipe.refs}`}
        {recipe.library &&
          (recipe.library.length ? ` · бібліотека: ${recipe.library.join(", ")}` : " · без бібліотеки")}
        {recipe.spent > 0 && ` · $${Number(recipe.spent.toFixed(4))}`}
        <InfoTip label="Промпт, який бачила модель">
          <pre className="max-h-80 overflow-y-auto font-mono text-xs whitespace-pre-wrap">{recipe.prompt}</pre>
        </InfoTip>
      </span>
      {recipe.missing.length > 0 && (
        <span className="text-amber-500">
          порожні змінні: {recipe.missing.map((n) => `{{${n}}}`).join(", ")}
        </span>
      )}
      {recipe.unknown.length > 0 && (
        <span className="text-amber-500">
          невідомі змінні: {recipe.unknown.map((n) => `{{${n}}}`).join(", ")}
        </span>
      )}
    </div>
  );
}
