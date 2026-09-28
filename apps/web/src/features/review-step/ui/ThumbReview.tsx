import { useState, type DragEvent } from "react";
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
  InfoTip,
  Input,
  Note,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import { LETTERS, letterOf } from "@/entities/ab-test";
import { useThumbTemplates } from "@/entities/catalog";
import { useApproveStep, useThumb, useUploadThumb } from "@/entities/job";
import { artifactsOf, type ThumbArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { ThumbVariants } from "./ThumbVariants";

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
  const { data: templates } = useThumbTemplates();
  /** Шаблон задачі: з ним кадри малює модель OpenRouter, а не Krea за промптом. */
  const templateId = job.state.thumbTemplate ?? null;
  const template = templates?.templates.find((t) => t.id === templateId) ?? null;
  // Кадр моделі OpenRouter — платний запит: і за замовчуванням їх стільки, скільки в шаблоні.
  const [count, setCount] = useState(templateId ? (template?.count ?? 1) : 6);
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
      {/* Чим малювати: шаблон (модель OpenRouter за його рецептом) чи Krea за
          промптом. Змінити можна й тут — скажімо, коли шаблон видалили. */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-sm font-medium">
          Шаблон
          <InfoTip>
            З шаблоном кадри малює модель OpenRouter за його промптом зі змінними цієї задачі й
            референсами — без Клода. Без шаблону — Krea 2 Turbo за промптом нижче.
          </InfoTip>
        </span>
        <Select
          value={templateId ?? KREA}
          disabled={thumb.isPending}
          onValueChange={(v) => thumb.mutate({ template: v === KREA ? null : v, action: "save" })}
        >
          <SelectTrigger className="h-8 max-w-64 min-w-48 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={KREA}>Krea — без шаблону</SelectItem>
            {(templates?.templates ?? []).map((t) => (
              <SelectItem key={t.id} value={t.id} hint={t.note}>
                {t.name}
              </SelectItem>
            ))}
            {/* Видалений шаблон лишається в задачі, доки не оберуть інший. */}
            {templateId && !template && <SelectItem value={templateId}>видалений шаблон</SelectItem>}
          </SelectContent>
        </Select>
        {templateId && template && (
          <span className="text-muted-foreground font-mono text-xs">{template.model}</span>
        )}
      </div>

      {/* Слід автомата. Промпт і кадр обрала модель, і без цього рядка панель
          виглядала б так, ніби це зробила людина й забула, що саме. */}
      {a.auto && a.recipe && (
        <Note className="flex flex-wrap items-center gap-x-1">
          Кадр обрав Клод — напис без помилок
          {a.rounds ? ` · пачок: ${a.rounds}` : ""}
          {a.verdict && <InfoTip label="Чому цей кадр">{a.verdict}</InfoTip>}
        </Note>
      )}
      {a.auto && !a.recipe && (
        <Note className="flex flex-wrap items-center gap-x-1">
          Промпт і кадр обрав Клод
          {a.top && (
            <>
              {" "}
              · текст <b>«{a.top}»</b>
              {a.bottom && (
                <>
                  {" "}
                  / <b>«{a.bottom}»</b>
                </>
              )}
            </>
          )}
          {a.rounds ? ` · пачок: ${a.rounds}` : ""}
          {a.verdict && <InfoTip label="Чому цей кадр">{a.verdict}</InfoTip>}
        </Note>
      )}

      {/* Концепти B і C для A/B-тесту — теж від Клода, і так само з поясненням. */}
      {a.auto &&
        a.concepts?.map((c) => (
          <Note key={c.letter} className="flex flex-wrap items-center gap-x-1">
            <Badge variant="secondary">{c.letter}</Badge>
            <b>«{c.top}»</b>
            {c.bottom && (
              <>
                / <b>«{c.bottom}»</b>
              </>
            )}
            {!c.frame && <span className="text-warning">· не вийшов</span>}
            {c.verdict && <InfoTip label={`Про варіант ${c.letter}`}>{c.verdict}</InfoTip>}
          </Note>
        ))}

      {templateId ? (
        <RecipeNote recipe={a.recipe} />
      ) : (
        <Field
          label="Промпт для Krea 2 Turbo"
          info="Англійською, і напис на кадрі теж: кирилицю модель ламає майже завжди."
        >
          <Textarea
            value={prompt}
            rows={4}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={'cracked GPU, teal rim light, bold text "LOCAL TTS BREAKS"'}
          />
        </Field>
      )}

      <Field
        label="Кадрів за прогін"
        className="w-40"
        info={
          templateId
            ? "Кожен кадр — окремий платний запит до OpenRouter."
            : "Приблизно хвилина на кадр, плюс півтори на завантаження ваг."
        }
      >
        <Input
          type="number"
          min={1}
          max={templateId ? 8 : 24}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={thumb.isPending || (!templateId && !prompt.trim()) || (Boolean(templateId) && !template)}
          title={
            templateId
              ? "платні кадри OpenRouter — задача стане в чергу"
              : "п'ять хвилин відеокарти — задача стане в чергу"
          }
          onClick={() =>
            thumb.mutate(templateId ? { count, action: "generate" } : { prompt, count, action: "generate" })
          }
        >
          {candidates.length > 0 ? "Згенерувати ще" : "Згенерувати"}
        </Button>
        {!templateId && (
          <Button
            variant="outline"
            disabled={thumb.isPending || !dirty}
            onClick={() => thumb.mutate({ prompt, action: "save" })}
          >
            Зберегти промпт
          </Button>
        )}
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

      {!templateId && dirty && candidates.length > 0 && (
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
          {templateId ? "Кадрів ще немає" : queued ? "Промпт можна вписати вже зараз" : "Кадрів ще немає"}
        </Note>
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

/** Значення «без шаблону» в списку: Radix не приймає порожній рядок. */
const KREA = "__krea";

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
