import { FLAG_KEYS, readFlag, writeFlag, type FlagName } from "../domain/flags";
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

  flag(name: FlagName): boolean {
    return readFlag(this.store.get(FLAG_KEYS[name]));
  }

  setFlag(name: FlagName, on: boolean): void {
    this.store.set(FLAG_KEYS[name], writeFlag(on));
  }

  get(key: string): string | null {
    return this.store.get(key);
  }

  set(key: string, value: string): void {
    this.store.set(key, value);
  }
}
