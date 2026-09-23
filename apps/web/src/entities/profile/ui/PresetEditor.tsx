"use client";

import { useState, type KeyboardEvent } from "react";
import { Trash2Icon } from "lucide-react";
import type { ProfilePreset, ProfilesPayload } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Button, ErrorNote, Input } from "@/shared/ui";
import { ChoiceList } from "./ChoiceList";
import type { PresetDraft } from "../model/use-preset-actions";
import { diffOf, namesakeOf, twinOf, type Choices } from "../model/presets";

/**
 * Правка набору — на місці, тими самими рядками вибору.
 *
 * Не вікно: вікно приносило власну копію чотирьох вибирачів поверх тих, що вже
 * на екрані, і правило їх у відриві від усього. Тут панель на час правки сама
 * стає набором — рамка, назва замість кнопки й «Зберегти», — а після
 * повертається до свого вибору. Сам вибір задачі при цьому не змінюється.
 *
 * Два однакові набори — це один, названий двічі: у меню не видно, котрий з них
 * «зараз». Тому набір, що збігся б з іншим, не зберігається, а рядок унизу
 * каже, з котрим саме. Перейменувати наявний двійник можна: заборона — на
 * новий збіг, а не на старий.
 */
export function PresetEditor({
  payload,
  preset,
  start,
  busy,
  error,
  onSave,
  onDelete,
  onCancel,
}: {
  payload: ProfilesPayload;
  /** Набір, який правлять; `null` — новий. */
  preset: ProfilePreset | null;
  /** З чого починається вибір: сам набір або поточний вибір для нового. */
  start: Choices;
  busy: boolean;
  error: unknown;
  onSave: (draft: PresetDraft) => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(preset?.label ?? "");
  const [note, setNote] = useState(preset?.note ?? "");
  const [draft, setDraft] = useState<Choices>(start);

  const name = label.trim();
  const moved = preset ? diffOf(preset, draft).length > 0 : true;
  const twin = moved ? twinOf(payload.presets, draft, preset?.id) : null;
  const namesake = namesakeOf(payload.presets, name, preset?.id);
  const changed =
    !preset || name !== preset.label || (note.trim() || null) !== preset.note || moved;

  const problem = namesake
    ? `назва «${namesake.label}» вже зайнята`
    : twin
      ? `вибір збігається з «${twin.label}» — змініть хоча б один крок`
      : null;
  const ready = name !== "" && !problem && !busy;

  const submit = () => {
    if (!ready) return;
    // Нічого не змінили — «Зберегти» просто закриває, без запиту.
    if (!changed) return onCancel();
    onSave({ label: name, note: note.trim() || null, profiles: draft });
  };

  // Enter зберігає, Escape кидає правку — лише з полів назви й підпису: у пошуку
  // моделі Escape означає «очистити пошук», а не «викинути все зроблене».
  const onKeys = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    }
    if (event.key === "Escape" && !busy) {
      event.preventDefault();
      onCancel();
    }
  };

  return (
    <div className="border-primary/40 bg-sunken/40 -mx-3 grid gap-2 rounded-lg border px-3 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-28 shrink-0 text-sm">Набір</span>
        <Input
          autoFocus
          value={label}
          maxLength={40}
          disabled={busy}
          placeholder="Назва набору"
          aria-label="Назва набору"
          className="h-8 w-56"
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={onKeys}
        />
        <Input
          value={note}
          maxLength={300}
          disabled={busy}
          placeholder="Чим він особливий — необов'язково"
          aria-label="Підпис набору"
          className="h-8 min-w-48 flex-1 text-xs"
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={onKeys}
        />
      </div>

      <ChoiceList
        payload={payload}
        value={draft}
        disabled={busy}
        note="Платна модель у наборі нічого не коштує — спитаємо, коли набір застосують."
        onPick={(key, choice) => setDraft((prev) => ({ ...prev, [key]: choice }))}
      />

      <ErrorNote error={error} />

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {preset && (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            disabled={busy}
            onClick={onDelete}
          >
            <Trash2Icon />
            Прибрати набір
          </Button>
        )}

        <span className={cn("text-xs", problem ? "text-warning" : "text-muted-foreground")}>
          {problem ??
            (preset
              ? "Правите сам набір — вибір тут лишається як був."
              : "Новий набір — із поточного вибору.")}
        </span>

        <span className="ml-auto flex gap-2">
          <Button variant="ghost" size="sm" disabled={busy} onClick={onCancel}>
            Скасувати
          </Button>
          <Button size="sm" disabled={!ready} onClick={submit}>
            {busy ? "зберігаю…" : preset ? "Зберегти набір" : "Завести набір"}
          </Button>
        </span>
      </div>
    </div>
  );
}
