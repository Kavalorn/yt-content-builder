import { Module } from "@nestjs/common";
import { SettingsService } from "./application/settings.service";
import { SettingsStore } from "./domain/ports/settings-store.port";
import { DrizzleSettingsStore } from "./infrastructure/persistence/drizzle-settings.store";

/** Контекст налаштувань: ключ-значення, яким користуються сусіди. */
@Module({
  providers: [{ provide: SettingsStore, useClass: DrizzleSettingsStore }, SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
