import type { ResearchDoc, TitleIdeasBasis } from "@/shared/api";
import type { Draft } from "./draft-store";

/**
 * Матеріал відео, з якого працюють обидві кнопки біля назви — «10 назв» і
 * оцінка назви. У ручному режимі опису, референсів і звіту немає: є готовий
 * текст.
 */
export type TitleMaterial = {
  manual: boolean;
  title: string;
  description: string;
  refs: string[];
  script: string;
  research: ResearchDoc | null;
  /** З чого складати назви; `null` — нема з чого. */
  basis: TitleIdeasBasis | null;
  /**
   * Відбиток матеріалу: змінився — готовий список чи оцінка вже не про нього.
   * Звіт — за ім'ям і довжиною: порівнювати сотні кілобайтів на кожен рендер
   * нема за що.
   */
  key: string;
};

export function titleMaterial(
  draft: Pick<Draft, "scriptMode" | "title" | "description" | "refs" | "scriptText" | "research">,
): TitleMaterial {
  const manual = draft.scriptMode === "manual";
  const title = draft.title.trim();
  const description = manual ? "" : draft.description.trim();
  const refs = manual ? [] : draft.refs.split("\n").filter((line) => line.trim());
  const script = manual ? draft.scriptText.trim() : "";
  const research = manual || !draft.research ? null : { name: draft.research.name, text: draft.research.text };

  const basis: TitleIdeasBasis | null = script
    ? "script"
    : research
      ? "research"
      : refs.length > 0
        ? "refs"
        : title || description
          ? "title"
          : null;

  const key = JSON.stringify([refs, script, research ? `${research.name}:${research.text.length}` : ""]);
  return { manual, title, description, refs, script, research, basis, key };
}
