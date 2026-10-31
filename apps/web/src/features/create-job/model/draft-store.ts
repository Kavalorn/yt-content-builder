import type { ProfileChoice } from "@/entities/profile";
import { CHARS_PER_SEC, MUSIC_MODES } from "@ycb/contracts";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MusicMode, ResearchDocText, ScriptMode, StepKey, StepMode, ThumbMode } from "@/shared/api";

/**
 * Чернетка нового відео.
 *
 * Форма переживає перемикання задач у списку: людина набирає опис, іде
 * подивитись на попередній прогін і повертається. У `useState` це втрачалось
 * би на кожному кліку.
 *
 * Порожнє поле означає «як у конфігу»: голос, режими кроків, модель і глибина
 * тут `null`, поки їх свідомо не змінили. Через це форма не має жодного
 * ефекту, який підтягує серверні дефолти в локальний стан і тим самим
 * перетворює їх на копію, що застаріває.
 *
 * Режими кроків переживають перезавантаження сторінки й очищення форми: хто раз
 * попросив підтверджувати сценарій, просить це і на наступному відео. Разом із
 * ними — і «вручну»: у формі це той самий перемикач режиму кроку, хоч усередині
 * воно й окремі поля (`scriptMode`, `thumbMode`). Хто носить свої мініатюри,
 * носить їх щоразу, і повертати його в `design` на кожному відео немає за що.
 * Так само й набір моделей: обраний раз, він стоїть і на наступному відео, а
 * поправки до нього на окремі кроки — ні, вони про конкретне відео.
 * Решта полів навмисно не зберігається — опис старої задачі у формі нової
 * тільки заважає; текст сценарію теж, бо він завжди про конкретне відео.
 * Відібрані підкладки тут не лежать зовсім: це властивість бібліотеки, і живе
 * вона на сервері.
 *
 * Незакінчену роботу рятує не це сховище, а чернетки на сервері (`api/drafts`):
 * там вона лежить названою й за нею повертаються свідомо. Різниця принципова —
 * те, що підставляється у форму саме, мусить бути безпечним і дрібним, а те,
 * заради чого людина натиснула «зберегти», мусить пережити закриту вкладку.
 */

export type Draft = {
  /**
   * Збережена чернетка, яку зараз правлять. `null` — форму ще нікуди не клали.
   *
   * Без цього поля друге «зберегти» клало б поруч копію замість того, щоб
   * оновити те саме, і людина, яка зберігається щопівгодини, отримала б до
   * вечора десяток однакових рядків.
   */
  savedId: string | null;
  title: string;
  description: string;
  /** Посилання на джерела, як їх набрали: одне в рядок. */
  refs: string;
  scriptMode: ScriptMode;
  /** Готовий текст для ручного режиму. В інших режимах не йде на сервер. */
  scriptText: string;
  /**
   * Звіт дослідження — текст файлу, який сервер дістав із Word чи PDF. З нього
   * складаються назви з кутом, і на ньому пишеться сценарій. У ручному режимі
   * не йде на сервер, як і опис.
   */
  research: ResearchDocText | null;
  /** `manual` — мініатюру принесуть файлом уже на кроці, без моделі. */
  thumbMode: ThumbMode;
  /** `manual` — опис сцен вставлять на кроці «Сценарій сцен», без моделі. */
  storyboardMode: "model" | "manual";
  minutes: number;
  voice: string | null;
  musicMode: MusicMode;
  modes: Partial<Record<StepKey, StepMode>>;
  /** Модель на кожен вид виклику; порожньо — з набору `preset`, а без нього — те, що в конфігу. */
  profiles: Record<string, ProfileChoice>;
  /**
   * Набір моделей, обраний востаннє, — основа вибору на кожному новому відео.
   *
   * Зберігається id, а не сам вибір: змінений набір має приходити зміненим, а
   * прибраний — тихо повертати типовий.
   */
  preset: string | null;
  /** Людина бачила ціну платної моделі й погодилась. */
  confirmPaid: boolean;
};

const EMPTY: Draft = {
  savedId: null,
  title: "",
  description: "",
  refs: "",
  scriptMode: "write",
  scriptText: "",
  research: null,
  thumbMode: "model",
  storyboardMode: "model",
  minutes: 20,
  voice: null,
  musicMode: "pick",
  modes: {},
  profiles: {},
  preset: null,
  confirmPaid: false,
};

type DraftStore = Draft & {
  patch: (patch: Partial<Draft>) => void;
  setStepMode: (key: StepKey, mode: StepMode) => void;
  reset: () => void;
  /** Покласти у форму збережену чернетку — разом із тим, звідки її взяли. */
  load: (saved: { id: string; body: unknown }) => void;
};

/**
 * Поля, які людина заповнює сама, — і єдине, задля чого чернетку зберігають.
 *
 * Решта (голос, режими кроків, модель) — налаштування: вони й так переживають
 * усе й самі по собі не варті запису. Тому «є що зберігати» означає рівно
 * «щось із цих чотирьох полів написали».
 */
const TYPED: (keyof Draft)[] = ["title", "description", "refs", "scriptText"];

/** Чи є у формі бодай щось написане руками — або принесений звіт. */
export const draftFilled = (d: Draft): boolean =>
  TYPED.some((key) => String(d[key] ?? "").trim().length > 0) || d.research !== null;

/** Звіт зі збереженої чернетки — лише якщо в ньому є текст. */
function researchOf(raw: unknown): ResearchDocText | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<ResearchDocText>;
  if (typeof r.text !== "string" || !r.text.trim()) return null;
  return {
    name: typeof r.name === "string" ? r.name : "дослідження",
    text: r.text,
    kind: r.kind === "docx" || r.kind === "pdf" ? r.kind : "text",
    title: typeof r.title === "string" ? r.title : null,
    clipped: r.clipped === true,
  };
}

/**
 * Збережене тіло — назад у форму.
 *
 * Читається поле за полем із перевіркою типу: у базі лежить те, що колись
 * надіслала форма, і за версію-дві її поля могли поїхати. Чого не впізнали —
 * лишається типовим, і чернетка відкривається замість того, щоб упасти.
 */
function fromBody(body: unknown): Draft {
  const raw = (body ?? {}) as Record<string, unknown>;
  const str = (key: keyof Draft, fallback: string) =>
    typeof raw[key] === "string" ? (raw[key] as string) : fallback;

  return {
    ...EMPTY,
    title: str("title", ""),
    description: str("description", ""),
    refs: str("refs", ""),
    scriptText: str("scriptText", ""),
    research: researchOf(raw.research),
    scriptMode: raw.scriptMode === "manual" ? "manual" : "write",
    thumbMode: raw.thumbMode === "manual" ? "manual" : "model",
    storyboardMode: raw.storyboardMode === "manual" ? "manual" : "model",
    minutes: typeof raw.minutes === "number" && raw.minutes > 0 ? raw.minutes : EMPTY.minutes,
    voice: typeof raw.voice === "string" ? raw.voice : null,
    musicMode: MUSIC_MODES.includes(raw.musicMode as MusicMode)
      ? (raw.musicMode as MusicMode)
      : EMPTY.musicMode,
    modes:
      raw.modes && typeof raw.modes === "object"
        ? (raw.modes as Partial<Record<StepKey, StepMode>>)
        : {},
    // Чернетка, збережена до появи провайдерів, знає одну модель на все — і це
    // модель підписки: іншої тоді не було.
    profiles:
      raw.profiles && typeof raw.profiles === "object"
        ? (raw.profiles as Record<string, ProfileChoice>)
        : {},
    confirmPaid: raw.confirmPaid === true,
  };
}

/**
 * Темп озвучки qwen3-tts. Число одне на обидві сторони й лежить у спільному
 * пакеті: сервер рахує з нього довжину сценарію, який просить у моделі, а тут
 * воно каже довжину вставленого тексту одразу, не чекаючи кроку. Точний замір
 * робить чанкер, але порядок хвилин видно й так.
 */
export { CHARS_PER_SEC };

/**
 * Ціль по довжині для задачі.
 *
 * Коли текст приносять готовим, ціль не питається: відео триватиме стільки,
 * скільки того тексту, і будь-яке інше число в базі означало б хіба що
 * вигадану розбіжність у звіті кроку. Тому в ручному режимі вона рахується з
 * тексту, а поле «тривалість» у формі стоїть вимкнене.
 */
export const draftTargetSec = (d: Pick<Draft, "scriptMode" | "scriptText" | "minutes">) =>
  d.scriptMode === "manual"
    ? Math.round(d.scriptText.trim().length / CHARS_PER_SEC)
    : Math.round(d.minutes * 60);

export const useDraft = create<DraftStore>()(
  persist(
    (set) => ({
      ...EMPTY,
      patch: (patch) => set(patch),
      setStepMode: (key, mode) => set((s) => ({ modes: { ...s.modes, [key]: mode } })),
      reset: () =>
        set((s) => ({
          ...EMPTY,
          modes: s.modes,
          scriptMode: s.scriptMode,
          thumbMode: s.thumbMode,
          storyboardMode: s.storyboardMode,
          musicMode: s.musicMode,
          preset: s.preset,
        })),
      // Відкрита чернетка заміщає форму цілком, разом із режимами: її
      // зберігали саме такою, і підмішувати сюди поточні налаштування означало
      // б віддати не те, що клали. Набір — виняток: це не частина чернетки, а
      // пам'ять форми, і моделі, які чернетка несе, однаково лягають поверх нього.
      load: ({ id, body }) => set((s) => ({ ...fromBody(body), savedId: id, preset: s.preset })),
    }),
    {
      name: "ycb.draft",
      partialize: (s) => ({
        modes: s.modes,
        musicMode: s.musicMode,
        scriptMode: s.scriptMode,
        thumbMode: s.thumbMode,
        storyboardMode: s.storyboardMode,
        preset: s.preset,
      }),
    },
  ),
);
