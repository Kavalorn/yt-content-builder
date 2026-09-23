import { SettingsService } from "./application/settings.service";
import { DrizzleSettingsStore } from "./infrastructure/persistence/drizzle-settings.store";

export { SettingsService } from "./application/settings.service";
export type { FlagName } from "./domain/flags";
export type { SavedProfile } from "./domain/assistant-defaults";
export type { SavedChoice, SavedPreset } from "./domain/model-presets";
export type { SettingsStore } from "./domain/ports/settings-store.port";
export { SETTINGS_STORE } from "./domain/ports/settings-store.port";

/**
 * Єдиний вхід у контекст ззовні.
 *
 * Сусіди беруть звідси службу, а не її нутрощі: репозиторій, схема таблиці й
 * імена ключів лишаються приватними. Поки контекст один такий, це виглядає
 * надмірним — але саме через це правило контексти й не зростаються.
 *
 * Окремий екземпляр поза Nest потрібен тому, що частина коду конвеєра ще не
 * переїхала й живе звичайними модулями, без впровадження залежностей. Коли
 * переїде — лишиться тільки провайдер.
 */
export const settingsService = new SettingsService(new DrizzleSettingsStore());
