"use client";

import type { ReactNode } from "react";
import { CHARS_PER_SEC, SCRIPT_BLOCK_SPLIT, SpeechPairs } from "@ycb/contracts";
import { PencilIcon } from "lucide-react";
import { Button, CopyButton, ErrorNote, InfoTip, Label, Note, Textarea } from "@/shared/ui";
import { fmt } from "@/shared/lib";
import { useEditScript } from "@/entities/job";

/** Блок довший за це чанкер озвучки поділить навпіл — і акт перестане збігатися з блоком. */
const BLOCK_SPLIT_AT = 3150;

/** Блоки тексту — так само, як їх ріже чанкер: межа — рядок `<--->`. */
const blocksOf = (text: string) =>
  text
    .split(SCRIPT_BLOCK_SPLIT)
    .map((b) => b.trim())
    .filter(Boolean);

/**
 * Текст сценарію — з правкою просто в картці.
 *
 * Правлять тут те, що модель зробила не так: зайве речення, не те число,
 * інтонацію. Досі це означало відкрити файл на диску редактором, тобто сидіти
 * за тим самим комп'ютером. Збережений текст лягає в той самий файл і
 * міряється тим самим чанкером, що й після моделі, — лічильники над текстом
 * оновлюються одразу.
 *
 * Правити можна лише, поки крок чекає «далі»: після нього текст уже пішов в
 * озвучку. Стан правки — у картці (`draft`), бо «далі» мусить знати, що є
 * незбережене.
 */
export function ScriptEditor({
  jobId,
  path,
  text,
  editable,
  draft,
  onDraft,
  actions,
}: {
  jobId: string;
  path: string;
  text: string;
  editable: boolean;
  /** `null` — не правимо, показуємо текст як є. */
  draft: string | null;
  onDraft: (next: string | null) => void;
  /** Ще кнопки в шапці тексту, поруч із «Правити». */
  actions?: ReactNode;
}) {
  const save = useEditScript(jobId);

  if (draft === null) {
    return (
      <div className="grid gap-1.5">
        <div className="flex items-center gap-1">
          <Label asChild>
            <span>Текст</span>
          </Label>
          <span className="ml-auto flex items-center gap-1">
            {actions}
            <CopyButton value={text} label="скопіювати сценарій" />
            {editable && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => {
                  save.reset();
                  onDraft(text.replace(/\n$/, ""));
                }}
              >
                <PencilIcon className="size-3" />
                Правити
              </Button>
            )}
          </span>
        </div>
        <pre className="bg-sunken max-h-96 overflow-auto rounded-md border p-3 text-xs whitespace-pre-wrap">
          <ScriptText text={text} />
        </pre>
      </div>
    );
  }

  // Довжина — як у чанкера: пара важить те, що прочитає голос.
  const lengths = blocksOf(draft).map((b) => SpeechPairs.spoken(b).length);
  const chars = lengths.reduce((n, l) => n + l, 0);
  const longest = Math.max(0, ...lengths);
  const faults = SpeechPairs.faults(draft);
  const changed = draft.trim() !== text.trim();

  const commit = () => {
    if (!changed || !draft.trim() || save.isPending) return;
    save.mutate({ text: draft, path }, { onSuccess: () => onDraft(null) });
  };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1">
          <Label asChild>
            <span>Текст</span>
          </Label>
          <InfoTip>
            <p>
              Рядок <code>{"<--->"}</code> ділить текст на блоки, блок стає актом відео. Блок, довший за{" "}
              {BLOCK_SPLIT_AT} символів, чанкер поділить навпіл — і акт уже не збігатиметься з блоком.
            </p>
            <p>
              Пара <code>{"{GPT-5.5|G P T five point five}"}</code>: голос читає праву половину, субтитри
              показують ліву. Символи рахуються за правою.
            </p>
            <p>
              Збережене лягає в той самий файл і міряється тим самим чанкером, що й після моделі. Модель при
              цьому не кличеться. Ctrl+S — зберегти.
            </p>
          </InfoTip>
        </span>
        <span className="text-muted-foreground ml-auto text-xs tabular-nums">
          {chars} симв. ≈ {fmt.clock(Math.round(chars / CHARS_PER_SEC))} · блоків: {lengths.length}
        </span>
      </div>

      <Textarea
        data-slot="script-editor"
        className="max-h-[70vh] min-h-112 resize-y p-3 font-mono text-xs leading-relaxed"
        value={draft}
        spellCheck={false}
        autoFocus
        onChange={(e) => onDraft(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
            e.preventDefault();
            commit();
          }
        }}
      />

      {faults.length > 0 && (
        <Note className="text-warning flex items-center gap-1 text-xs">
          пар, що не склались: {faults.length}
          <InfoTip>
            <p>
              Пара — <code>{"{як пишеться|як читається}"}</code>. Зайва дужка чи риска поїде в озвучку й у
              субтитри як є:
            </p>
            {faults.map((f, i) => (
              <p key={i}>«{f}»</p>
            ))}
          </InfoTip>
        </Note>
      )}

      {longest > BLOCK_SPLIT_AT && (
        <Note className="text-warning text-xs">
          найдовший блок — {longest} симв., чанкер поділить його навпіл
        </Note>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={!changed || !draft.trim() || save.isPending} onClick={commit}>
          {save.isPending ? "зберігаю й міряю…" : "Зберегти"}
        </Button>
        <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => onDraft(null)}>
          Скасувати
        </Button>
      </div>

      <ErrorNote error={save.error} />
    </div>
  );
}

/** Пари `{як пишеться|як читається}` — так, як їх побачить глядач; вимова — у підказці. */
function ScriptText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(SpeechPairs.pattern())) {
    parts.push(text.slice(last, m.index));
    parts.push(
      <span
        key={m.index}
        title={m[2]!.trim()}
        className="decoration-primary/60 underline decoration-dotted underline-offset-2"
      >
        {m[1]!.trim()}
      </span>,
    );
    last = m.index + m[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}
