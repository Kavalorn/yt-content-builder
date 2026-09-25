import { Body, Controller, Get, Patch } from "@nestjs/common";
import { PROVIDER_IDS, type ProviderId } from "@ycb/contracts";
import { bad } from "../../../../platform/http/errors";
import { ModelCatalogService } from "../../application/catalog/model-catalog.service";
import { ModelLimitService } from "../../application/limits/model-limit.service";
import { AssistantPreferences } from "../../application/preferences/assistant-preferences";
import { ProviderKeysService } from "../../application/provider-keys/provider-keys.service";

type SettingsPatch = { autoResumeOnLimit?: unknown; logTalk?: unknown };
type ProviderKeyPatch = { provider?: unknown; key?: unknown; remove?: unknown };

/**
 * Налаштування помічника, що правляться з інтерфейсу. Разом із прапорцями
 * віддаємо задачі, що стоять через ліміт, і стан провайдерів — їх бачать на тому ж екрані.
 */
@Controller("api/settings")
export class AssistantSettingsController {
  constructor(
    private readonly preferences: AssistantPreferences,
    private readonly limits: ModelLimitService,
    private readonly catalog: ModelCatalogService,
    private readonly providerKeys: ProviderKeysService,
  ) {}

  @Get()
  read() {
    return this.view();
  }

  /** Форма надсилає лише змінене; чужі поля мовчки ігноруються. */
  @Patch()
  update(@Body() body: SettingsPatch) {
    if (typeof body?.autoResumeOnLimit === "boolean") this.preferences.setAutoResumeOnLimit(body.autoResumeOnLimit);
    if (typeof body?.logTalk === "boolean") this.preferences.setLogTalk(body.logTalk);
    return this.view();
  }

  /** Назад ключ не повертається ніколи: лише маска й те, що сказав провайдер. */
  @Patch("providers")
  async provider(@Body() body: ProviderKeyPatch) {
    const provider = AssistantSettingsController.providerOf(body?.provider);

    if (body?.remove === true) {
      this.providerKeys.remove(provider);
      return { ok: true, note: "ключ прибрано", ...this.view() };
    }

    if (typeof body?.key !== "string" || !body.key.trim()) throw bad("порожній ключ");
    const result = await this.providerKeys.save(provider, body.key);
    if (!result.saved) throw bad(result.note);
    return { ok: true, note: result.note, ...this.view() };
  }

  private view() {
    return {
      autoResumeOnLimit: this.preferences.autoResumeOnLimit(),
      logTalk: this.preferences.logTalk(),
      limited: this.limits.limitedJobs(),
      providers: this.catalog.providers(),
    };
  }

  private static providerOf(raw: unknown): ProviderId {
    if (!PROVIDER_IDS.includes(raw as ProviderId)) throw bad(`невідомий провайдер: ${String(raw)}`);
    if (raw === "anthropic") throw bad("Claude працює по підписці — ключ йому не потрібен");
    return raw as ProviderId;
  }
}
