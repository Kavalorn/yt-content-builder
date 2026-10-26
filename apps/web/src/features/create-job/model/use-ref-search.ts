"use client";

import { useState } from "react";
import { create } from "zustand";
import { REFS_MAX, type FoundRef, type FoundRefs, type ModelInfo } from "@/shared/api";
import { standingPreset } from "@/entities/profile";
import { defaultChoice, useDefaults } from "@/entities/settings";
import { useActiveChannel } from "@/entities/youtube";
import { useRefSearchRequest } from "../api/ref-search";
import { draftTargetSec, useDraft } from "./draft-store";
import { titleMaterial } from "./title-material";

/**
 * Кнопка «знайти» біля поля «Референси».
 *
 * Модель іде в мережу від того, що вже у формі: субтитрів чужого відео, статті,
 * звіту, а немає нічого — від назви й опису. Приносить першоджерела й те, чого
 * бракує, кожне — з приміткою, що звідти взяти. У поле знайдене кладе людина:
 * усе разом або по одному. Модель — та, що стоїть на «Сценарії»: вона ж ці
 * сторінки потім читатиме.
 *
 * Останній список живе поза компонентом: збігати подивитись на сторінку й
 * повернутись — не привід шукати вдруге. Додане зі списку матеріалом не
 * вважається: інакше перше ж «додати» робило б список застарілим.
 */

type Found = { result: FoundRefs; material: string };

const useFound = create<{ found: Found | null; keep: (found: Found) => void }>()((set) => ({
  found: null,
  keep: (found) => set({ found }),
}));

/** Адреса з рядка «Референсів»: перше слово, якщо це посилання. */
const urlOf = (line: string) => line.trim().replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").split(/\s+/)[0] ?? "";

/** Та сама сторінка — той самий ключ, хоч з `www`, хоч з косою в кінці. */
const refKey = (url: string) => {
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, "").toLowerCase()}${u.pathname.replace(/\/+$/, "")}${u.search}`;
  } catch {
    return url.trim();
  }
};

const isLink = (url: string) => /^https?:\/\//i.test(url);

export type RefSearchState = ReturnType<typeof useRefSearch>;

export function useRefSearch() {
  const draft = useDraft();
  const { data: defaults } = useDefaults();
  const { channel } = useActiveChannel();
  const request = useRefSearchRequest();
  const { found, keep } = useFound();

  const [open, setOpenState] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  /** Платна модель чекає на «так» — і тоді ж піде запит. */
  const [ask, setAsk] = useState<ModelInfo | null>(null);

  const { manual, title, description, refs, research } = titleMaterial(draft);
  const targetSec = draftTargetSec(draft);
  const lines = refs.map(urlOf);
  const inRefs = new Set(lines.filter(isLink).map(refKey));
  const room = REFS_MAX - inRefs.size;

  // Знайдене, що вже в полі, — не новий матеріал, а відповідь на старий.
  const foundKeys = new Set(found?.result.found.map((f) => refKey(f.url)) ?? []);
  const own = refs.filter((line) => !foundKeys.has(refKey(urlOf(line))));
  const material = JSON.stringify([own, title, description, research ? `${research.name}:${research.text.length}` : ""]);
  const stale = found !== null && found.material !== material;

  const preset = standingPreset(defaults, draft.preset);
  const choice = draft.profiles.script ?? preset?.profiles.script ?? defaultChoice(defaults, "script");
  const model = defaults?.models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;

  /** Нема від чого шукати — або вже нема куди класти. */
  const blocked = manual
    ? "у ручному режимі референси не потрібні"
    : !title && !description && !research && refs.length === 0
      ? "додайте референс або напишіть назву"
      : room <= 0
        ? `уже ${REFS_MAX} посилань — більше на одне відео не можна`
        : null;

  const send = (confirmPaid: boolean) => {
    setStartedAt(Date.now());
    request.mutate(
      {
        owner: channel?.id ?? null,
        title,
        description,
        refs,
        research,
        targetSec,
        provider: choice.provider,
        model: choice.model,
        confirmPaid,
      },
      { onSuccess: (result) => keep({ result, material }) },
    );
  };

  const run = () => {
    if (blocked || request.isPending) return;
    if (model?.confirm && !draft.confirmPaid) return setAsk(model);
    send(draft.confirmPaid);
  };

  /** Рядки в кінець поля: адреса — і примітка, що звідти взяти. */
  const append = (items: FoundRef[]) => {
    const add = items.filter((f) => !inRefs.has(refKey(f.url))).slice(0, Math.max(0, room));
    if (add.length === 0) return;
    const next = add.map((f) => (f.note ? `${f.url} — ${f.note}` : f.url));
    draft.patch({ refs: [draft.refs.trimEnd(), ...next].filter(Boolean).join("\n") });
  };

  const list = found?.result.found ?? [];
  const left = list.filter((f) => !inRefs.has(refKey(f.url)));

  return {
    open,
    blocked,
    found,
    stale,
    busy: request.isPending,
    error: request.error,
    startedAt,
    ask,
    room,
    /** Ще не в полі — їх і додасть «додати всі». */
    left,
    added: (f: FoundRef) => inRefs.has(refKey(f.url)),
    /** Відкрили, а списку від цього матеріалу ще немає — шукаємо одразу. */
    setOpen: (next: boolean) => {
      if (!next && ask) return;
      setOpenState(next);
      if (next && (!found || stale) && !request.isPending) run();
    },
    run,
    add: (f: FoundRef) => append([f]),
    addAll: () => append(left),
    confirm: () => {
      // Згода та сама, що й при створенні задачі.
      draft.patch({ confirmPaid: true });
      setAsk(null);
      send(true);
    },
    cancel: () => setAsk(null),
  };
}
