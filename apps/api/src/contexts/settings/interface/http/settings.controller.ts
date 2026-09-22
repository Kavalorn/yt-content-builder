import { Body, Controller, Get, Patch } from "@nestjs/common";
import { SettingsService } from "../../application/settings.service";
// Список задач, що стоять через ліміт моделі, належить контексту помічника.
import {
  dropProviderKey,
  providers,
  saveProviderKey,
  waiting,
} from "../../../assistant/public-api";
import { PROVIDER_IDS, type ProviderId } from "@ycb/contracts";
import { bad } from "../../../../platform/http/errors";

/**
 * Наскрізні налаштування — те, що правиться з інтерфейсу, а не в конфігу.
 *
 * Разом зі значенням віддаємо список задач, які саме зараз стоять через
 * ліміт: галочка без цього списку — обіцянка, яку нічим перевірити.
 */
@Controller("api/settings")
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  private view() {
    return {
      autoResumeOnLimit: this.settings.flag("autoResumeOnLimit"),
      logTalk: this.settings.flag("logTalk"),
      limited: waiting(),
      // Стан провайдерів — тут же: ключ заводять на цьому ж екрані, і бачити
      // результат треба одразу, без окремого запиту.
      providers: providers(),
    };
  }

  @Get()
  read() {
    return this.view();
  }

  @Patch()
  update(@Body() body: { autoResumeOnLimit?: unknown; logTalk?: unknown }) {
    // Чужі поля мовчки ігноруються: форма надсилає те, що змінила, а не весь
    // знімок, і вимагати від неї повний набір не варто.
    if (typeof body?.autoResumeOnLimit === "boolean") {
      this.settings.setFlag("autoResumeOnLimit", body.autoResumeOnLimit);
    }
    if (typeof body?.logTalk === "boolean") this.settings.setFlag("logTalk", body.logTalk);
    return this.view();
  }

  /**
   * Ключ провайдера: завести або прибрати.
   *
   * Перед записом ключ перевіряється в самого провайдера — інакше про зайвий
   * пробіл у ньому можна було б дізнатись аж на кроці сцен, через годину.
   * Назад ключ не повертається ніколи: у відповіді тільки маска й те, що сказав
   * провайдер.
   */
  @Patch("providers")
  async provider(@Body() body: { provider?: unknown; key?: unknown; remove?: unknown }) {
    const id = body?.provider;
    if (!PROVIDER_IDS.includes(id as ProviderId)) {
      throw bad(`невідомий провайдер: ${String(id)}`);
    }
    const provider = id as ProviderId;
    if (provider === "anthropic") {
      throw bad("Claude працює по підписці — ключ йому не потрібен");
    }

    if (body?.remove === true) {
      dropProviderKey(provider);
      return { ok: true, note: "ключ прибрано", ...this.view() };
    }

    if (typeof body?.key !== "string" || !body.key.trim()) throw bad("порожній ключ");

    const result = await saveProviderKey(provider, body.key);
    if (!result.saved) throw bad(result.note);
    return { ok: true, note: result.note, ...this.view() };
  }
}
