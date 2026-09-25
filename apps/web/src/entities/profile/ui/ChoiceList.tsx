"use client";

import { useState, type ReactNode } from "react";
import type { Ability, ProfilesPayload } from "@/shared/api";
import { Button } from "@/shared/ui";
import { ModelPicker } from "./ModelPicker";
import type { ProfileChoice } from "../api/hooks";
import { priceText } from "../model/price";

/**
 * Чотири рядки вибору — по одному на вид виклику.
 *
 * Той самий список і для вибору задачі, і для правки набору: набір — це ті самі
 * чотири вибори, лише записані під назвою, і правити їх іншим інструментом
 * означало б двічі вчитись одного.
 *
 * Розгорнутий список завжди один: вибір чіпають раз на відео, а чотири переліки
 * по чотири сотні рядків перетворили б сторінку на каталог.
 */
export function ChoiceList({
  payload,
  value,
  disabled,
  info,
  withEffort,
  onPick,
}: {
  payload: ProfilesPayload;
  value: Record<string, ProfileChoice>;
  disabled?: boolean;
  /** Пояснення за ⓘ біля підпису «Модель» — у різних місцях воно різне. */
  info?: ReactNode;
  /** Показувати глибину міркування (див. `ModelPicker`). */
  withEffort?: boolean;
  onPick: (key: string, choice: ProfileChoice) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <>
      {Object.keys(payload.profiles).map((key) => {
        const choice = value[key] ?? {
          provider: payload.profiles[key]?.provider ?? "anthropic",
          model: payload.profiles[key]?.model ?? "",
          effort: payload.profiles[key]?.effort ?? null,
        };
        const model =
          payload.models.find((m) => m.provider === choice.provider && m.id === choice.model) ??
          null;
        const provider = payload.providers.find((p) => p.id === choice.provider);
        const expanded = open === key;

        return (
          <div key={key} className="grid gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="w-28 shrink-0 text-sm">{payload.titles[key]}</span>

              {/* `line-clamp`, а не `truncate`: id моделі в OpenRouter буває довшим за
                  екран телефона, і рядок без переносу розсував би під себе колонку. */}
              <span className="text-muted-foreground line-clamp-1 min-w-0 flex-1 font-mono text-xs break-all">
                {provider?.title ?? choice.provider} · {choice.model}
                {/* Псевдонім розгорнутий — щоб було видно, яка саме модель за ним стоїть. */}
                {model?.resolved && model.resolved !== choice.model ? ` → ${model.resolved}` : ""}
                {/* Глибину показуємо лише там, де модель її приймає: у Haiku її немає. */}
                {choice.effort && model?.efforts?.length !== 0 ? ` · ${choice.effort}` : ""}
              </span>

              {model?.credits && (
                <span className="text-warning shrink-0 text-xs" title="Поза підпискою: списує usage credits">
                  credits
                </span>
              )}

              {model && (
                <span
                  className={`shrink-0 font-mono text-xs tabular-nums ${
                    model.free ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {priceText(model)}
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
                  info={info}
                  withEffort={withEffort}
                  onChange={(next) => onPick(key, next)}
                />
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
