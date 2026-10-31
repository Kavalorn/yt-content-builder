import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PencilIcon } from "lucide-react";
import type { Step } from "@/shared/api";
import { fetchText } from "@/shared/api";
import { ActionPanel, Button, ErrorNote, InfoTip, Label, Note, Textarea } from "@/shared/ui";
import { useEditSceneNotes } from "@/entities/job";
import { artifactsOf, type StoryboardArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { SceneNotes } from "./SceneNotes";

/** Розділ опису сцен — `## Block 3 — …`, як пише модель. */
const SECTION = /^##\s*Block\s+\d+\b/gim;

/**
 * Опис сцен: показати, а за потреби вставити свій. Ручний режим задачі
 * (`manual`) приходить сюди на паузі `awaiting_input` — модель не кликалась, і
 * поле відкрите одразу. Деінде воно відкривається кнопкою.
 */
export function StoryboardReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<StoryboardArtifacts>(step);
  const [editing, setEditing] = useState(false);
  const asking = step.status === "awaiting_input";

  if (asking || editing) {
    return (
      <SceneNotesEditor
        jobId={jobId}
        path={a.sceneNotesPath}
        blocks={a.blocks}
        version={step.finished_at}
        onCancel={asking ? undefined : () => setEditing(false)}
        onSaved={() => setEditing(false)}
      />
    );
  }

  const paste = (
    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setEditing(true)}>
      <PencilIcon className="size-3" />
      {a.sceneNotesPath ? "Правити" : "Вставити свій"}
    </Button>
  );

  return (
    <div className="grid gap-3">
      {a.sceneNotesPath ? (
        <SceneNotes step={step} path={a.sceneNotesPath} sections={a.sections} by={a.by ?? "model"} actions={paste} />
      ) : (
        <div className="flex items-center gap-2">
          <Note>опису сцен немає</Note>
          {paste}
        </div>
      )}
      <ContinueBar jobId={jobId} step={step} />
    </div>
  );
}

function SceneNotesEditor({
  jobId,
  path,
  blocks,
  version,
  onCancel,
  onSaved,
}: {
  jobId: string;
  /** Опис, що вже лежить, — заготовка для поля. */
  path?: string;
  blocks?: number;
  version: number | null;
  /** Немає — крок чекає тексту, і скасовувати нема куди. */
  onCancel?: () => void;
  onSaved: () => void;
}) {
  const save = useEditSceneNotes(jobId);
  const current = useQuery({
    queryKey: ["file", path, version],
    queryFn: () => fetchText(path!),
    enabled: Boolean(path),
    staleTime: Infinity,
    retry: false,
  });
  // `null` — поле ще не чіпали: показуємо те, що лежить на диску.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? current.data?.replace(/\n$/, "") ?? "";
  const sections = [...text.matchAll(SECTION)].length;
  const loading = Boolean(path) && current.isPending;
  // Без змін зберігати нічого — хіба крок чекає тексту: тоді й заготовку беруть як є.
  const ready = Boolean(text.trim()) && (!onCancel || text.trim() !== (current.data ?? "").trim());

  const commit = () => {
    if (!ready || save.isPending) return;
    save.mutate({ text, path }, { onSuccess: onSaved });
  };

  return (
    <ActionPanel>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1">
          <Label asChild>
            <span>Опис сцен</span>
          </Label>
          <InfoTip>
            <p>
              Що показати в кожному блоці сценарію: факти, цифри, імена, що має бути на екрані. Крок «Сцени»
              будує з нього картинку; начитка при цьому важить більше.
            </p>
            <p>
              Найкраще — розділ на блок: рядок <code>## Block 1 — перші слова блоку</code>, під ним опис. Так
              сцени точно зіставлять опис із блоком. Інший вигляд теж піде — моделі цілим текстом.
            </p>
            <p>
              Модель тут не кличеться. Сцени, вже зібрані за старим описом, самі не перебудуються —
              перезапустіть крок «Сцени». Ctrl+S — зберегти.
            </p>
          </InfoTip>
        </span>
        <span className="text-muted-foreground ml-auto text-xs tabular-nums">
          розділів: {sections}
          {blocks !== undefined && ` · блоків у сценарії: ${blocks}`}
        </span>
      </div>

      {loading ? (
        <Note>читаю опис…</Note>
      ) : (
        <Textarea
          className="max-h-[70vh] min-h-80 resize-y p-3 font-mono text-xs leading-relaxed"
          value={text}
          spellCheck={false}
          autoFocus
          placeholder={"## Block 1 — …\n…"}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
              e.preventDefault();
              commit();
            }
          }}
        />
      )}

      {blocks !== undefined && sections > 0 && sections !== blocks && (
        <Note className="text-warning text-xs">
          розділів {sections}, а блоків {blocks}
        </Note>
      )}

      <ErrorNote error={save.error} />

      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={!ready || loading || save.isPending} onClick={commit}>
          {save.isPending ? "зберігаю…" : "Зберегти"}
        </Button>
        {onCancel && (
          <Button variant="ghost" size="sm" disabled={save.isPending} onClick={onCancel}>
            скасувати
          </Button>
        )}
      </div>
    </ActionPanel>
  );
}
