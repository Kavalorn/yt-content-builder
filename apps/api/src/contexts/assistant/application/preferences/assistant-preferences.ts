import { Injectable } from "@nestjs/common";
import { SettingsService } from "../../../settings/public-api";

/** Прапорці помічника, що правляться з панелі. Читаються щоразу: їх вмикають посеред прогону. */
@Injectable()
export class AssistantPreferences {
  constructor(private readonly settings: SettingsService) {}

  /** Писати в журнал те, що модель проговорює по ходу. */
  logTalk(): boolean {
    return this.settings.flag("logTalk");
  }

  setLogTalk(on: boolean): void {
    this.settings.setFlag("logTalk", on);
  }

  autoResumeOnLimit(): boolean {
    return this.settings.flag("autoResumeOnLimit");
  }

  setAutoResumeOnLimit(on: boolean): void {
    this.settings.setFlag("autoResumeOnLimit", on);
  }

  claudeAutoUpdate(): boolean {
    return this.settings.flag("claudeAutoUpdate", true);
  }

  setClaudeAutoUpdate(on: boolean): void {
    this.settings.setFlag("claudeAutoUpdate", on);
  }
}
