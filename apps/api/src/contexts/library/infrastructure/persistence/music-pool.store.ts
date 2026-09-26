import { Injectable } from "@nestjs/common";
import { SettingsService } from "../../../settings/public-api";

const KEY = "music_pool";

/** Добірка підкладок — налаштування, а не каталог: треки живуть файлами, тут лише вибір. */
@Injectable()
export class MusicPoolStore {
  constructor(private readonly settings: SettingsService) {}

  read(): string[] {
    try {
      const parsed = JSON.parse(this.settings.get(KEY) ?? "[]") as unknown;
      return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === "string") : [];
    } catch {
      return [];
    }
  }

  write(paths: string[]): void {
    this.settings.set(KEY, JSON.stringify(paths));
  }
}
