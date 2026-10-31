import { EQ_BANDS, MASTERING_DEFAULTS, MASTERING_LIMITS, type MasteringSettings } from "@/shared/api";

/**
 * Пресети мастерингу — точки, з яких починають крутити. Від «природного» до
 * «радіо» росте все разом: зріз низу, підрізання «коробки», підйом верху,
 * стискання й де-есер.
 */
/** Набір без перемикача вирівнювання: пресет — це звук ланцюжка, а не з чого його робити. */
export type PresetSettings = Omit<MasteringSettings, "level">;

export const PRESETS: { id: string; label: string; settings: PresetSettings }[] = [
  {
    id: "natural",
    label: "природний",
    settings: { highpass: 70, gate: 0, lowpass: 16000, eq: [0, -0.5, -1.5, 0, 0, 1, 1, 1], density: 1, deess: 0.2, lufs: -14 },
  },
  { id: "youtube", label: "YouTube", settings: { ...MASTERING_DEFAULTS, gate: 8 } },
  {
    id: "radio",
    label: "радіо",
    settings: { highpass: 100, gate: 12, lowpass: 16000, eq: [1.5, -1.5, -3, -1, 0, 3, 3, 2.5], density: 3, deess: 0.45, lufs: -14 },
  },
];

const same = (a: PresetSettings, b: PresetSettings) =>
  a.highpass === b.highpass &&
  a.gate === b.gate &&
  a.lowpass === b.lowpass &&
  a.density === b.density &&
  a.deess === b.deess &&
  a.lufs === b.lufs &&
  a.eq.every((g, i) => g === b.eq[i]);

export const presetOf = (s: MasteringSettings) => PRESETS.find((p) => same(p.settings, s))?.id ?? null;

type SliderKey = "highpass" | "gate" | "lowpass" | "deess";

/** Повзунки поза еквалайзером: межі — спільні з сервером (`MASTERING_LIMITS`). */
export const SLIDERS: {
  key: SliderKey;
  label: string;
  step: number;
  show: (v: number) => string;
  info: string;
}[] = [
  {
    key: "highpass",
    label: "Зріз низу",
    step: 5,
    show: (v) => (v ? `${v} Гц` : "вимк."),
    info: "Прибирає все нижче цієї частоти: гул, вентилятори, удари по столу. У голосі нижче 70–80 Гц майже нічого немає.",
  },
  {
    key: "gate",
    label: "Тиша між фразами",
    step: 1,
    show: (v) => (v ? `до −${v} дБ` : "вимк."),
    info: "Експандер: глушить те, що значно тихіше за голос, — фон і шипіння в паузах, яке UniPASE домальовує й там, де голосу немає. Число — наскільки глибоко глушити. Відпуск 150 мс: затухання фрази дозвучує, а не обривається. Стоїть до компресора, тож той шум уже не підтягне.",
  },
  {
    key: "lowpass",
    label: "Зріз верху",
    step: 500,
    show: (v) => (v >= 20000 ? "вимк." : `${(v / 1000).toString().replace(".", ",")} кГц`),
    info: "Прибирає все вище цієї частоти — там лише шипіння: голосу вище ~16 кГц майже немає, а YouTube однаково ріже на 16 кГц (так обрізаний і звук конкурента). Крайнє праве положення — вимкнено.",
  },
  {
    key: "deess",
    label: "Де-есер",
    step: 0.05,
    show: (v) => (v ? `${Math.round(v * 100)} %` : "вимк."),
    info: "Притискає «с», «ш», «ц»: після підйому верху вони гострішають першими. Ланка стоїть у самому кінці.",
  },
];

export const limitOf = (key: SliderKey | "eq") => MASTERING_LIMITS[key];

/** Підпис смуги: 100, 1.6к, 12.8к. */
export const bandLabel = (hz: number) => (hz >= 1000 ? `${(hz / 1000).toString().replace(".", ",")}к` : String(hz));

export const BANDS = EQ_BANDS;

export const DENSITY_OPTIONS = [
  { value: "0", label: "вимк." },
  { value: "1", label: "мʼяко" },
  { value: "2", label: "середньо" },
  { value: "3", label: "сильно" },
] as const;

export const LUFS_OPTIONS = [
  { value: "-16", label: "−16" },
  { value: "-14", label: "−14" },
] as const;
