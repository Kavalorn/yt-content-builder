"use client";

import { useState } from "react";
import type { Ability, ModelInfo, ProfilesPayload } from "@/shared/api";
import { Button, Note } from "@/shared/ui";
import { ModelPicker } from "./ModelPicker";
import { PaidConfirm } from "./PaidConfirm";
import { PresetBar } from "./PresetBar";
import type { ProfileChoice } from "../api/hooks";

/**
 * Вибір моделі на кожен вид виклику.
 *
 * Одна й та сама панель у двох місцях: у формі створення вона править чернетку,
 * у картці задачі — саму задачу. Різниця між ними лише в тому, куди лягає
 * вибір, і саме тому це компонент, а не два схожі екрани.
 *
 * Розгорнутий список завжди один: вибір чіпають раз на відео, а чотири переліки
 * по чотири сотні рядків перетворили б сторінку на каталог.
 */
export function ProfileRows({
  payload,
  value,
  disabled,
  note,
  onChange,
  onPreset,
}: {
  payload: ProfilesPayload;
  value: Record<string, ProfileChoice>;
  disabled?: boolean;
  /** Рядок під розгорнутим вибором — у різних місцях він різний. */
  note?: string;
  onChange: (key: string, choice: ProfileChoice, confirmedPaid: boolean) => void;
  /**
   * Застосувати готовий набір — увесь вибір одним рухом.
   *
   * Необов'язковий: місце, яке не вміє записати чотири види одразу, просто не
   * показує панель наборів. Краще без неї, ніж кнопка, яка перемикає половину.
   */
  onPreset?: (choices: Record<string, ProfileChoice>, confirmedPaid: boolean) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [ask, setAsk] = useState<{ key: string; choice: ProfileChoice; model: ModelInfo } | null>(
    null,
  );

  const modelOf = (choice: ProfileChoice) =>
    payload.models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;

  const apply = (key: string, choice: ProfileChoice, confirmed: boolean) => {
    const model = modelOf(choice);
    if (model?.confirm && !confirmed) {
      setAsk({ key, choice, model });
      return;
    }
    onChange(key, choice, confirmed);
  };

  return (
    <div className="grid gap-2">
      {onPreset && (
        <PresetBar payload={payload} value={value} disabled={disabled} onApply={onPreset} />
      )}

      {Object.keys(payload.profiles).map((key) => {
        const choice = value[key] ?? {
          provider: payload.profiles[key]?.provider ?? "anthropic",
          model: payload.profiles[key]?.model ?? "",
          effort: payload.profiles[key]?.effort ?? null,
        };
        const model = modelOf(choice);
        const provider = payload.providers.find((p) => p.id === choice.provider);
        const expanded = open === key;

        return (
          <div key={key} className="grid gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="w-28 shrink-0 text-sm">{payload.titles[key]}</span>

              <span className="text-muted-foreground min-w-0 flex-1 truncate font-mono text-xs">
                {provider?.title ?? choice.provider} · {choice.model}
                {choice.effort ? ` · ${choice.effort}` : ""}
              </span>

              {model && (
                <span
                  className={`shrink-0 font-mono text-xs tabular-nums ${
                    model.free ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {model.free ? "безкоштовно" : `$${model.price.input} / $${model.price.output}`}
                </span>
              )}

              <Button
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={() => setOpen(expanded ? null : key)}
              >
                {expanded ? "сховати" : "змінити"}
              </Button>
            </div>

            {expanded && (
              <div className="bg-sunken grid gap-3 rounded-md border p-3">
                <ModelPicker
                  value={choice}
                  ability={(payload.abilities[key] ?? "text") as Ability}
                  models={payload.models}
                  providers={payload.providers}
                  efforts={payload.efforts}
                  pricedAt={payload.pricedAt}
                  disabled={disabled}
                  onChange={(next) => apply(key, next, false)}
                />
                {note && <Note className="text-xs">{note}</Note>}
              </div>
            )}
          </div>
        );
      })}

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
