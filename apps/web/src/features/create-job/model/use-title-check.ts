"use client";

import { useState } from "react";
import { create } from "zustand";
import type { ModelInfo, TitleCheck } from "@/shared/api";
import { defaultChoice, useDefaults } from "@/entities/settings";
import { useTitleCheckRequest } from "../api/title-check";
import { draftTargetSec, useDraft } from "./draft-store";
import { useFullRefs } from "./full-refs";
import { titleMaterial } from "./title-material";

/**
 * Кнопка оцінки біля поля «Назва»: чи напишеться з матеріалу форми змістовний
 * сценарій під цю назву з цим кутом. Оцінка — від 1 до 10, з тим, що в
 * матеріалі є, чого бракує і як підсилити.
 *
 * Матеріал і модель — ті самі, що в «10 назв». Оцінка дійсна, доки не
 * змінились назва, кут, матеріал і довжина: інакше вона вже про інше відео, і
 * кнопка знову каже «оцінити». Остання оцінка живе поза компонентом — сходити в
 * тренди й повернутись не привід платити за неї вдруге.
 */

type Checked = { result: TitleCheck; key: string };

const useChecked = create<{ checked: Checked | null; keep: (checked: Checked) => void }>()((set) => ({
  checked: null,
  keep: (checked) => set({ checked }),
}));

export type TitleCheckState = ReturnType<typeof useTitleCheck>;

export function useTitleCheck() {
  const draft = useDraft();
  const { data: defaults } = useDefaults();
  const request = useTitleCheckRequest();
  const { checked, keep } = useChecked();

  const [open, setOpenState] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  /** Платна модель чекає на «так» — і тоді ж піде запит. */
  const [ask, setAsk] = useState<ModelInfo | null>(null);

  const material = titleMaterial(draft);
  const targetSec = draftTargetSec(draft);
  const full = useFullRefs((s) => s.full);
  const key = JSON.stringify([material.title, material.description, material.key, targetSec, full]);
  const fresh = checked !== null && checked.key === key;

  const choice = draft.profiles.publish ?? defaultChoice(defaults, "publish");
  const model = defaults?.models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;

  const send = (confirmPaid: boolean) => {
    setStartedAt(Date.now());
    request.mutate(
      {
        title: material.title,
        description: material.description,
        refs: material.refs,
        script: material.script,
        research: material.research,
        targetSec,
        full,
        provider: choice.provider,
        model: choice.model,
        confirmPaid,
      },
      { onSuccess: (result) => keep({ result, key }) },
    );
  };

  /** Оцінити те, що у формі зараз. Платну модель — лише після «так». */
  const run = () => {
    if (!material.title || request.isPending) return;
    if (model?.confirm && !draft.confirmPaid) return setAsk(model);
    send(draft.confirmPaid);
  };

  return {
    open,
    /** Без назви оцінювати нічого. */
    ready: material.title.length > 0,
    checked,
    fresh,
    busy: request.isPending,
    error: request.error,
    startedAt,
    ask,
    /** Відкрили — і оцінки того, що у формі, ще немає: оцінюємо одразу. */
    setOpen: (next: boolean) => {
      // Питання про платну модель відкривається поверх — картка під ним лишається.
      if (!next && ask) return;
      setOpenState(next);
      if (next && !fresh && !request.isPending) run();
    },
    run,
    confirm: () => {
      if (!ask) return;
      // Згода та сама, що й при створенні задачі: модель одна — «Опис для YouTube».
      draft.patch({ confirmPaid: true });
      setAsk(null);
      send(true);
    },
    cancel: () => setAsk(null),
  };
}
