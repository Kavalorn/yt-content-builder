import { Injectable } from "@nestjs/common";
import type { ThumbTemplate, ThumbTemplates } from "@ycb/contracts";
import { randomUUID } from "node:crypto";
import { ChannelCatalog } from "../../publishing/public-api";
import { SettingsService } from "../../settings/public-api";
import { ThumbTemplateRules } from "../domain/thumb-template";

/**
 * Шаблони мініатюри: рецепти кроку 7 і який із них беруть нові задачі.
 * Лежать у налаштуваннях списком — їх одиниці, і окрема таблиця нічого б не дала.
 *
 * Самі шаблони спільні на всі канали, а шаблон за замовчуванням — у кожного
 * каналу свій: у різних каналів різний вигляд мініатюр, і новий канал не має
 * мовчки малювати шаблоном сусіда. Каналу без свого — не обрано, крок спитає.
 */
@Injectable()
export class ThumbTemplateService {
  constructor(
    private readonly settings: SettingsService,
    private readonly channels: ChannelCatalog,
  ) {}

  state(): ThumbTemplates {
    const templates = this.list();
    const known = new Set(templates.map((t) => t.id));
    return {
      templates,
      // Шаблону за замовчуванням, якого вже немає, — наче й не обирали.
      defaults: Object.fromEntries(Object.entries(this.defaults()).filter(([, id]) => known.has(id))),
      claudeCheck: this.settings.flag("thumbClaudeCheck"),
    };
  }

  list(): ThumbTemplate[] {
    return ThumbTemplateRules.parse(this.settings.get(ThumbTemplateRules.KEY));
  }

  get(id: string | null | undefined): ThumbTemplate | null {
    return id ? (this.list().find((t) => t.id === id) ?? null) : null;
  }

  /** Шаблон за замовчуванням каналу задачі — або обраного, якщо задача без свого каналу. */
  defaultId(channel: string | null | undefined): string | null {
    return this.state().defaults[this.keyOf(channel)] ?? null;
  }

  claudeCheck(): boolean {
    return this.settings.flag("thumbClaudeCheck");
  }

  create(raw: unknown): ThumbTemplates {
    const template: ThumbTemplate = { ...ThumbTemplateRules.normalize(raw), id: randomUUID(), updatedAt: Date.now() };
    const list = [...this.list(), template];
    this.save(list);
    // Перший шаблон одразу стає типовим обраного каналу: інакше він лежав би без діла, поки не згадаєш.
    if (list.length === 1) this.setDefault(null, template.id);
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

  /**
   * `defaultId: null` — у каналу типового немає: задача без свого шаблону на кроці спитає.
   * Без `channel` — для обраного.
   */
  configure(patch: { channel?: unknown; defaultId?: unknown; claudeCheck?: unknown }): ThumbTemplates {
    if (patch.defaultId !== undefined) {
      const id = typeof patch.defaultId === "string" && patch.defaultId ? patch.defaultId : null;
      if (id && !this.get(id)) throw new Error("немає такого шаблону");
      const channel = typeof patch.channel === "string" && patch.channel ? patch.channel : null;
      if (channel && !this.channels.find(channel)) throw new Error("такого каналу немає серед підключених");
      this.setDefault(channel, id);
    }
    if (typeof patch.claudeCheck === "boolean") this.settings.setFlag("thumbClaudeCheck", patch.claudeCheck);
    return this.state();
  }

  private setDefault(channel: string | null, id: string | null): void {
    const defaults = this.defaults();
    const key = this.keyOf(channel);
    if (id) defaults[key] = id;
    else delete defaults[key];
    this.settings.set(ThumbTemplateRules.DEFAULTS_KEY, JSON.stringify(defaults));
  }

  /** `""` — каналів немає зовсім. */
  private keyOf(channel: string | null | undefined): string {
    return this.channels.orActive(channel) ?? "";
  }

  private defaults(): Record<string, string> {
    return ThumbTemplateRules.parseDefaults(this.settings.get(ThumbTemplateRules.DEFAULTS_KEY));
  }

  private save(list: ThumbTemplate[]): void {
    this.settings.set(ThumbTemplateRules.KEY, ThumbTemplateRules.serialize(list));
  }
}
