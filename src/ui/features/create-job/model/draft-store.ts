import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MusicMode, ScriptMode, StepKey, StepMode, ThumbMode } from "@/shared/api";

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
 * Решта полів навмисно не зберігається — опис старої задачі у формі нової
 * тільки заважає; текст сценарію теж, бо він завжди про конкретне відео.
 * Відібрані підкладки тут не лежать зовсім: це властивість бібліотеки, і живе
 * вона на сервері.
 */

export type Draft = {
  title: string;
  description: string;
  /** Посилання на джерела, як їх набрали: одне в рядок. */
  refs: string;
  scriptMode: ScriptMode;
  /** Готовий текст для ручного режиму. В інших режимах не йде на сервер. */
  scriptText: string;
  /** `manual` — мініатюру принесуть файлом уже на кроці, без моделі. */
  thumbMode: ThumbMode;
  minutes: number;
  voice: string | null;
  musicMode: MusicMode;
  modes: Partial<Record<StepKey, StepMode>>;
  model: string | null;
  effort: string | null;
};

const EMPTY: Draft = {
  title: "",
  description: "",
  refs: "",
  scriptMode: "write",
  scriptText: "",
  thumbMode: "design",
  minutes: 20,
  voice: null,
  musicMode: "pick",
  modes: {},
  model: null,
  effort: null,
};

type DraftStore = Draft & {
  patch: (patch: Partial<Draft>) => void;
  setStepMode: (key: StepKey, mode: StepMode) => void;
  reset: () => void;
};

/**
 * Темп озвучки qwen3-tts — той самий, з якого рахує промпт сценарію
 * (`CHARS_PER_SEC` у `src/prompts/script.ts`). Тут він потрібен, щоб сказати
 * довжину вставленого тексту одразу, а не після кроку: точний замір робить
 * чанкер, але порядок хвилин видно й так.
 */
export const CHARS_PER_SEC = 17.5;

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
          musicMode: s.musicMode,
        })),
    }),
    {
      name: "ycb.draft",
      partialize: (s) => ({
        modes: s.modes,
        musicMode: s.musicMode,
        scriptMode: s.scriptMode,
        thumbMode: s.thumbMode,
      }),
    },
  ),
);
