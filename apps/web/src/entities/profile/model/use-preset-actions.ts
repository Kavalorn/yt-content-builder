import { useEffect, useState } from "react";
import type { ProfilePreset } from "@/shared/api";
import { useDeletePreset, useSavePreset } from "../api/presets";
import type { Choices } from "./presets";

/**
 * Дії над наборами — з правом передумати.
 *
 * Кожна правка лишає по собі рядок «що сталось» і кілька секунд на
 * «Скасувати». Питати «точно прибрати?» перед кожною дією — це вчити людину
 * тиснути «так» не читаючи. Дати відкотити щойно зроблене захищає від тієї
 * самої помилки, тільки без щоденного питання.
 */

export type Notice = { text: string; undo?: () => void };

/** Скільки висить рядок «що сталось»: досить, щоб помітити й передумати. */
const NOTICE_MS = 8_000;

export type PresetDraft = { label: string; note: string | null; profiles: Choices };

export function usePresetActions() {
  const save = useSavePreset();
  const remove = useDeletePreset();
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  /**
   * Виконати дію й показати, що сталось.
   *
   * Відмову сервера видно через `error`, тож тут вона лише перетворюється на
   * `false`: той, хто кликав, лишає правку відкритою, щоб її можна було виправити.
   */
  const attempt = async (run: () => Promise<Notice>): Promise<boolean> => {
    try {
      setNotice(await run());
      return true;
    } catch {
      return false;
    }
  };

  /** Відкат — остання дія в ланцюжку: сам він уже не відкочується. */
  const undo = (run: () => Promise<unknown>) => () =>
    void attempt(async () => {
      await run();
      return { text: "Повернуто як було" };
    });

  const create = (draft: PresetDraft) =>
    attempt(async () => {
      const list = await save.mutateAsync(draft);
      // Новий набір стає в кінець списку — там його й шукати.
      const made = list.at(-1);
      return {
        text: `Набір «${draft.label}» заведено`,
        undo: made ? undo(() => remove.mutateAsync(made.id)) : undefined,
      };
    });

  const update = (preset: ProfilePreset, patch: Partial<PresetDraft>, text: string) =>
    attempt(async () => {
      await save.mutateAsync({ id: preset.id, ...patch });
      const before = { label: preset.label, note: preset.note, profiles: preset.profiles };
      return { text, undo: undo(() => save.mutateAsync({ id: preset.id, ...before })) };
    });

  /** Прибрати, запам'ятавши місце: «Скасувати» поверне набір туди ж, а не в кінець. */
  const drop = (preset: ProfilePreset, at: number) =>
    attempt(async () => {
      await remove.mutateAsync(preset.id);
      const back = { label: preset.label, note: preset.note, profiles: preset.profiles, at };
      return { text: `Набір «${preset.label}» прибрано`, undo: undo(() => save.mutateAsync(back)) };
    });

  return {
    notice,
    busy: save.isPending || remove.isPending,
    error: save.error ?? remove.error,
    create,
    update,
    drop,
    dismiss: () => setNotice(null),
    /** Забути відмову: закрита правка не має лишати по собі чужу помилку. */
    reset: () => {
      save.reset();
      remove.reset();
    },
  };
}
