import { Injectable } from "@nestjs/common";
import type { ThumbTemplate, ThumbTemplates } from "@ycb/contracts";
import { randomUUID } from "node:crypto";
import { SettingsService } from "../../settings/public-api";
import { ThumbTemplateRules } from "../domain/thumb-template";

/**
 * Шаблони мініатюри: рецепти кроку 7 і який із них беруть нові задачі.
 * Лежать у налаштуваннях списком — їх одиниці, і окрема таблиця нічого б не дала.
 */
@Injectable()
export class ThumbTemplateService {
  constructor(private readonly settings: SettingsService) {}

  state(): ThumbTemplates {
    const templates = this.list();
    const saved = this.settings.get(ThumbTemplateRules.DEFAULT_KEY);
    return {
      templates,
      // Шаблону за замовчуванням, якого вже немає, — наче й не обирали.
      defaultId: saved && templates.some((t) => t.id === saved) ? saved : null,
      claudeCheck: this.settings.flag("thumbClaudeCheck"),
    };
  }

  list(): ThumbTemplate[] {
    return ThumbTemplateRules.parse(this.settings.get(ThumbTemplateRules.KEY));
  }

  get(id: string | null | undefined): ThumbTemplate | null {
    return id ? (this.list().find((t) => t.id === id) ?? null) : null;
  }

  defaultId(): string | null {
    return this.state().defaultId;
  }

  claudeCheck(): boolean {
    return this.settings.flag("thumbClaudeCheck");
  }

  create(raw: unknown): ThumbTemplates {
    const template: ThumbTemplate = { ...ThumbTemplateRules.normalize(raw), id: randomUUID(), updatedAt: Date.now() };
    const list = [...this.list(), template];
    this.save(list);
    // Перший шаблон одразу стає типовим: інакше він лежав би без діла, поки не згадаєш.
    if (list.length === 1) this.settings.set(ThumbTemplateRules.DEFAULT_KEY, template.id);
    return this.state();
  }

  update(id: string, raw: unknown): ThumbTemplates {
    const list = this.list();
    const at = list.findIndex((t) => t.id === id);
    if (at < 0) throw new Error("немає такого шаблону");
    list[at] = { ...ThumbTemplateRules.normalize(raw), id, updatedAt: Date.now() };
    this.save(list);
    return this.state();
  }

  remove(id: string): ThumbTemplates {
    const list = this.list();
    if (!list.some((t) => t.id === id)) throw new Error("немає такого шаблону");
    this.save(list.filter((t) => t.id !== id));
    return this.state();
  }

  /** `null` — типового немає: задача без свого шаблону на кроці спитає. */
  configure(patch: { defaultId?: unknown; claudeCheck?: unknown }): ThumbTemplates {
    if (patch.defaultId !== undefined) {
      const id = typeof patch.defaultId === "string" && patch.defaultId ? patch.defaultId : null;
      if (id && !this.get(id)) throw new Error("немає такого шаблону");
      this.settings.set(ThumbTemplateRules.DEFAULT_KEY, id ?? "");
    }
    if (typeof patch.claudeCheck === "boolean") this.settings.setFlag("thumbClaudeCheck", patch.claudeCheck);
    return this.state();
  }

  private save(list: ThumbTemplate[]): void {
    this.settings.set(ThumbTemplateRules.KEY, ThumbTemplateRules.serialize(list));
  }
}
