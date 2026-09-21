import { Module } from "@nestjs/common";
import { SettingsService } from "./application/settings.service";
import { DrizzleSettingsStore } from "./infrastructure/persistence/drizzle-settings.store";
import { SETTINGS_STORE } from "./domain/ports/settings-store.port";
import { SettingsController } from "./interface/http/settings.controller";
import { settingsService } from "./public-api";

/**
 * Контекст налаштувань.
 *
 * Служба береться та сама, що й у `public-api`: два екземпляри над однією
 * таблицею нічого не зламали б, але й користі не дали б, а плутанину — так.
 */
@Module({
  controllers: [SettingsController],
  providers: [
    { provide: SETTINGS_STORE, useClass: DrizzleSettingsStore },
    { provide: SettingsService, useValue: settingsService },
  ],
  exports: [SettingsService],
})
export class SettingsModule {}
