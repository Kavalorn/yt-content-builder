import { FLAG_KEYS, readFlag, writeFlag, type FlagName } from "../domain/flags";
import {
  ASSISTANT_DEFAULTS_KEY,
  readDefaults,
  writeDefaults,
  type SavedProfile,
} from "../domain/assistant-defaults";
import {
  MODEL_PRESETS_KEY,
  readPresets,
  writePresets,
  type SavedPreset,
} from "../domain/model-presets";
import type { SettingsStore } from "../domain/ports/settings-store.port";

/**
 * Наскрізні налаштування.
 *
 * Два рівні читання, і різниця між ними суттєва. `flag`/`setFlag` — про
 * прапорці, які належать цьому контексту: він знає їхні імена й формат.
 * `get`/`set` — сирий доступ для сусідів: контекст публікації тримає тут
 * токени каналу, помічник — мітку про засіяні джерела. Знати, що в тих
 * значеннях, цьому контексту не треба, а мати одне місце запису — треба.
 */
export class SettingsService {
  constructor(private readonly store: SettingsStore) {}

  /** `fallback` — значення, поки прапорця ще ніхто не чіпав. */
  flag(name: FlagName, fallback = false): boolean {
    return readFlag(this.store.get(FLAG_KEYS[name]), fallback);
  }

  setFlag(name: FlagName, on: boolean): void {
    this.store.set(FLAG_KEYS[name], writeFlag(on));
  }

  /** Типовий вибір моделі на кожен вид виклику; порожньо — як у конфігу. */
  assistantDefaults(): Record<string, SavedProfile> {
    return readDefaults(this.store.get(ASSISTANT_DEFAULTS_KEY));
  }

  /**
   * Дописати вибір. Види виклику, яких у латці немає, лишаються як були —
   * панель надсилає те, що змінили, а не весь набір.
   */
  setAssistantDefaults(patch: Record<string, SavedProfile>): Record<string, SavedProfile> {
    const next = { ...this.assistantDefaults(), ...patch };
    this.store.set(ASSISTANT_DEFAULTS_KEY, writeDefaults(next));
    return next;
  }

  /** Повернутись до того, що в конфігу. */
  resetAssistantDefaults(): void {
    this.store.set(ASSISTANT_DEFAULTS_KEY, writeDefaults({}));
  }

  /** Набори моделей. `null` — їх ще не правили, і список береться з конфігу. */
  presets(): SavedPreset[] | null {
    return readPresets(this.store.get(MODEL_PRESETS_KEY));
  }

  /** Записати набори цілком — у тому порядку, у якому їх показує панель. */
  setPresets(list: SavedPreset[]): void {
    this.store.set(MODEL_PRESETS_KEY, writePresets(list));
  }

  get(key: string): string | null {
    return this.store.get(key);
  }

  set(key: string, value: string): void {
    this.store.set(key, value);
  }
}
