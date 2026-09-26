import { Injectable } from "@nestjs/common";
import type { ProfilePreset } from "@ycb/contracts";
import {
  config,
  expandProfiles,
  PROFILE_KEYS,
  type ProfileKey,
  type ProfilePatch,
  type ProviderId,
} from "../../../platform/config";
import { SettingsService, type SavedPreset } from "../../settings/public-api";

const LABEL_MAX = 40;
const NOTE_MAX = 300;

export type PresetDraft = {
  label: string;
  note: string | null;
  /** Уже перевірений вибір: моделі існують і вміють потрібне. */
  profiles: Partial<Record<ProfileKey, ProfilePatch>>;
};

export type PresetPatch = { label?: string; note?: string | null; profiles?: Partial<Record<ProfileKey, ProfilePatch>> };

/**
 * Набори моделей — чотири вибори, що мають сенс лише разом. До першої правки
 * список береться з конфігу, далі живе в базі: інакше прибраний набір
 * воскресав би з кожним перезапуском.
 */
@Injectable()
export class PresetsService {
  constructor(private readonly settings: SettingsService) {}

  list(): ProfilePreset[] {
    return this.saved().map((preset) => ({
      id: preset.id,
      label: preset.label,
      note: preset.note,
      profiles: expandProfiles(PresetsService.patchesOf(preset)),
    }));
  }

  /** Місце — для «Скасувати» після прибирання; за межами списку — у кінець. */
  create(draft: PresetDraft, at?: number): ProfilePreset[] {
    const list = this.saved();
    const id = PresetsService.newId(draft.label, new Set(list.map((p) => p.id)));
    const made = { id, label: draft.label.trim(), note: draft.note?.trim() || null, profiles: PresetsService.toSaved(draft.profiles) };
    const where = at === undefined ? list.length : Math.min(Math.max(0, at), list.length);
    this.settings.setPresets([...list.slice(0, where), made, ...list.slice(where)]);
    return this.list();
  }

  /** Вибір моделей замінюється цілком: половина старого поруч із половиною нового — уже третій набір. */
  update(id: string, patch: PresetPatch): ProfilePreset[] | null {
    const list = this.saved();
    const at = list.findIndex((p) => p.id === id);
    if (at < 0) return null;
    const current = list[at]!;
    list[at] = {
      ...current,
      label: patch.label !== undefined ? patch.label.trim() : current.label,
      note: patch.note !== undefined ? patch.note?.trim() || null : current.note,
      profiles: patch.profiles ? PresetsService.toSaved(patch.profiles) : current.profiles,
    };
    this.settings.setPresets(list);
    return this.list();
  }

  delete(id: string): ProfilePreset[] | null {
    const list = this.saved();
    if (!list.some((p) => p.id === id)) return null;
    this.settings.setPresets(list.filter((p) => p.id !== id));
    return this.list();
  }

  /** Текст відмови або `null`. */
  static problem(draft: { label?: unknown; note?: unknown }, partial = false): string | null {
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

  private saved(): SavedPreset[] {
    return this.settings.presets() ?? PresetsService.fromConfig();
  }

  private static fromConfig(): SavedPreset[] {
    return (config.assistant?.presets ?? []).map((preset) => ({
      id: preset.id,
      label: preset.label,
      note: preset.note ?? null,
      profiles: preset.profiles as Record<string, ProfilePatch>,
    }));
  }

  private static patchesOf(preset: SavedPreset): Partial<Record<ProfileKey, ProfilePatch>> {
    const out: Partial<Record<ProfileKey, ProfilePatch>> = {};
    for (const key of PROFILE_KEYS) {
      const choice = preset.profiles[key];
      if (choice) out[key] = { provider: choice.provider as ProviderId | undefined, model: choice.model, effort: choice.effort };
    }
    return out;
  }

  /** З назви, якщо вийде латиниця, інакше випадковий. */
  private static newId(label: string, taken: Set<string>): string {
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

  private static toSaved(profiles: Partial<Record<ProfileKey, ProfilePatch>>): SavedPreset["profiles"] {
    return Object.fromEntries(
      Object.entries(profiles).map(([key, p]) => [key, { provider: p?.provider, model: p?.model, effort: p?.effort ?? null }]),
    );
  }
}
