import type { ProfilePreset } from "@ycb/contracts";
import {
  config,
  expandProfiles,
  PROFILE_KEYS,
  type ProfileKey,
  type ProfilePatch,
  type ProviderId,
} from "../../../platform/config";
import { settingsService, type SavedPreset } from "../../settings/public-api";

/**
 * Набори моделей: заведення, правка, прибирання.
 *
 * Набір — це чотири вибори, які мають сенс лише разом, і записаний дослід:
 * «на чому рахувати сцени й чим писати картку». Порівнювати два набори можна
 * тільки перемикаючи їх цілком, тому й зберігаються вони цілком, а
 * застосовуються — одним натисканням.
 *
 * Поки наборів жодного разу не правили, список береться з `config.json`. З
 * першої правки він живе в базі, і конфіг його більше не перекриває: інакше
 * прибраний набір воскресав би з кожним перезапуском.
 */

/** Набори з конфігу — у тому вигляді, у якому лежать у базі. */
const fromConfig = (): SavedPreset[] =>
  (config.assistant?.presets ?? []).map((preset) => ({
    id: preset.id,
    label: preset.label,
    note: preset.note ?? null,
    profiles: preset.profiles as Record<string, ProfilePatch>,
  }));

const saved = (): SavedPreset[] => settingsService.presets() ?? fromConfig();

/** Вибір із бази — у тип, який розуміє розгортання. Чужі провайдери відсіює перевірка на вході. */
const patchesOf = (preset: SavedPreset): Partial<Record<ProfileKey, ProfilePatch>> => {
  const out: Partial<Record<ProfileKey, ProfilePatch>> = {};
  for (const key of PROFILE_KEYS) {
    const choice = preset.profiles[key];
    if (!choice) continue;
    out[key] = {
      provider: choice.provider as ProviderId | undefined,
      model: choice.model,
      effort: choice.effort,
    };
  }
  return out;
};

/** Набори для панелі — розгорнуті до повного вибору на кожен вид. */
export function listPresets(): ProfilePreset[] {
  return saved().map((preset) => ({
    id: preset.id,
    label: preset.label,
    note: preset.note,
    profiles: expandProfiles(patchesOf(preset)),
  }));
}

export type PresetDraft = {
  label: string;
  note: string | null;
  /** Уже перевірений вибір: моделі існують і вміють потрібне. */
  profiles: Partial<Record<ProfileKey, ProfilePatch>>;
};

const LABEL_MAX = 40;
const NOTE_MAX = 300;

/** Назва й підпис набору. Повертає текст відмови або `null`. */
export function presetProblem(draft: { label?: unknown; note?: unknown }, partial = false): string | null {
  if (draft.label !== undefined || !partial) {
    const label = typeof draft.label === "string" ? draft.label.trim() : "";
    if (!label) return "у набору має бути назва";
    if (label.length > LABEL_MAX) return `назва набору — до ${LABEL_MAX} символів`;
  }
  if (draft.note !== undefined && draft.note !== null) {
    if (typeof draft.note !== "string") return "підпис має бути текстом";
    if (draft.note.length > NOTE_MAX) return `підпис — до ${NOTE_MAX} символів`;
  }
  return null;
}

/** Id нового набору: з назви, якщо вийде латиниця, інакше випадковий. */
function newId(label: string, taken: Set<string>): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || `preset-${crypto.randomUUID().slice(0, 8)}`;
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  return id;
}

const toSaved = (profiles: Partial<Record<ProfileKey, ProfilePatch>>): SavedPreset["profiles"] =>
  Object.fromEntries(
    Object.entries(profiles).map(([key, p]) => [
      key,
      { provider: p?.provider, model: p?.model, effort: p?.effort ?? null },
    ]),
  );

/**
 * Завести набір — у кінець списку або на вказане місце.
 *
 * Місце просить «Скасувати» після прибирання: повернутий набір має стати туди,
 * звідки його прибрали. Номер за межами списку означає «в кінець».
 */
export function createPreset(draft: PresetDraft, at?: number): ProfilePreset[] {
  const list = saved();
  const id = newId(draft.label, new Set(list.map((p) => p.id)));
  const made = { id, label: draft.label.trim(), note: draft.note?.trim() || null, profiles: toSaved(draft.profiles) };
  const where = at === undefined ? list.length : Math.min(Math.max(0, at), list.length);
  settingsService.setPresets([...list.slice(0, where), made, ...list.slice(where)]);
  return listPresets();
}

/**
 * Поправити набір. Чого в латці немає — лишається як було.
 *
 * Вибір моделей замінюється цілком, а не по видах: набір — це чотири рішення
 * разом, і половина старого поруч із половиною нового була б уже третім.
 */
export function updatePreset(
  id: string,
  patch: { label?: string; note?: string | null; profiles?: Partial<Record<ProfileKey, ProfilePatch>> },
): ProfilePreset[] | null {
  const list = saved();
  const at = list.findIndex((p) => p.id === id);
  if (at < 0) return null;

  const current = list[at]!;
  list[at] = {
    ...current,
    label: patch.label !== undefined ? patch.label.trim() : current.label,
    note: patch.note !== undefined ? patch.note?.trim() || null : current.note,
    profiles: patch.profiles ? toSaved(patch.profiles) : current.profiles,
  };
  settingsService.setPresets(list);
  return listPresets();
}

export function deletePreset(id: string): ProfilePreset[] | null {
  const list = saved();
  if (!list.some((p) => p.id === id)) return null;
  settingsService.setPresets(list.filter((p) => p.id !== id));
  return listPresets();
}
