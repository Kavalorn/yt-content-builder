import { Module } from "@nestjs/common";
import { SettingsService } from "./application/settings.service";
import { DrizzleSettingsStore } from "./infrastructure/persistence/drizzle-settings.store";
import { SETTINGS_STORE } from "./domain/ports/settings-store.port";

/**
 * Екземпляр поза Nest — для коду, що ще живе звичайними модулями без DI.
 * Провайдер віддає той самий екземпляр: дві служби над однією таблицею дали б лише плутанину.
 */
export const settingsService = new SettingsService(new DrizzleSettingsStore());

/** Контекст налаштувань: ключ-значення, яким користуються сусіди. */
@Module({
  providers: [
    { provide: SETTINGS_STORE, useClass: DrizzleSettingsStore },
    { provide: SettingsService, useValue: settingsService },
  ],
  exports: [SettingsService],
})
export class SettingsModule {}
