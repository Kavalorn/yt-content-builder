"use client";

import { useState } from "react";
import type { ModelInfo, ProfilePreset, ProfilesPayload } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Button, Note } from "@/shared/ui";
import { PaidConfirm } from "./PaidConfirm";
import { fits } from "../model/fit";
import type { ProfileChoice } from "../api/hooks";

/**
 * Готові набори моделей — по одному натисканню на весь вибір.
 *
 * Вибір моделі — це чотири рішення, і сенс вони мають лише разом: сильна модель
 * на сцени й слабка на сценарій дає гірший результат, ніж рівна пара
 * посередині. А щоб порівняти два набори, перемикати їх треба цілком — інакше
 * порівнюються не набори, а те, що лишилось від попереднього.
 *
 * Набір, який зараз стоїть, підсвічений. Це не прикраса: після кількох прогонів
 * єдине питання до цієї панелі — «а на чому зараз?», і відповідь має бути
 * видно, не розгортаючи чотири рядки.
 *
 * Набір, у якому є модель, що потрібного не вміє, показаний недоступним із
 * причиною. Так само, як окрема модель у списку, — і тим самим правилом, бо
 * правило це одне.
 */

/** Чи стоїть зараз саме цей набір. Порівнюється весь вибір, а не його частина. */
const isOn = (preset: ProfilePreset, value: Record<string, ProfileChoice>): boolean =>
  Object.entries(preset.profiles).every(([key, want]) => {
    const has = value[key];
    return (
      has?.provider === want.provider && has.model === want.model && has.effort === want.effort
    );
  });

/**
 * Чому набір не годиться — перше знайдене заперечення.
 *
 * Перше, а не всі: у рядку кнопки поміщається одна причина, а решта з'явиться,
 * щойно цю виправлять.
 */
function unfit(preset: ProfilePreset, payload: ProfilesPayload): string | null {
  for (const [key, want] of Object.entries(preset.profiles)) {
    const model = payload.models.find((m) => m.provider === want.provider && m.id === want.model);
    if (!model) return `${payload.titles[key] ?? key}: моделі ${want.model} немає в каталозі`;

    const why = fits(model, payload.abilities[key] ?? "text");
    if (why) return `${payload.titles[key] ?? key}: ${why}`;

    const provider = payload.providers.find((p) => p.id === want.provider);
    if (provider && provider.needsKey && !provider.ready) return `${provider.title}: немає ключа`;
  }
  return null;
}

/** Платні моделі набору — про них питають один раз, а не по одній на кожен крок. */
const paidIn = (preset: ProfilePreset, payload: ProfilesPayload): ModelInfo[] => {
  const seen = new Map<string, ModelInfo>();
  for (const want of Object.values(preset.profiles)) {
    const model = payload.models.find((m) => m.provider === want.provider && m.id === want.model);
    if (model?.confirm) seen.set(`${model.provider}:${model.id}`, model);
  }
  return [...seen.values()];
};

export function PresetBar({
  payload,
  value,
  disabled,
  onApply,
}: {
  payload: ProfilesPayload;
  value: Record<string, ProfileChoice>;
  disabled?: boolean;
  onApply: (choices: Record<string, ProfileChoice>, confirmedPaid: boolean) => void;
}) {
  const [ask, setAsk] = useState<{ preset: ProfilePreset; model: ModelInfo } | null>(null);

  if (payload.presets.length === 0) return null;

  const apply = (preset: ProfilePreset, confirmed: boolean) => {
    const paid = paidIn(preset, payload);
    if (paid.length > 0 && !confirmed) {
      setAsk({ preset, model: paid[0]! });
      return;
    }
    onApply(preset.profiles, confirmed);
  };

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground w-28 shrink-0 text-xs">Набір</span>

        {payload.presets.map((preset) => {
          const on = isOn(preset, value);
          const why = unfit(preset, payload);

          return (
            <Button
              key={preset.id}
              variant={on ? "secondary" : "ghost"}
              size="sm"
              disabled={disabled || why !== null}
              title={why ?? preset.note ?? undefined}
              className={cn(on && "ring-primary/30 text-primary ring-1")}
              onClick={() => apply(preset, false)}
            >
              {preset.label}
            </Button>
          );
        })}
      </div>

      {/*
        * Пояснення до того набору, що стоїть. Показувати підписи до всіх чотирьох
        * означало б чотири рядки дрібного тексту, які читають один раз.
        */}
      {payload.presets.map((preset) =>
        isOn(preset, value) && preset.note ? (
          <Note key={preset.id} className="pl-[7.5rem] text-xs">
            {preset.note}
          </Note>
        ) : null,
      )}

      <PaidConfirm
        model={ask?.model ?? null}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          if (ask) apply(ask.preset, true);
          setAsk(null);
        }}
      />
    </div>
  );
}
