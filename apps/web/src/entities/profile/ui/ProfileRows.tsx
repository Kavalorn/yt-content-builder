"use client";

import { useState, type ReactNode } from "react";
import type { ModelInfo, ProfilePreset, ProfilesPayload } from "@/shared/api";
import { ErrorNote } from "@/shared/ui";
import { ChoiceList } from "./ChoiceList";
import { PaidConfirm } from "./PaidConfirm";
import { PresetEditor } from "./PresetEditor";
import { PresetLine } from "./PresetLine";
import type { ProfileChoice } from "../api/hooks";
import type { Choices } from "../model/presets";
import { usePresetActions } from "../model/use-preset-actions";

/**
 * Вибір моделі на кожен вид виклику — разом із наборами.
 *
 * Одна й та сама панель у трьох місцях: у формі створення вона править
 * чернетку, у картці задачі — саму задачу, у налаштуваннях — типовий вибір.
 * Різниця лише в тому, куди лягає вибір, і саме тому це компонент, а не три
 * схожі екрани.
 *
 * Набори живуть тут же, а не на окремій сторінці: їх обирають, заводять і
 * правлять там, де й підбирають моделі. Правка набору займає цю ж панель на
 * час правки — з тими самими рядками, — і вибору, що в ній стояв, не чіпає.
 */
export function ProfileRows({
  payload,
  value,
  disabled,
  info,
  withEffort,
  onChange,
  onPreset,
}: {
  payload: ProfilesPayload;
  value: Record<string, ProfileChoice>;
  disabled?: boolean;
  /** Пояснення за ⓘ біля підпису «Модель» — у різних місцях воно різне. */
  info?: ReactNode;
  /** Показувати глибину міркування (див. `ModelPicker`). */
  withEffort?: boolean;
  onChange: (key: string, choice: ProfileChoice, confirmedPaid: boolean) => void;
  /**
   * Застосувати готовий набір — увесь вибір одним рухом.
   *
   * Необов'язковий: місце, яке не вміє записати чотири види одразу, просто не
   * показує наборів. Краще без них, ніж кнопка, яка перемикає половину.
   * Сам набір — для місць, які пам'ятають, на якому наборі зупинились.
   */
  onPreset?: (
    choices: Record<string, ProfileChoice>,
    confirmedPaid: boolean,
    preset: ProfilePreset,
  ) => void;
}) {
  const [ask, setAsk] = useState<{ key: string; choice: ProfileChoice; model: ModelInfo } | null>(
    null,
  );
  const [editing, setEditing] = useState<{ preset: ProfilePreset | null; start: Choices } | null>(
    null,
  );
  const presets = usePresetActions();

  const apply = (key: string, choice: ProfileChoice, confirmed: boolean) => {
    const model =
      payload.models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;
    if (model?.confirm && !confirmed) {
      setAsk({ key, choice, model });
      return;
    }
    onChange(key, choice, confirmed);
  };

  if (editing) {
    const { preset } = editing;
    const close = () => {
      presets.reset();
      setEditing(null);
    };
    const closeIf = (done: Promise<boolean>) =>
      void done.then((ok) => {
        if (ok) setEditing(null);
      });

    return (
      <PresetEditor
        key={preset?.id ?? "new"}
        payload={payload}
        preset={preset}
        start={editing.start}
        busy={presets.busy}
        error={presets.error}
        onCancel={close}
        onSave={(draft) =>
          closeIf(
            preset
              ? presets.update(preset, draft, `Набір «${draft.label}» збережено`)
              : presets.create(draft),
          )
        }
        onDelete={() => {
          if (!preset) return;
          const at = payload.presets.findIndex((p) => p.id === preset.id);
          closeIf(presets.drop(preset, Math.max(0, at)));
        }}
      />
    );
  }

  return (
    <div className="grid gap-2">
      {onPreset && (
        <PresetLine
          payload={payload}
          value={value}
          disabled={disabled || presets.busy}
          notice={presets.notice}
          onApply={(preset, confirmed) => {
            presets.dismiss();
            onPreset(preset.profiles, confirmed, preset);
          }}
          onEdit={(preset) => {
            presets.dismiss();
            presets.reset();
            // Новий набір починається з того, що вже підібрано: саме так набори
            // й з'являються — спершу підбирають, потім хочуть повторити.
            setEditing({ preset, start: { ...(preset?.profiles ?? value) } });
          }}
          onRewrite={(preset) =>
            void presets.update(preset, { profiles: value }, `Зміни записано в «${preset.label}»`)
          }
        />
      )}

      <ErrorNote error={presets.error} />

      <ChoiceList
        payload={payload}
        value={value}
        disabled={disabled}
        info={info}
        withEffort={withEffort}
        onPick={(key, choice) => apply(key, choice, false)}
      />

      <PaidConfirm
        model={ask?.model ?? null}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          if (ask) apply(ask.key, ask.choice, true);
          setAsk(null);
        }}
      />
    </div>
  );
}
