import { fmt } from "@/shared/lib";
import type { InterestMomentum, InterestSource } from "@/shared/api";

/**
 * Похідні від договору речі, спільні для вкладки інтересу й позначок на дошці
 * відео: назви джерел, кольори тем, підпис зміни. В одному місці — інакше та
 * сама тема на картці відео й на графіку виглядала б по-різному.
 */

export const SOURCES: readonly InterestSource[] = ["wiki", "hn"];

export const SOURCE_LABEL: Record<InterestSource, string> = {
  wiki: "Вікіпедія",
  hn: "Hacker News",
};

export const SOURCE_SHORT: Record<InterestSource, string> = { wiki: "Вікі", hn: "HN" };

/** Що лічиться за тиждень — підпис осі й підказки. */
export const SOURCE_UNIT: Record<InterestSource, string> = {
  wiki: "переглядів",
  hn: "балів",
};

/**
 * Кольори тем на графіку — у сталому порядку, не по колу.
 *
 * Перевірено валідатором палітри на тлі картки (`#232b33`): світлість у смузі
 * 0,48–0,67, сусідні пари розрізняються і при порушеннях кольорового зору (ΔE
 * від 8,4), і звичайним оком (від 19,3), контраст до тла — від 3:1. Неон
 * застосунку сюди не входить: він задовго світлий для лінії поруч з іншими й
 * лишається за головним рядом решти графіків.
 *
 * Шостої теми на графіку немає: шостий колір був би вже не з перевіреного ряду.
 */
export const SERIES_COLORS = ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181"] as const;

export const WEEK_OPTIONS = [
  { value: "13", label: "3 міс." },
  { value: "26", label: "пів року" },
  { value: "52", label: "рік" },
  { value: "104", label: "2 роки" },
] as const;

export type MomentumTone = "rising" | "falling" | "flat" | "unknown";

export const toneOfMomentum = (m: InterestMomentum | null): MomentumTone =>
  !m ? "unknown" : m.rising ? "rising" : m.falling ? "falling" : m.change === null ? "unknown" : "flat";

/** «+80 %», «−35 %», «нове» — тема без бази, яка вже набрала поріг; «—» — нема чисел. */
export const momentumLabel = (m: InterestMomentum | null): string =>
  !m ? "—" : m.change !== null ? fmt.change(m.change) : m.rising ? "нове" : "—";

/** Тон значка зміни — на тлі картки. Ріст — неоном застосунку, спад — приглушено. */
export const MOMENTUM_CLASS: Record<MomentumTone, string> = {
  rising: "border-primary/40 bg-primary/12 text-primary",
  falling: "text-muted-foreground border-border",
  flat: "text-muted-foreground border-border",
  unknown: "text-muted-foreground border-border",
};
