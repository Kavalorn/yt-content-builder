import { useState } from "react";
import Link from "next/link";
import { ImageIcon, MusicIcon } from "lucide-react";
import { SCRIPT_BLOCK_SPLIT, defaultTemplateOf, type MusicMode } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  Button,
  Checkbox,
  ErrorNote,
  Field,
  FieldRow,
  InfoTip,
  Input,
  Label,
  Note,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import { useThumbTemplates, useTrackPool, useVoices } from "@/entities/catalog";
import { useCreateJob, useOpenJob } from "@/entities/job";
import { ChannelLabel, useActiveChannel } from "@/entities/youtube";
import { ProfileRows, standingPreset } from "@/entities/profile";
import { FindSourcesToggle, defaultChoice, useDefaults } from "@/entities/settings";
import { STEP_ORDER, STEP_TITLES } from "@/entities/step";
import { useDeleteDraft, useSaveDraft } from "../api/drafts";
import { draftFilled, draftTargetSec, useDraft } from "../model/draft-store";
import { useFullRefs } from "../model/full-refs";
import { useAngleInDescription } from "../model/use-title-ideas";
import { RefSearch } from "./RefSearch";
import { ResearchField } from "./ResearchField";
import { ScheduleStart } from "./ScheduleStart";
import { TitleField } from "./TitleField";

const MUSIC_OPTIONS: { value: MusicMode; label: string }[] = [
  { value: "pick", label: "готовий трек із каталогу" },
  { value: "random", label: "випадковий, що підходить за довжиною" },
  { value: "generate", label: "згенерувати під довжину озвучки" },
  { value: "none", label: "без музики" },
];

const MODE_OPTIONS = [
  { value: "auto", label: "авто" },
  { value: "confirm", label: "підтвердити" },
] as const;

/**
 * Два кроки мають третій режим, якого немає в решти: їхню роботу може зробити
 * людина. Сценарій — вставленим текстом, мініатюра — своєю картинкою. Технічно
 * це не режим кроку (крок усе одно міряє довжину чи кладе файл), але для того,
 * хто заповнює форму, це один і той самий вибір: «хто це робить». Тому воно
 * тут, а не окремим списком вище: два поруч розташовані перемикачі з різними
 * словами про одне й те саме доводилось би звіряти між собою.
 *
 * Для мініатюри в цьому є ще й практичний сенс: коли обкладинка вже намальована
 * в редакторі, платити за кадри моделі нема за що.
 */
const MANUAL_MODE_OPTIONS = [...MODE_OPTIONS, { value: "manual", label: "вручну" }] as const;

type ManualChoice = (typeof MANUAL_MODE_OPTIONS)[number]["value"];

/**
 * Блоки сценарію — те, що чанкер поріже на акти; межа — рядок `<--->`.
 *
 * Правило спільне з сервером і чанкером (`SCRIPT_BLOCK_SPLIT`): розійтись їм не
 * можна — тоді форма рахувала б одні блоки, а озвучка різала інші.
 */
const blocksOf = (text: string) =>
  text
    .split(SCRIPT_BLOCK_SPLIT)
    .map((b) => b.trim())
    .filter(Boolean);

export function CreateJobForm() {
  const draft = useDraft();
  const open = useOpenJob();
  const { data: defaults } = useDefaults();
  const { data: voices = [] } = useVoices();
  const { data: pool = [] } = useTrackPool();
  const create = useCreateJob();
  const save = useSaveDraft();
  const { channel } = useActiveChannel();
  const dropDraft = useDeleteDraft();

  // Усе, чого людина не чіпала, показується як є на сервері.
  // Вибір моделі на кожен вид виклику: те, чого у формі не чіпали, береться з
  // набору, обраного востаннє, а без нього — типове з конфігу.
  const preset = standingPreset(defaults, draft.preset);
  const choices = Object.fromEntries(
    Object.keys(defaults?.profiles ?? {}).map((key) => [
      key,
      draft.profiles[key] ?? preset?.profiles[key] ?? defaultChoice(defaults, key),
    ]),
  );
  const voice = draft.voice ?? defaults?.voice ?? voices[0] ?? "";
  const modeOf = (key: (typeof STEP_ORDER)[number]) =>
    draft.modes[key] ?? defaults?.stepModes[key] ?? "auto";

  // Ручний текст робить опис і джерела зайвими: писати нема чого й нема кому.
  const manual = draft.scriptMode === "manual";
  // Опис узявся з кута вибраної назви — поле так і каже.
  const angled = useAngleInDescription();
  // Мініатюра своєю картинкою: тут обіцяти нічого не треба — файл приносять уже
  // на кроці, коли видно, з чого його робити.
  const handThumb = draft.thumbMode === "manual";
  // Опис сцен своїм текстом: його вставляють на кроці, коли видно блоки сценарію.
  const handStoryboard = draft.storyboardMode === "manual";
  /**
   * Шаблон мініатюри цієї задачі. `undefined` — не чіпали: піде типовий зі
   * сторінки мініатюр. У чернетку не пишеться — типовий міняють там, і стара
   * чернетка не мусить його перебивати.
   */
  const [thumbTemplate, setThumbTemplate] = useState<string | null | undefined>(undefined);
  const { data: templates } = useThumbTemplates();
  const script = draft.scriptText.trim();
  const blocks = manual ? blocksOf(draft.scriptText) : [];
  const longest = blocks.reduce((max, b) => Math.max(max, b.length), 0);
  // При ручному тексті ціль не питається, а рахується з нього ж.
  const targetSec = draftTargetSec(draft);

  /** `startAt` — не одразу в чергу, а тоді. */
  const submit = (startAt?: number) => {
    create.mutate(
      {
        title: draft.title.trim(),
        description: manual ? "" : draft.description.trim(),
        refs: manual ? [] : draft.refs.split("\n"),
        scriptMode: draft.scriptMode,
        scriptText: manual ? script : "",
        researchDoc:
          manual || !draft.research ? null : { name: draft.research.name, text: draft.research.text },
        thumbMode: draft.thumbMode,
        storyboardMode: draft.storyboardMode,
        // Не чіпали вибір — хай сервер візьме типовий на мить створення.
        ...(!handThumb && thumbTemplate !== undefined ? { thumbTemplate } : {}),
        targetSec,
        voice,
        musicMode: draft.musicMode,
        modes: Object.fromEntries(STEP_ORDER.map((key) => [key, modeOf(key)])) as Record<
          (typeof STEP_ORDER)[number],
          "auto" | "confirm"
        >,
        profiles: choices,
        confirmPaid: draft.confirmPaid,
        // Той канал, що видно у формі, — а не той, що буде обраним на сервері
        // в мить кліку: між ними могло статись перемикання в іншій вкладці.
        channel: channel?.id ?? null,
        ...(startAt ? { startAt } : {}),
      },
      {
        onSuccess: (detail) => {
          // Чернетка дійшла до задачі — тобто вже не чернетка. Лишити її в
          // списку означало б показувати те саме відео двічі й у двох станах.
          if (draft.savedId) dropDraft.mutate(draft.savedId);
          draft.reset();
          open(detail.job.id);
        },
      },
    );
  };

  /**
   * Зберегти те, що вже набрали.
   *
   * Форму заповнюють не за один підхід: текст озвучки пишуть годинами, а
   * референси збирають між справами. До цієї кнопки все набране жило лише у
   * вкладці й зникало від її закриття.
   */
  const keep = () =>
    save.mutate(draft, { onSuccess: (row) => draft.patch({ savedId: row.id }) });

  // Голос і режими кроків — налаштування, а не робота: чернетка з них одних
  // нічим не відрізнялась би від порожньої форми.
  const typed = draftFilled(draft);

  // Задачу ще не завести — ні одразу, ні на потім.
  const blocked = draft.title.trim().length === 0 || (manual && !script);

  return (
    <div className="grid gap-5">
      <TitleField />

      {manual && (
        <Field
          label="Текст для озвучки"
          info={
            <p>
              Абзаци як є. Рядок <code>{"<--->"}</code> ділить текст на блоки, а блок стає актом
              відео. Блок, довший за 3150 символів, чанкер поділить навпіл — і акт уже не
              збігатиметься з блоком.
            </p>
          }
          meta={
            script &&
            `${script.length} симв. ≈ ${fmt.clock(targetSec)} · блоків: ${blocks.length}`
          }
        >
          <Textarea
            value={draft.scriptText}
            onChange={(e) => draft.patch({ scriptText: e.target.value })}
            placeholder={"Перший блок тексту.\n\n<--->\n\nДругий блок."}
            rows={10}
          />
        </Field>
      )}

      {manual && longest > 3150 && (
        <Note className="text-warning -mt-3 text-xs">
          найдовший блок — {longest} симв., чанкер поділить його навпіл
        </Note>
      )}

      <ResearchField />

      <Field
        label="Опис"
        className={cn(manual && "opacity-50")}
        info="Про що відео і який кут — з цього модель пише сценарій. Вибрали назву з пропозицій — тут її кут; правте як завгодно."
        meta={manual ? "не потрібен" : angled && "кут до назви"}
      >
        <Textarea
          value={manual ? "" : draft.description}
          disabled={manual}
          onChange={(e) => draft.patch({ description: e.target.value })}
          placeholder="Моделі озвучки на довгих текстах: що ламається й чому"
        />
      </Field>

      <Field
        label="Референси"
        className={cn(manual && "opacity-50")}
        info={
          <>
            <p>
              Звідки брати факти. Одне посилання в рядок; після нього можна дописати, що саме звідти взяти.
              Порожньо — модель пише з пам&apos;яті.
            </p>
            <p>
              Посилання на чуже відео YouTube — сервер бере його субтитри й опис. «10 назв» шукають тій самій темі
              інший кут, а сценарій не переказує відео: бере з нього тему, а факти — з першоджерел.
            </p>
            <p>
              «Знайти» — модель шукає в мережі першоджерела й те, чого бракує, від того, що вже тут, а без посилань —
              від назви й опису. Знайдене додається в поле разом із приміткою — усе або по одному.
            </p>
            <p>
              «Добирати» — коли в посиланнях тексту менше, ніж півтора сценарію. Авто — модель сама шукає два-три
              першоджерела (статтю, анонс, репозиторій) і пише й з них. Вручну — лише з ваших, а журнал попередить,
              що текст доведеться розтягувати. Перемикач один на всі задачі й діє з наступного прогону кроку
              «Сценарій», зокрема з «Переписати».
            </p>
            <p>
              «Читати цілком» — для назв і оцінки назви: модель бачить статті повністю (до 120 000 символів кожну,
              200 000 разом), а не уривки. Довше, а на платних моделях — дорожче. Сценарист читає статті цілком
              завжди.
            </p>
          </>
        }
        meta={
          manual ? (
            "не потрібні"
          ) : (
            <span className="inline-flex items-center gap-3">
              <FindSourcesToggle />
              <FullRefsToggle />
              <RefSearch />
            </span>
          )
        }
      >
        <Textarea
          value={manual ? "" : draft.refs}
          disabled={manual}
          onChange={(e) => draft.patch({ refs: e.target.value })}
          placeholder="https://example.com/benchmark — цифри по VRAM"
          rows={3}
        />
      </Field>

      <FieldRow>
        <Field
          label="Тривалість, хв"
          className={cn(manual && "opacity-50")}
          meta={manual && "з тексту"}
        >
          <Input
            type="number"
            min={1}
            max={60}
            disabled={manual}
            value={manual ? (targetSec / 60).toFixed(1) : draft.minutes}
            onChange={(e) => draft.patch({ minutes: Number(e.target.value) })}
          />
        </Field>

        <Field
          label="Голос"
          as="div"
          info="Еталонний запис, на який спирається озвучка. Новий голос додають зі свого запису на сторінці «Голос»."
        >
          <Select value={voice} onValueChange={(next) => draft.patch({ voice: next })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {voices.length === 0 && <SelectItem value={voice}>{voice}</SelectItem>}
              {voices.map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FieldRow>

      <Field
        as="div"
        label="Музична підкладка"
        meta={
          draft.musicMode === "pick" &&
          (pool.length > 0 ? `відібрано: ${pool.length}` : "нічого не відібрано — крок спитає")
        }
      >
        <Select
          value={draft.musicMode}
          onValueChange={(next) => draft.patch({ musicMode: next as MusicMode })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MUSIC_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {defaults && (
        <div className="grid gap-2">
          <div className="flex items-center gap-1">
            <Label asChild>
              <span>Моделі</span>
            </Label>
            <InfoTip>Сценарій і сцени працюють інструментами — там потрібна модель, яка їх уміє.</InfoTip>
          </div>
          <ProfileRows
            payload={defaults}
            value={choices}
            onChange={(key, choice, confirmedPaid) =>
              draft.patch({
                profiles: { ...draft.profiles, [key]: choice },
                confirmPaid: draft.confirmPaid || confirmedPaid,
              })
            }
            onPreset={(profiles, confirmedPaid, chosen) =>
              // Набір лягає цілком, а не дописується до попереднього вибору:
              // половина одного набору й половина іншого — це не третій набір.
              draft.patch({
                profiles,
                preset: chosen.id,
                confirmPaid: draft.confirmPaid || confirmedPaid,
              })
            }
          />
        </div>
      )}

      <div className="grid gap-2">
        <div className="flex items-center gap-1">
          <Label asChild>
            <span>Режим кроків</span>
          </Label>
          <InfoTip>
            <p>
              Авто — крок іде далі сам. Підтвердити — чекає вашого «далі». Вручну — роботу робите ви.
            </p>
            <p>
              Ручний сценарій крок кладе на диск, міряє й чекає вашого «далі»: там його можна оцінити й
              виправити за оцінкою.
            </p>
            <p>Ручний опис сцен — крок чекатиме вашого тексту, модель його не пише.</p>
            <p>Ручна мініатюра — на кроці буде поле для картинки, модель кадрів не малює.</p>
          </InfoTip>
        </div>

        {STEP_ORDER.map((key) => (
          <div className="flex flex-wrap items-center justify-between gap-2" key={key}>
            {/* Два кроки мають власну сторінку: бібліотеку підкладок і
                пісочницю мініатюр. Із їхніх назв ведемо туди. */}
            {key === "music" || key === "thumb" ? (
              <Link
                className="text-primary inline-flex items-center gap-1.5 text-sm hover:underline"
                href={key === "music" ? "/music" : "/thumbs"}
              >
                {STEP_TITLES[key]}
                {key === "music" ? (
                  <MusicIcon className="size-3.5" />
                ) : (
                  <ImageIcon className="size-3.5" />
                )}
              </Link>
            ) : (
              <span className="text-sm">{STEP_TITLES[key]}</span>
            )}

            {key === "script" ? (
              <Segmented<ManualChoice>
                value={manual ? "manual" : modeOf("script")}
                options={MANUAL_MODE_OPTIONS}
                onChange={(choice) => {
                  // Режим самого кроку при переході на «вручну» не чіпаємо: з
                  // нього ще вертатись, і повертатись треба туди ж, звідки пішли.
                  if (choice === "manual") return draft.patch({ scriptMode: "manual" });
                  draft.patch({ scriptMode: "write" });
                  draft.setStepMode("script", choice);
                }}
              />
            ) : key === "storyboard" ? (
              <Segmented<ManualChoice>
                value={handStoryboard ? "manual" : modeOf("storyboard")}
                options={MANUAL_MODE_OPTIONS}
                onChange={(choice) => {
                  if (choice === "manual") return draft.patch({ storyboardMode: "manual" });
                  draft.patch({ storyboardMode: "model" });
                  draft.setStepMode("storyboard", choice);
                }}
              />
            ) : key === "thumb" ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {/* Чим малювати: шаблон за замовчуванням каналу зі сторінки мініатюр
                    чи інший. Своїй картинці — ні до чого. */}
                {!handThumb && (
                  <Select
                    value={(thumbTemplate === undefined ? defaultTemplateOf(templates, channel?.id) : thumbTemplate) ?? ""}
                    disabled={!templates?.templates.length}
                    onValueChange={(v) => setThumbTemplate(v)}
                  >
                    <SelectTrigger className="h-8 max-w-56 text-xs" title="шаблон мініатюри">
                      <SelectValue placeholder="немає шаблонів" />
                    </SelectTrigger>
                    <SelectContent>
                      {(templates?.templates ?? []).map((t) => (
                        <SelectItem key={t.id} value={t.id} hint={t.note}>
                          {t.id === defaultTemplateOf(templates, channel?.id) ? `★ ${t.name}` : t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Segmented<ManualChoice>
                  value={handThumb ? "manual" : modeOf("thumb")}
                  options={MANUAL_MODE_OPTIONS}
                  onChange={(choice) => {
                    if (choice === "manual") return draft.patch({ thumbMode: "manual" });
                    draft.patch({ thumbMode: "model" });
                    draft.setStepMode("thumb", choice);
                  }}
                />
              </div>
            ) : key === "music" && draft.musicMode === "none" ? (
              // Підтверджувати нічого: сервер усе одно пустить такий крок сам.
              // Режим не скидаємо — повернення музики поверне й його.
              <span className="text-muted-foreground text-xs">без музики</span>
            ) : (
              <Segmented
                value={modeOf(key)}
                options={MODE_OPTIONS}
                onChange={(mode) => draft.setStepMode(key, mode)}
              />
            )}
          </div>
        ))}
      </div>

      <ErrorNote error={create.error ?? save.error} />

      {/*
        Для кого відео — видно до кнопки, а не після: на каналі воно опиниться
        саме цьому, і перевести його потім можна лише до публікації.
      */}
      <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
        {channel ? (
          <>
            Відео для каналу <ChannelLabel channel={channel} size="sm" />
            {channel.app && (
              <span className="text-xs">· тека {channel.app.split(/[\\/]/).pop()}</span>
            )}
            <InfoTip>Інший канал обирається перемикачем угорі.</InfoTip>
          </>
        ) : (
          <>
            Канал ще не підключено
            <InfoTip>Відео прив'яжеться до першого підключеного каналу.</InfoTip>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button className="flex-1" disabled={blocked || create.isPending} onClick={() => submit()}>
          {create.isPending ? "створюю…" : "Створити"}
        </Button>

        <ScheduleStart disabled={blocked} pending={create.isPending} onSchedule={submit} />

        {/* Чернетка не вимагає ні назви, ні повного тексту: її сенс саме в
            тому, щоб зберегти незакінчене. Тому умова тут одна — щось написано. */}
        <Button
          disabled={!typed || save.isPending}
          onClick={keep}
          title={typed ? undefined : "у формі ще порожньо"}
          variant="outline"
        >
          {save.isPending
            ? "зберігаю…"
            : draft.savedId
              ? "Оновити чернетку"
              : "Зберегти чернетку"}
        </Button>
        <InfoTip side="left">
          Тільки озвучка двадцятихвилинного відео — близько 80 хвилин на відеокарті.
        </InfoTip>
      </div>
    </div>
  );
}

/** Галочка в рядку підпису «Референси»: назви й оцінка бачать статті цілком. */
function FullRefsToggle() {
  const { full, setFull } = useFullRefs();
  return (
    <span className="inline-flex items-center gap-1.5">
      <Checkbox id="refs-full" checked={full} onCheckedChange={(v) => setFull(v === true)} className="size-3.5" />
      <Label htmlFor="refs-full" className="text-xs font-normal">
        читати цілком
      </Label>
    </span>
  );
}
