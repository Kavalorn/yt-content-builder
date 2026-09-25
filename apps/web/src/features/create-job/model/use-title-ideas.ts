"use client";

import { useState } from "react";
import { create } from "zustand";
import type { ModelInfo, TitleIdea, TitleIdeas, TitleIdeasBasis } from "@/shared/api";
import { defaultChoice, useDefaults } from "@/entities/settings";
import { useActiveChannel } from "@/entities/youtube";
import { useTitleIdeasRequest } from "../api/title-ideas";
import { useDraft } from "./draft-store";

/**
 * Кнопка «10 назв» біля поля «Назва».
 *
 * З чого складати, вирішує форма, а не людина: є референси — з них; текст
 * озвучки принесли готовим — з нього; нічого з того — гачковіші варіанти самої
 * назви.
 *
 * Назва приходить разом із кутом, і вибирають їх разом: назва — у поле, кут — в
 * «Опис». Сценарій пишеться з опису, і без цього він тримався б старого брифу,
 * а назва обіцяла б інше. Своє не губиться: «повернути свою» ставить назад і
 * назву, і опис — такими, якими вони були, коли складали.
 *
 * Останній список живе поза компонентом: сходити подивитись на тренди й
 * повернутись у форму — не привід платити за ті самі десять назв удруге. Він
 * лишається дійсним, доки не змінились референси чи текст, а в полях стоять
 * або свої назва й опис, або запропоновані.
 */

type Made = {
  result: TitleIdeas;
  /** Назва й опис, які стояли у формі, коли складали. До них можна повернутись. */
  title: string;
  description: string;
  /** Референси й текст — у момент складання. */
  material: string;
  /**
   * Усе, що пропонували з цього матеріалу, разом із кутами. «Ще 10» передає
   * назви звідси, щоб не повторювалось; а вибране з попереднього десятка, що
   * стоїть у формі, не робить новий список застарілим.
   */
  pool: TitleIdea[];
};

const useMade = create<{ made: Made | null; keep: (made: Made) => void }>()((set) => ({
  made: null,
  keep: (made) => set({ made }),
}));

export type TitleIdeasState = ReturnType<typeof useTitleIdeas>;

/** Чи стоїть в «Опис» кут однієї із запропонованих назв — щоб поле це казало. */
export function useAngleInDescription(): boolean {
  const made = useMade((s) => s.made);
  const description = useDraft((s) => s.description.trim());
  return description.length > 0 && Boolean(made?.pool.some((i) => i.angle === description));
}

export function useTitleIdeas() {
  const draft = useDraft();
  const { data: defaults } = useDefaults();
  const { channel } = useActiveChannel();
  const request = useTitleIdeasRequest();
  const { made, keep } = useMade();

  const [open, setOpenState] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  /** Платна модель чекає на «так» — і тоді ж піде запит. */
  const [ask, setAsk] = useState<{ model: ModelInfo; again: boolean } | null>(null);

  const manual = draft.scriptMode === "manual";
  const title = draft.title.trim();
  const description = manual ? "" : draft.description.trim();
  const refs = manual ? [] : draft.refs.split("\n").filter((line) => line.trim());
  const script = manual ? draft.scriptText.trim() : "";

  const basis: TitleIdeasBasis | null = script
    ? "script"
    : refs.length > 0
      ? "refs"
      : title || description
        ? "title"
        : null;

  const material = JSON.stringify([refs, script]);
  const ideas = made?.pool ?? [];
  const fresh =
    made !== null &&
    made.material === material &&
    (draft.title === made.title || ideas.some((i) => i.title === draft.title)) &&
    (description === made.description || ideas.some((i) => i.angle && i.angle === description));

  const choice = draft.profiles.publish ?? defaultChoice(defaults, "publish");
  const model = defaults?.models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;

  const send = (again: boolean, confirmPaid: boolean) => {
    // «Ще 10» — з того самого, з чого складали перші: із своїх назви й опису, а
    // не з тієї пропозиції, яку людина встигла вибрати.
    const base = again && made && fresh ? made : { title: draft.title, description };
    const pool = again && made && fresh ? made.pool : [];
    setStartedAt(Date.now());
    request.mutate(
      {
        owner: channel?.id ?? null,
        title: base.title.trim(),
        description: base.description,
        refs,
        script,
        provider: choice.provider,
        model: choice.model,
        confirmPaid,
        avoid: pool.map((i) => i.title),
      },
      {
        onSuccess: (result) =>
          keep({
            result,
            title: base.title,
            description: base.description,
            material,
            pool: [...pool, ...result.ideas],
          }),
      },
    );
  };

  /** Скласти: `again` — «ще 10», інакше перші. Платну модель — лише після «так». */
  const run = (again = false) => {
    if (!basis || request.isPending) return;
    if (model?.confirm && !draft.confirmPaid) return setAsk({ model, again });
    send(again, draft.confirmPaid);
  };

  /** Покласти у форму: назву — в поле, кут — в «Опис» (у ручному режимі опису немає). */
  const place = (next: { title: string; description: string }) => {
    draft.patch(manual ? { title: next.title } : next);
    setOpenState(false);
  };

  return {
    open,
    basis,
    /** Готовий список — і чи він ще про те, що у формі. */
    made,
    fresh,
    /** Чи ляже кут в «Опис»: у ручному режимі опис не потрібен. */
    angles: !manual,
    busy: request.isPending,
    error: request.error,
    startedAt,
    ask: ask?.model ?? null,
    modelTitle: model?.title ?? choice.model,
    /** Відкрили — і списку, що пасує формі, ще немає: складаємо одразу. */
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
      send(ask.again, true);
    },
    cancel: () => setAsk(null),
    /** Вибрати пропозицію. Кута немає — опис лишається, як був. */
    pick: (idea: TitleIdea) =>
      place({ title: idea.title, description: idea.angle || draft.description }),
    /** Назад до своїх назви й опису. */
    restore: () => made && place({ title: made.title, description: made.description }),
  };
}
