"use client";

import { useState, type ReactElement } from "react";
import type { ModelInfo } from "@/shared/api";
import { Popover, PopoverAnchor, PopoverContent } from "@/shared/ui";
import { cn } from "@/shared/lib";
import { useSaveSummaryModel } from "@/entities/news";
import { PaidConfirm, type ProfileChoice } from "@/entities/profile";
import { useDefaults } from "@/entities/settings";
import type { StorySummaryState } from "../model/use-story-summary";
import { useWide } from "../model/use-wide";
import { SummaryCard } from "./SummaryCard";

/**
 * Картка змісту біля новини — поверх сторінки, а не всередині стрічки.
 *
 * Раніше зміст розгортався під новиною й розсував список: у вузькій колонці
 * п'ять рядків змісту перетворювали верхівку на простирадло, а в таблиці —
 * рвали її рядком на всю ширину. Тепер стрічка не рухається зовсім: картка
 * виїжджає вбік від новини (на вузькому екрані — під неї) і зникає кліком
 * повз. Відкрили сусідню — ця закрилась.
 *
 * `children` — сама новина: до неї картка й прив'язана. Кнопка всередині
 * новини (`SummaryTrigger`) її відкриває.
 */
export function SummaryPreview({
  state,
  side,
  children,
}: {
  state: StorySummaryState;
  /** Куди виїжджати на широкому екрані: убік від колонки, де стоїть новина. */
  side: "left" | "right";
  children: ReactElement;
}) {
  const wide = useWide();
  const [ask, setAsk] = useState<{ choice: ProfileChoice; model: ModelInfo } | null>(null);
  const save = useSaveSummaryModel();
  // Каталог потрібен лише тоді, коли в картці вибирають модель.
  const { data: catalog } = useDefaults({ enabled: state.open && state.view === "model" });

  const pick = (choice: ProfileChoice, confirmed: boolean) => {
    const model =
      catalog?.models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;
    if (model?.confirm && !confirmed) {
      setAsk({ choice, model });
      return;
    }
    save.mutate(
      { provider: choice.provider, model: choice.model, confirmPaid: confirmed || undefined },
      { onSuccess: () => state.setView("summary") },
    );
  };

  return (
    <Popover
      open={state.open}
      onOpenChange={(next) => {
        // Питання про платну модель відкривається поверх — картка під ним лишається.
        if (!next && ask) return;
        state.setOpen(next);
      }}
    >
      <PopoverAnchor asChild>{children}</PopoverAnchor>

      <PopoverContent
        side={wide ? side : "bottom"}
        align="start"
        sideOffset={8}
        aria-label="короткий зміст"
        // Фокус лишається на кнопці: інакше він стрибав би на перше посилання в картці.
        onOpenAutoFocus={(e) => e.preventDefault()}
        className={cn(
          "grid max-h-[min(75vh,36rem)] content-start gap-3 overflow-y-auto p-4",
          "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2",
          state.view === "model" ? "w-[min(92vw,34rem)]" : "w-[min(92vw,24rem)]",
        )}
      >
        <SummaryCard
          state={state}
          saving={save.isPending}
          saveError={save.error}
          onPick={(choice) => pick(choice, false)}
        />
      </PopoverContent>

      <PaidConfirm
        model={ask?.model ?? null}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          if (ask) pick(ask.choice, true);
          setAsk(null);
        }}
      />
    </Popover>
  );
}
