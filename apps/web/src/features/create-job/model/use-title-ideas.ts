"use client";

import { useState } from "react";
import { create } from "zustand";
import type { ModelInfo, TitleIdea, TitleIdeas } from "@/shared/api";
import { defaultChoice, useDefaults } from "@/entities/settings";
import { useActiveChannel } from "@/entities/youtube";
import { useTitleIdeasRequest } from "../api/title-ideas";
import { draftTargetSec, useDraft } from "./draft-store";
import { useFullRefs } from "./full-refs";
import { titleMaterial } from "./title-material";

/**
 * Кнопка «10 назв» біля поля «Назва».
 *
 * З чого складати, вирішує форма, а не людина: текст озвучки принесли готовим —
 * з нього; є звіт дослідження — з нього (референси — додатком); є референси —
 * з них; нічого з того — гачковіші варіанти самої назви.
 *
 * Складаються лише кнопкою: покладений звіт сам нічого не запускає — людина
 * може ще дописати референси чи кут, а виклик моделі коштує.
 *
 * Назва приходить разом із кутом, і вибирають їх разом: назва — у поле, кут — в
 * «Опис». Сценарій пишеться з опису, і без цього він тримався б старого брифу,
 * а назва обіцяла б інше. Своє не губиться: «повернути свою» ставить назад і
 * назву, і опис — такими, якими вони були, коли складали.
 *
 * Тривалість іде разом із матеріалом: кути складаються під неї, а з
 * референсів модель ще й каже, чи вистачить їх на стільки хвилин без води.
 *
 * Не влаштовує список — його правлять словами, а не лише перескладають:
 * модель бачить показаний список і всі правки до нього.
 *
 * Останній список живе поза компонентом: сходити подивитись на тренди й
 * повернутись у форму — не привід платити за ті самі десять назв удруге. Він
 * лишається дійсним, доки не змінились референси, текст чи тривалість, а в
 * полях стоять або свої назва й опис, або запропоновані.
 */

type Made = {
  result: TitleIdeas;
  /** Назва й опис, які стояли у формі, коли складали. До них можна повернутись. */
  title: string;
  description: string;
  /** Референси, текст і тривалість — у момент складання. */
  material: string;
  /** Під скільки секунд складали. */
  targetSec: number;
  /**
   * Усе, що пропонували з цього матеріалу, разом із кутами. «Ще 10» передає
   * назви звідси, щоб не повторювалось; а вибране з попереднього десятка, що
   * стоїть у формі, не робить новий список застарілим.
   */
  pool: TitleIdea[];
  /**
   * Правки до списків із цього матеріалу, від давніших. Діють і далі — на «ще
   * 10» теж: друга правка уточнює першу, а не скасовує. Новий матеріал — нові
   * правки.
   */
  notes: string[];
};

/** Що складати: перші десять, ще десять чи список за правкою. */
type Run = { kind: "first" } | { kind: "more" } | { kind: "fix"; note: string };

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
  const [ask, setAsk] = useState<{ model: ModelInfo; run: Run } | null>(null);
  /** Останній запуск — «ще раз» після помилки повторює саме його, разом із правкою. */
  const [last, setLast] = useState<Run>({ kind: "first" });

  const { manual, description, refs, script, research, basis, key } = titleMaterial(draft);
  const targetSec = draftTargetSec(draft);
  const full = useFullRefs((s) => s.full);
  const material = JSON.stringify([key, targetSec, full]);
  const ideas = made?.pool ?? [];
  const fresh =
    made !== null &&
    made.material === material &&
    (draft.title === made.title || ideas.some((i) => i.title === draft.title)) &&
    (description === made.description || ideas.some((i) => i.angle && i.angle === description));

  const choice = draft.profiles.publish ?? defaultChoice(defaults, "publish");
  const model = defaults?.models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;

  const send = (run: Run, confirmPaid: boolean) => {
    // «Ще 10» і правка — з того самого, з чого складали перші: із своїх назви й
    // опису, а не з тієї пропозиції, яку людина встигла вибрати.
    const on = run.kind !== "first" && made && fresh ? made : null;
    const base = on ?? { title: draft.title, description };
    const pool = on?.pool ?? [];
    const notes = [...(on?.notes ?? []), ...(run.kind === "fix" ? [run.note] : [])];
    // Правка — до показаного списку: він іде моделі, а не в «не повторювати»,
    // щоб «третю залиш» лишило саме її.
    const previous = run.kind === "fix" && on ? on.result.ideas : [];
    setLast(run);
    setStartedAt(Date.now());
    request.mutate(
      {
        owner: channel?.id ?? null,
        title: base.title.trim(),
        description: base.description,
        refs,
        script,
        research,
        targetSec,
        full,
        provider: choice.provider,
        model: choice.model,
        confirmPaid,
        avoid: pool.filter((i) => !previous.some((p) => p.title === i.title)).map((i) => i.title),
        notes,
        previous,
      },
      {
        onSuccess: (result) =>
          keep({
            result,
            title: base.title,
            description: base.description,
            material,
            targetSec,
            pool: [...pool, ...result.ideas],
            notes,
          }),
      },
    );
  };

  /** Скласти. Платну модель — лише після «так». */
  const start = (run: Run) => {
    if (!basis || request.isPending) return;
    if (model?.confirm && !draft.confirmPaid) return setAsk({ model, run });
    send(run, draft.confirmPaid);
  };
  const run = () => start({ kind: "first" });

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
    /** Ще десять — не повторюючи запропонованого, з тими самими правками. */
    more: () => start({ kind: "more" }),
    /** Новий список за правкою до показаного. */
    fix: (note: string) => start({ kind: "fix", note }),
    retry: () => start(last),
    /** Правки, з якими складено показаний список. */
    notes: made && fresh ? made.notes : [],
    /** Далі — без правок; показаний список лишається. */
    clearNotes: () => made && keep({ ...made, notes: [] }),
    confirm: () => {
      if (!ask) return;
      // Згода та сама, що й при створенні задачі: модель одна — «Опис для YouTube».
      draft.patch({ confirmPaid: true });
      setAsk(null);
      send(ask.run, true);
    },
    cancel: () => setAsk(null),
    /** Вибрати пропозицію. Кута немає — опис лишається, як був. */
    pick: (idea: TitleIdea) =>
      place({ title: idea.title, description: idea.angle || draft.description }),
    /** Назад до своїх назви й опису. */
    restore: () => made && place({ title: made.title, description: made.description }),
  };
}
