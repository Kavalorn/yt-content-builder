import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircleIcon,
  ExternalLinkIcon,
  RefreshCwIcon,
  SparklesIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { Job, JobDetail, Privacy, Step, VideoCard, YouTubeChannel } from "@/shared/api";
import { fileUrl, WEEKDAY_SHORT } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  ActionPanel,
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorNote,
  Field,
  InfoTip,
  Label,
  Note,
  RadioGroup,
  RadioGroupItem,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Stat,
  Stats,
  Input,
  Textarea,
  WhenPicker,
} from "@/shared/ui";
import {
  audienceWall,
  ChannelBar,
  ChannelLabel,
  slotOn,
  tomorrowSlot,
  usePublishTimes,
} from "@/entities/youtube";
import { usePublish, useRetryStep } from "@/entities/job";
import { artifactsOf, type PublishArtifacts } from "../model/artifacts";
import { hookOf, withHook } from "../model/hook";
import { AbDraft } from "./AbDraft";
import { AbKit } from "./AbKit";
import { ContinueBar } from "./ContinueBar";
import { PublishTarget } from "./PublishTarget";

/**
 * Публікація: спершу видно, що саме поїде, і лише потім є кнопка.
 *
 * Порядок блоків тут і є вимогою. Зверху — канал, відео й мініатюра: те, що
 * людина впізнає очима. Нижче — картка, яку ще можна правити. Приватність
 * стоїть окремим рядком і типово `приватно`: помилитись у цьому полі коштує
 * дорожче, ніж у всіх інших разом, бо публічне відео вже побачили.
 *
 * Кнопка публікації нічого не вантажить сама. Вона виставляє одноразовий дозвіл
 * і повертає задачу в чергу — вантажить крок, з прогресом і можливістю
 * зупинити, як і будь-яка інша довга робота в цьому конвеєрі.
 */

/** Категорії YouTube. Список сталий і той самий для всіх регіонів. */
const CATEGORIES: { id: string; title: string }[] = [
  { id: "28", title: "Наука і технології" },
  { id: "27", title: "Освіта" },
  { id: "22", title: "Люди та блоги" },
  { id: "24", title: "Розваги" },
  { id: "20", title: "Ігри" },
  { id: "26", title: "Як це зробити та стиль" },
  { id: "25", title: "Новини та політика" },
  { id: "10", title: "Музика" },
  { id: "1", title: "Кіно та анімація" },
  { id: "23", title: "Гумор" },
];

const PRIVACY_OPTIONS: { value: Privacy; label: string }[] = [
  { value: "private", label: "Приватно" },
  { value: "unlisted", label: "За посиланням" },
  { value: "public", label: "Публічно" },
];

const PRIVACY_HINTS: Record<Privacy, string> = {
  private: "бачите тільки ви",
  unlisted: "не в пошуку й не на каналі, але відкриється за посиланням",
  public: "на каналі, у пошуку й у стрічці підписників",
};

/**
 * Година словами — та сама, що в полі, тільки однозначна.
 *
 * Поле дати браузер малює своїм порядком (то `17.09.2026`, то `09/17/2026`), і
 * підпис поруч знімає це питання раз і назавжди.
 */
const when = (iso: string): string =>
  new Date(iso).toLocaleString("uk-UA", {
    dateStyle: "long",
    timeStyle: "short",
    hour12: false,
  });

/** Час іще попереду — відео чекає свого виходу, і його ще можна перенести. */
function ahead(iso: string): boolean {
  const at = Date.parse(iso);
  return Number.isFinite(at) && at > Date.now();
}

/**
 * Де стоїть вихід очима аудиторії — і чи не запам'ятати цю годину для дня.
 *
 * Години виходу по днях тижня правляться в налаштуваннях каналу, але щойно
 * виставлена тут година — найчастіше саме та, яку й хотіли б надалі. Кнопка
 * з'являється лише тоді, коли година відрізняється від збереженої.
 */
function SlotHint({
  at,
  slots,
  disabled,
}: {
  at: string;
  slots: ReturnType<typeof usePublishTimes>;
  disabled?: boolean;
}) {
  const wall = audienceWall(at);
  if (!wall) return null;
  const day = WEEKDAY_SHORT[wall.weekday];
  const saved = slots.times[wall.weekday];

  return (
    <span className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs">
      у США: {day}, {wall.time} ET
      {saved !== wall.time && slots.canSave && (
        <Button
          size="sm"
          variant="ghost"
          disabled={disabled || slots.saving}
          title={`зараз для «${day}» збережено ${saved} ET`}
          onClick={() => slots.remember(wall.weekday, wall.time)}
        >
          {slots.saving ? "запам'ятовую…" : `Запам'ятати для «${day}»`}
        </Button>
      )}
    </span>
  );
}

/** Чим пояснити поле «вийде о»: звідки береться година. */
const SLOT_INFO =
  "Час ваш, місцевий. Обрали дату — година підставиться та, що збережена для цього дня тижня в налаштуваннях каналу (за часом сходу США, ET).";

export function PublishReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<PublishArtifacts>(step);
  const publish = usePublish(job.id);
  const retry = useRetryStep(job.id);
  const slots = usePublishTimes(a.channel);

  const [draft, setDraft] = useState<VideoCard | null>(a.card ?? null);
  const [tagsText, setTagsText] = useState((a.card?.tags ?? []).join(", "));
  const [asking, setAsking] = useState(false);
  /** Уточнення до «Ще варіанти» першого рядка; лишається між кругами. */
  const [hookNote, setHookNote] = useState("");
  /** Поля чіпали руками — з цієї миті сервер їх не перебиває. */
  const [touched, setTouched] = useState(false);

  /*
   * Підхопити картку, поки її ще не чіпали.
   *
   * Панель тепер живе на екрані задовго до самого кроку, і за цей час картка на
   * сервері змінюється без нас: крок, дійшовши, складає опис із розділами по
   * готових таймкодах. Форма, набрана один раз при відкритті, показувала б
   * старе — а перше ж «Зберегти» затерло б ним свіже.
   *
   * Щойно в поля щось вписали, синхронізація припиняється: недописаний руками
   * опис дорожчий за будь-яке оновлення ззовні.
   */
  const fresh = JSON.stringify(a.card ?? null);
  useEffect(() => {
    if (touched || !a.card) return;
    setDraft(a.card);
    setTagsText(a.card.tags.join(", "));
    // `a.card` тут навмисно не в залежностях: об'єкт новий на кожен розбір
    // відповіді, і саме тому порівнюємо його вміст, а не посилання.
  }, [fresh, touched]);

  // Відповідь мутації — уже свіжа картка: моделі є що сказати про опис і теги,
  // і поля мають показати саме її відповідь, а не те, що людина бачила до неї.
  const absorb = (detail: JobDetail) => {
    const saved = detail.steps.find((s) => s.key === "publish");
    const card = (saved?.artifacts as PublishArtifacts | undefined)?.card;
    if (!card) return;
    setDraft(card);
    setTagsText(card.tags.join(", "));
    // Відповідь сервера і є тим, що ми щойно надіслали: своє в ній уже враховане,
    // тож далі поля знову можуть оновлюватись самі.
    setTouched(false);
  };

  if (a.videoId) return <Published job={job} step={step} />;

  if (!draft) {
    return (
      <div className="grid gap-3">
        <ChannelBar channel={a.channel} />
        <Note>
          {step.error ? `Картки немає: ${step.error}` : "Картки ще немає — крок не запускався"}
        </Note>
      </div>
    );
  }

  const send = (
    action: "save" | "describe" | "retitle" | "rehook" | "publish" | "channel" | "promote" | "swap",
    extra?: Partial<VideoCard> & { channel?: string; variant?: number; note?: string },
  ) =>
    publish.mutate(
      {
        ...draft,
        ...extra,
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        action,
      },
      { onSuccess: absorb },
    );

  const set = <K extends keyof VideoCard>(key: K, value: VideoCard[K]) => {
    setTouched(true);
    setDraft({ ...draft, [key]: value });
  };

  /*
   * Ідея моделі стає головною назвою. Якщо вона стояла в A/B-тесті як B чи C,
   * її місце займає попередня головна: людина міняла назви місцями, а не
   * викидала одну з тесту.
   */
  const chooseTitle = (idea: string) => {
    setTouched(true);
    setDraft({
      ...draft,
      title: idea,
      titleTest: (draft.titleTest ?? []).map((t) => (t === idea ? draft.title : t)),
    });
  };

  /** Інша обіцянка — тільки верхній рядок; решту опису людина могла вже правити. */
  const chooseHook = (hook: string) => set("description", withHook(draft.description, hook));

  const setTags = (value: string) => {
    setTouched(true);
    setTagsText(value);
  };

  const problems = a.problems ?? [];
  /*
   * Відео ще немає — картку заповнюють наперед.
   *
   * Ознака саме файл, а не стан кроку: усе, що потрібно для вивантаження, — це
   * готовий рендер, і поки його немає, кнопки «Опублікувати» тут бути не може,
   * у якому б стані крок не стояв. Решта полів при цьому робочі: вони ні від
   * чого в конвеєрі не залежать.
   */
  const early = !a.video?.path;
  const ready =
    !early && (a.connected ?? false) && problems.length === 0 && Boolean(draft.title.trim());
  const busy = publish.isPending;
  const scheduled = Boolean(draft.publishAt);
  // Опис із розділами пишеться по секціях начитки — до озвучки їх немає.
  const canAsk = a.chaptersReady ?? false;
  const hooks = a.hookIdeas ?? [];
  const hook = hookOf(draft.description);
  const rehooking = busy && publish.variables?.action === "rehook";
  const rehook = () => send("rehook", { note: hookNote.trim() });

  return (
    <ActionPanel className="gap-4">
      {/*
        Разом із каналом їде й набране в полях: сервер зберігає картку тієї ж
        дією, і пошта в описі міняється вже в тому тексті, що на екрані, а не в
        збереженому колись.
      */}
      <PublishTarget
        channel={a.channel}
        busy={busy}
        onMove={(channel) => send("channel", { channel })}
      />

      {step.status === "failed" && step.error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Публікація не вдалась</AlertTitle>
          <AlertDescription>{step.error}</AlertDescription>
        </Alert>
      )}

      {early && (
        <Note className="flex items-center gap-1">
          Відео ще не готове — картку можна заповнити наперед
          <InfoTip>
            <p>Збережене дочекається свого кроку, а вивантаження буде тут же, окремою кнопкою.</p>
            {scheduled && <p>Виставлену годину вже видно в календарі — позначкою «намічено».</p>}
          </InfoTip>
        </Note>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {a.video?.path && (
          <div className="grid gap-2">
            <video
              controls
              preload="metadata"
              className="bg-sunken w-full rounded-lg border"
              src={fileUrl(a.video.path)}
            />
            <Stats>
              <Stat label="розмір">{fmt.megabytes(a.video.bytes)}</Stat>
              {a.video.durationSec && <Stat label="довжина">{fmt.clock(a.video.durationSec)}</Stat>}
            </Stats>
            {a.captions && <Captions jobId={job.id} state={a.captions} channel={a.channel ?? null} />}
          </div>
        )}

        <div className="grid content-start gap-2">
          {a.thumb?.ready && a.thumb.jpg ? (
            <img
              className="w-full rounded-lg border"
              src={`${fileUrl(a.thumb.jpg)}&v=${a.thumb.at || step.finished_at || 0}`}
              alt="мініатюра"
            />
          ) : (
            <div className="bg-sunken text-muted-foreground grid aspect-video w-full place-items-center rounded-lg border border-dashed text-sm">
              мініатюри немає
            </div>
          )}
          {!a.thumb?.ready && (
            <Note className={early ? "text-xs" : "text-warning text-xs"}>
              {early ? "з'явиться на кроці «Мініатюра»" : "без мініатюри YouTube візьме кадр із відео"}
            </Note>
          )}
        </div>
      </div>

      <Field label="Назва на YouTube" meta={`${draft.title.length}/100`}>
        <Input
          value={draft.title}
          maxLength={100}
          disabled={busy}
          onChange={(e) => set("title", e.target.value)}
        />
      </Field>

      {(a.titleIdeas?.length ?? 0) > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {a.titleIdeas!.map((idea) => (
            <Badge
              key={idea}
              asChild
              variant={draft.title === idea ? "default" : "secondary"}
              className="cursor-pointer"
            >
              <button type="button" disabled={busy} onClick={() => chooseTitle(idea)}>
                {idea}
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Обмін іде разом із набраним у полях: сервер спершу зберігає картку, а
          тоді міняє варіант із головною — інакше назва, щойно вписана під B,
          поміняла б місцями ще стару. */}
      <AbDraft
        thumbs={a.testThumbs ?? []}
        titles={draft.titleTest ?? []}
        disabled={busy}
        onChange={(titles) => set("titleTest", titles)}
        onPromote={(variant) => send("promote", { variant })}
        onSwap={(variant) => send("swap", { variant })}
      />

      <Field
        label="Опис"
        info="Перші два рядки видно під плеєром і в пошуку. Ділова пошта дописується сама."
        meta={`${draft.description.length}/5000`}
      >
        <Textarea
          className="min-h-48"
          value={draft.description}
          maxLength={5000}
          disabled={busy}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>

      {/* Рядок, переписаний руками, не збігається з жодним — тоді не обрано нічого. */}
      {hooks.length > 0 && (
        <Field
          as="div"
          label="Перший рядок"
          info={
            <>
              <p>
                Обраний варіант стає верхнім рядком опису — решта тексту не змінюється. Перший —
                той, що модель обрала б сама.
              </p>
              <p>
                «Ще варіанти» — п'ять нових замість цих, без повторів уже показаних. Уточнення
                можна писати своїми словами, українською теж.
              </p>
            </>
          }
        >
          <RadioGroup value={hook} disabled={busy} onValueChange={chooseHook}>
            {hooks.map((idea) => (
              <label
                key={idea}
                className={cn(
                  "bg-sunken flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 text-sm",
                  idea === hook && "border-primary/40",
                )}
              >
                <RadioGroupItem value={idea} className="mt-0.5" />
                {idea}
              </label>
            ))}
          </RadioGroup>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              className="min-w-48 flex-1"
              value={hookNote}
              maxLength={500}
              disabled={busy}
              placeholder="уточнення: коротше, з цифрою, про ціну…"
              onChange={(e) => setHookNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && canAsk && !busy) rehook();
              }}
            />
            <Button variant="outline" disabled={busy || !canAsk} onClick={rehook}>
              <RefreshCwIcon className={rehooking ? "animate-spin" : undefined} />
              {rehooking ? "думаю…" : "Ще варіанти"}
            </Button>
          </div>
        </Field>
      )}

      <Field label="Теги" info="Через кому; разом до 480 символів.">
        <Input
          value={tagsText}
          disabled={busy}
          placeholder="локальний tts, озвучка, remotion"
          onChange={(e) => setTags(e.target.value)}
        />
      </Field>

      <Field
        as="div"
        label="Хто побачить"
        info={
          <ul>
            {PRIVACY_OPTIONS.map((p) => (
              <li key={p.value}>
                <b className="font-medium">{p.label}</b> — {PRIVACY_HINTS[p.value]}
              </li>
            ))}
          </ul>
        }
      >
        <Segmented
          value={draft.privacy}
          options={PRIVACY_OPTIONS}
          disabled={busy || scheduled}
          onChange={(privacy) => set("privacy", privacy)}
        />
      </Field>

      {/*
        Відкладений вихід — річ рідкісна, тож поля дати тут за замовчуванням
        немає: три контроли (дата, година, хвилини) стирчали б на кожній
        публікації заради випадку раз на десять. Галочка ставить завтрашній
        полудень, і вже його правлять.
      */}
      <div className="flex items-center gap-1">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={scheduled}
            disabled={busy}
            onCheckedChange={(next) =>
              set("publishAt", next === true ? tomorrowSlot(slots.times) : null)
            }
          />
          Опублікувати пізніше
        </label>
        <InfoTip>
          До виходу відео лежить приховане — так вимагає YouTube. Без галочки вийде одразу після
          вивантаження.
        </InfoTip>
      </div>

      {scheduled && (
        <Field
          as="div"
          label="Вийде о"
          info={SLOT_INFO}
          meta={draft.publishAt && when(draft.publishAt)}
        >
          <div className="flex flex-wrap items-center gap-2">
            <WhenPicker
              value={draft.publishAt}
              disabled={busy}
              timeOf={(date) => slotOn(date, slots.times)}
              onChange={(iso) => set("publishAt", iso)}
            />
            {draft.publishAt && <SlotHint at={draft.publishAt} slots={slots} disabled={busy} />}
          </div>
        </Field>
      )}

      <div className="flex items-center gap-1">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={draft.madeForKids}
            disabled={busy}
            onCheckedChange={(next) => set("madeForKids", next === true)}
          />
          Це відео для дітей
        </label>
        <InfoTip>Вимкне коментарі й персоналізовану рекламу.</InfoTip>
      </div>

      {/* Каналу поза Партнерською програмою галочка ні до чого — її немає, поки її не ставили. */}
      {(draft.monetize || a.channel?.settings.monetize) && (
        <div className="flex items-center gap-1">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={draft.monetize}
              disabled={busy}
              onCheckedChange={(next) => set("monetize", next === true)}
            />
            Монетизація
          </label>
          <InfoTip>
            <p>
              YouTube API монетизацію не вмикає. Після вивантаження тут з'явиться посилання на вкладку
              монетизації цього відео в Studio — там же анкета придатності для реклами.
            </p>
            <p>Задача не закриється, доки ви не позначите, що ввімкнули. Типове значення — з налаштувань каналу.</p>
          </InfoTip>
        </div>
      )}

      <Field
        as="div"
        label="Категорія"
        info="Обов'язкове поле YouTube; типове значення — з налаштувань каналу."
      >
        <Select
          value={draft.categoryId}
          disabled={busy}
          onValueChange={(next) => set("categoryId", next)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {problems.length > 0 && (
        <Alert variant="warning">
          <TriangleAlertIcon />
          <AlertTitle>Так вивантажити не вийде</AlertTitle>
          <AlertDescription>{problems.join("; ")}</AlertDescription>
        </Alert>
      )}

      <ErrorNote error={publish.error ?? retry.error} />

      <div className="flex flex-wrap gap-2">
        {/* Поки відео немає, кнопки немає теж — не приглушеної, а жодної:
            приглушена кнопка обіцяє дію, до якої лишився один крок, а тут
            лишився цілий конвеєр. */}
        {!early && (
          <Button
            disabled={busy || !ready}
            title={a.connected ? undefined : "спершу підключіть канал"}
            onClick={() => setAsking(true)}
          >
            Опублікувати
          </Button>
        )}
        <Button variant={early ? "default" : "outline"} disabled={busy} onClick={() => send("save")}>
          Зберегти
        </Button>
      </div>

      {/*
        Дві кнопки, бо це дві різні за наслідками дії. Опис із розділами
        підставляється одразу — його все одно ніхто не пише руками. Назву
        модель лише пропонує: вона стоїть у стрічці поруч із мініатюрою, і
        підміняти її мовчки не можна.

        Обидві мовчать, поки немає таймкодів: модель пише опис по секціях
        начитки, і до озвучки виклик коштував би грошей за переказ брифу.
      */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          disabled={busy || !canAsk}
          title={
            canAsk
              ? "Клод прочитає начитку й складе опис: обіцянка (і ще чотири на вибір), пошта, таймкоди розділів, хештеги"
              : "таймкоди з'являться після озвучки — доти опис нема з чого писати"
          }
          onClick={() => send("describe")}
        >
          <SparklesIcon />
          {busy && publish.variables?.action === "describe" ? "пишу…" : "Опис і теги"}
        </Button>
        <Button
          variant="ghost"
          disabled={busy || !canAsk}
          title={
            canAsk
              ? "три варіанти назви — підставляться як підказки під полем"
              : "модель читає начитку, а її ще немає"
          }
          onClick={() => send("retitle")}
        >
          {busy && publish.variables?.action === "retitle" ? "думаю…" : "Інші назви"}
        </Button>
        {!canAsk && (
          <span className="text-muted-foreground flex items-center gap-1 text-xs">
            після кроку «Озвучка»
            <InfoTip>Розділи з таймкодами беруться з готової начитки, а не вигадуються.</InfoTip>
          </span>
        )}
      </div>

      {step.status === "failed" && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            disabled={retry.isPending}
            onClick={() => retry.mutate("publish")}
          >
            Повернутись до перевірки
          </Button>
        </div>
      )}

      {asking && (
        <Confirm
          card={draft}
          channel={a.channel ?? null}
          thumb={a.thumb?.ready ? a.thumb.jpg : null}
          busy={busy}
          onClose={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            send("publish");
          }}
        />
      )}
    </ActionPanel>
  );
}

/**
 * Останнє питання перед незворотним.
 *
 * Тут навмисно повторюється те, що вже є на екрані вище: канал, назва,
 * приватність і сама картинка. Людина натискає цю кнопку раз на відео, і саме
 * в цю секунду має побачити не форму, а результат.
 */
function Confirm({
  card,
  channel,
  thumb,
  busy,
  onConfirm,
  onClose,
}: {
  card: VideoCard;
  channel: YouTubeChannel | null;
  thumb: string | null;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const label = PRIVACY_OPTIONS.find((p) => p.value === card.privacy)?.label ?? card.privacy;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Публікуємо?</DialogTitle>
        </DialogHeader>

        {thumb && (
          <img className="w-full rounded-lg border" src={fileUrl(thumb)} alt="мініатюра" />
        )}

        {/* Канал — з поштою акаунта: каналів кілька, і назва сама по собі
            може бути схожою, а пошта — ні. */}
        {channel && <ChannelLabel channel={channel} className="bg-sunken rounded-md border p-2" />}

        <Note>
          На канал <b className="text-foreground">{channel?.title ?? "канал"}</b> як{" "}
          <b className="text-foreground">«{card.title}»</b>.
        </Note>

        {card.publishAt ? (
          <Alert variant="warning">
            <TriangleAlertIcon />
            <AlertDescription>
              Ляже прихованим і вийде для всіх {new Date(card.publishAt).toLocaleString("uk-UA")}
            </AlertDescription>
          </Alert>
        ) : card.privacy === "public" ? (
          <Alert variant="warning">
            <TriangleAlertIcon />
            <AlertDescription>Одразу публічно — {PRIVACY_HINTS.public}</AlertDescription>
          </Alert>
        ) : (
          <Note>
            {label} — {PRIVACY_HINTS[card.privacy]}.
          </Note>
        )}

        {card.monetize && <Note>Монетизацію ввімкнете в Studio — посилання буде тут же</Note>}

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            Скасувати
          </Button>
          <Button disabled={busy} onClick={onConfirm}>
            {busy ? "вивантажую…" : "Так, публікувати"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Відео вже на каналі — лишається сказати, де воно й яким його видно. */
function Published({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<PublishArtifacts>(step);
  const publish = usePublish(job.id);
  const [asking, setAsking] = useState(false);

  const privacy = (a.privacyStatus ?? a.card?.privacy ?? "private") as Privacy;

  return (
    <ActionPanel className="gap-4">
      <div className="flex flex-wrap items-start gap-4">
        {/* З набором для тесту мініатюра стоїть у ньому як A — удруге не треба.
            До того ж після тесту на відео може стояти вже не вона. */}
        {a.thumb?.jpg && (a.abTest?.thumbs.length ?? 0) < 2 && (
          <img
            className="w-full max-w-64 rounded-lg border"
            src={fileUrl(a.thumb.jpg)}
            alt="мініатюра"
          />
        )}
        <div className="grid min-w-60 flex-1 content-start gap-2">
          <b className="text-sm">{a.card?.title ?? job.title}</b>
          {a.channel && <ChannelLabel channel={a.channel} size="sm" />}
          <Stats>
            <Stat label="статус">
              {PRIVACY_OPTIONS.find((p) => p.value === privacy)?.label ?? privacy}
            </Stat>
            {a.publishedAt && <Stat label="залито">{fmt.time(a.publishedAt)}</Stat>}
            <Stat label="мініатюра">{a.thumbOk ? "своя" : "кадр із відео"}</Stat>
          </Stats>
          <div className="flex flex-wrap items-center gap-3">
            <a
              className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
              href={a.url}
              target="_blank"
              rel="noreferrer"
            >
              відкрити на YouTube <ExternalLinkIcon className="size-3" />
            </a>
            {a.studioUrl && (
              <a
                className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
                href={a.studioUrl}
                target="_blank"
                rel="noreferrer"
              >
                правити в Studio <ExternalLinkIcon className="size-3" />
              </a>
            )}
            {/* Як відео живе після виходу — на його сторінці аналітики: старт, утримання, джерела. */}
            {a.videoId && (
              <Link
                className="text-primary text-xs hover:underline"
                href={`/analytics/${encodeURIComponent(a.videoId)}`}
              >
                аналітика відео
              </Link>
            )}
            <InfoTip>
              Обробка на боці YouTube триває ще кілька хвилин після вивантаження: доти відео
              відкривається не в усіх якостях.
            </InfoTip>
          </div>
        </div>
      </div>

      {/* Опис — той, що поїхав: пошта й розділи вписані в картку ще до вивантаження.
          Правки після виходу робляться в Studio, тож тут він лише для читання. */}
      {a.card?.description && (
        <div className="grid gap-1.5">
          <Label asChild>
            <span>Опис</span>
          </Label>
          <div className="bg-sunken max-h-80 overflow-y-auto rounded-md border p-3 text-sm wrap-break-word whitespace-pre-wrap">
            {a.card.description}
          </div>
        </div>
      )}

      {a.scheduledAt &&
        (ahead(a.scheduledAt) ? (
          <Reschedule jobId={job.id} at={a.scheduledAt} channel={a.channel ?? null} />
        ) : (
          <Note>Вийшло {new Date(a.scheduledAt).toLocaleString("uk-UA")} — уже на каналі.</Note>
        ))}

      {a.captions && <Captions jobId={job.id} state={a.captions} channel={a.channel ?? null} published />}

      {a.monetize && <Monetization jobId={job.id} state={a.monetize} />}

      {a.abTest && (
        <AbKit
          jobId={job.id}
          test={a.abTest}
          hidden={privacy === "private" && !a.scheduledAt}
          name={job.slug ?? a.abTest.videoId}
        />
      )}

      <ErrorNote error={publish.error} />

      {/*
        Крок стоїть у `waiting` — це та сама пауза «після», що й у решти кроків
        із підтвердженням. Тут вона остання в конвеєрі: підтвердження закриває
        не наступний крок, а всю задачу. Поки монетизацію не позначено, закрити
        не можна: закрита задача про неї вже не нагадає.
      */}
      <ContinueBar
        jobId={job.id}
        step={step}
        label="Готово — закрити задачу"
        blocked={
          a.monetize?.wanted && !a.monetize.at
            ? "спершу увімкніть монетизацію в Studio й позначте це вище"
            : undefined
        }
      />

      {asking ? (
        <div className="flex flex-wrap items-center gap-3">
          <Note className="flex-1">Старий запис лишиться — приберіть його руками</Note>
          <Button
            variant="destructive"
            disabled={publish.isPending}
            onClick={() =>
              publish.mutate({ action: "again" }, { onSuccess: () => setAsking(false) })
            }
          >
            Так, залити ще раз
          </Button>
          <Button variant="outline" disabled={publish.isPending} onClick={() => setAsking(false)}>
            Скасувати
          </Button>
        </div>
      ) : (
        <div>
          <Button variant="ghost" size="sm" onClick={() => setAsking(true)}>
            Опублікувати ще раз
          </Button>
        </div>
      )}
    </ActionPanel>
  );
}


/**
 * Субтитри: `.srt` зі сценарію (ліва половина пар `{як пишеться|як читається}`)
 * у часі слів озвучки. До вивантаження — що поїде; після — чи лягло, а як ні —
 * повтор, коли причину прибрано (найчастіше — перепідключили канал).
 */
function Captions({
  jobId,
  state,
  channel,
  published = false,
}: {
  jobId: string;
  state: NonNullable<PublishArtifacts["captions"]>;
  channel: YouTubeChannel | null;
  published?: boolean;
}) {
  const publish = usePublish(jobId);
  const noConsent = channel?.state === "ok" && !channel.canCaption;
  const badge = state.at ? (
    <Badge variant="secondary">на YouTube {fmt.time(state.at)}</Badge>
  ) : !state.file ? (
    <Badge variant="outline">не буде</Badge>
  ) : published ? (
    <Badge variant="warning">не лягли</Badge>
  ) : noConsent ? (
    <Badge variant="warning">без згоди каналу</Badge>
  ) : (
    <Badge variant="outline">{state.language}</Badge>
  );

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="flex items-center gap-1">
          <Label asChild>
            <span>Субтитри</span>
          </Label>
          {badge}
          <InfoTip>
            {state.problem && <p>{state.problem}</p>}
            {noConsent && !state.at && (
              <p>У згоді каналу немає права на субтитри: перепідключіть канал у налаштуваннях.</p>
            )}
            <p>
              Текст — як пишеться в сценарії, час — слів озвучки. Окремий запит після відео, 400 одиниць
              квоти; відмова відео не скасовує.
            </p>
          </InfoTip>
        </span>
        {state.file && (
          <a className="text-primary hover:underline" href={fileUrl(state.file)} target="_blank" rel="noreferrer">
            реплік: {state.cues}
          </a>
        )}
        {published && state.file && !state.at && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={publish.isPending || noConsent}
            onClick={() => publish.mutate({ action: "captions" })}
          >
            {publish.isPending ? "заливаю…" : "Залити субтитри"}
          </Button>
        )}
      </div>
      <ErrorNote error={publish.error} />
    </div>
  );
}

/**
 * Монетизація викладеного відео.
 *
 * YouTube API її не вмикає, тому тут не перемикач, а дорога: посилання на
 * вкладку монетизації саме цього відео в Studio і позначка, що там усе
 * зроблено. Позначка — слово людини, а не перевірка: прочитати, чи ввімкнено
 * рекламу, API теж не дає.
 */
function Monetization({
  jobId,
  state,
}: {
  jobId: string;
  state: NonNullable<PublishArtifacts["monetize"]>;
}) {
  const publish = usePublish(jobId);
  const busy = publish.isPending;
  const mark = (monetize: boolean) => publish.mutate({ action: "monetized", monetize });

  return (
    <div className="bg-sunken grid gap-2 rounded-lg border px-3 py-2.5">
      <b className="flex items-center gap-1 text-sm">
        Монетизація
        {state.at ? (
          <Badge variant="secondary">увімкнено {fmt.time(state.at)}</Badge>
        ) : state.wanted ? (
          <Badge variant="warning">чекає Studio</Badge>
        ) : (
          <Badge variant="outline">без монетизації</Badge>
        )}
        <InfoTip>
          <p>
            YouTube API монетизацію не вмикає. У Studio оберіть «Увімкнути» й заповніть анкету
            придатності для реклами — тоді позначте тут.
          </p>
          <p>Поки відео приховане чи чекає виходу, увімкніть до нього: реклама буде з першого перегляду.</p>
        </InfoTip>
      </b>

      <div className="flex flex-wrap items-center gap-2">
        <Button asChild size="sm" variant={state.at ? "outline" : "default"}>
          <a href={state.studioUrl} target="_blank" rel="noreferrer">
            {state.at ? "Studio" : "Увімкнути в Studio"} <ExternalLinkIcon />
          </a>
        </Button>
        {!state.at && (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => mark(true)}>
            Увімкнено
          </Button>
        )}
        {state.wanted && !state.at && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => mark(false)}>
            Без монетизації
          </Button>
        )}
      </div>

      <ErrorNote error={publish.error} />
    </div>
  );
}

/**
 * Перенести вихід відео, яке вже лежить на каналі й чекає своєї години.
 *
 * Єдине місце панелі, звідки запит іде до YouTube просто зараз, а не через
 * чергу. Черга потрібна довгій роботі, у якої є прогрес і яку хочеться вміти
 * зупинити; тут же один короткий виклик, і тримати заради нього робочий слот
 * не було б за чим.
 *
 * Кнопка вмикається лише від справжньої зміни часу: натиснути «Перенести» з
 * тим самим значенням означало б витратити квоту API на нічого — а вона в
 * YouTube спільна з вивантаженням відео.
 */
function Reschedule({
  jobId,
  at,
  channel,
}: {
  jobId: string;
  at: string;
  /** Канал, на якому лежить відео: переносить лише його власний ключ. */
  channel: YouTubeChannel | null;
}) {
  const publish = usePublish(jobId);
  const slots = usePublishTimes(channel);
  const [next, setNext] = useState<string | null>(at);

  const busy = publish.isPending;
  const changed = Boolean(next && Date.parse(next) !== Date.parse(at));
  const future = Boolean(next && Date.parse(next) > Date.now());

  return (
    <div className="bg-sunken grid gap-2 rounded-lg border px-3 py-2.5">
      <b className="flex items-center gap-1 text-sm">
        Вийде {new Date(at).toLocaleString("uk-UA")}
        <InfoTip>
          Доти відео видно тільки вам. Поки час не настав, вихід можна перенести — на каналі він
          зміниться одразу.
        </InfoTip>
      </b>

      {/*
        Право правити викладене з'явилось у згоді пізніше за саме вивантаження,
        і старий токен про нього не знає. Сказати про це заздалегідь чесніше,
        ніж дати натиснути кнопку й показати відмову Google.
      */}
      {channel?.state === "ok" && !channel.canManage && (
        <Note className="text-warning flex items-center gap-1 text-xs">
          У згоді немає права переносу — перепідключіть канал
          <InfoTip>
            Канал підключали до того, як тут з'явився перенос. Без нової згоди YouTube відмовить.
          </InfoTip>
        </Note>
      )}

      {channel && channel.state !== "ok" && (
        <Note className="text-warning text-xs">
          Згода «{channel.title}» не діє — перепідключіть{channel.email ? ` як ${channel.email}` : ""}
        </Note>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <WhenPicker
          value={next}
          disabled={busy}
          timeOf={(date) => slotOn(date, slots.times)}
          onChange={setNext}
        />
        <Button
          variant="outline"
          disabled={busy || !changed || !future}
          onClick={() => publish.mutate({ action: "reschedule", publishAt: next })}
        >
          {busy ? "переношу…" : "Перенести"}
        </Button>
        {changed && !future && <span className="text-destructive text-xs">цей час уже минув</span>}
      </div>

      {next && <SlotHint at={next} slots={slots} disabled={busy} />}

      <ErrorNote error={publish.error} />
    </div>
  );
}
