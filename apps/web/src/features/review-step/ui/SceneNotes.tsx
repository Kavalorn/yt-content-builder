import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import type { Step } from "@/shared/api";
import { fetchText } from "@/shared/api";
import { InfoTip, Label } from "@/shared/ui";

/**
 * Опис сцен — що показати в кожному блоці й на яких фактах. З нього крок
 * «Сцени» будує картинку. Пише його або сценарист разом із текстом (`script`),
 * або крок «Сценарій сцен» з самого тексту (`model`), або його вставила людина
 * (`manual`). Згорнутий: головне в
 * картці — не він.
 *
 * Файл читається заново після кожного прогону кроку: новий опис лягає туди ж,
 * де лежав старий.
 */
export function SceneNotes({
  step,
  path,
  sections,
  by,
  actions,
}: {
  step: Step;
  path: string;
  sections?: number;
  by: "script" | "model" | "manual";
  /** Кнопки праворуч у шапці — «Правити» на кроці «Сценарій сцен». */
  actions?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const notes = useQuery({
    queryKey: ["file", path, step.finished_at],
    queryFn: () => fetchText(path),
    enabled: open,
    staleTime: Infinity,
    retry: false,
  });

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="hover:text-foreground flex items-center gap-1"
          onClick={() => setOpen((was) => !was)}
        >
          {open ? <ChevronDownIcon className="size-3.5" /> : <ChevronRightIcon className="size-3.5" />}
          <Label asChild>
            <span>Опис сцен</span>
          </Label>
        </button>
        <InfoTip>
          {by === "script" ? (
            <p>
              Модель написала його разом із текстом: що показати в кожному блоці, точні цифри, імена й
              цитати з джерел. З нього крок «Сцени» будує картинку; начитка при цьому важить більше.
            </p>
          ) : by === "manual" ? (
            <p>
              Вставлено вручну. З нього крок «Сцени» будує картинку; начитка при цьому важить більше.
              «Перезапустити» віддає опис моделі.
            </p>
          ) : (
            <p>
              Написано з готового тексту, бо він прийшов без опису: що показати в кожному блоці. Фактів
              поза текстом тут немає — джерел модель не бачила. З нього крок «Сцени» будує картинку;
              начитка при цьому важить більше. «Перезапустити» пише інший.
            </p>
          )}
          <p>Немає опису — сцени будуються з самої начитки.</p>
        </InfoTip>
        <span className="ml-auto flex items-center gap-2">
          {sections !== undefined && (
            <span className="text-muted-foreground text-xs tabular-nums">розділів: {sections}</span>
          )}
          {actions}
        </span>
      </div>
      {open && notes.data !== undefined && (
        <pre className="bg-sunken max-h-96 overflow-auto rounded-md border p-3 text-xs whitespace-pre-wrap">
          {notes.data}
        </pre>
      )}
      {open && notes.error && <span className="text-destructive text-xs">{notes.error.message}</span>}
    </div>
  );
}
