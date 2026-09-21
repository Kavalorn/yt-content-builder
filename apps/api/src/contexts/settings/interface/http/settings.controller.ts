import { Body, Controller, Get, Patch } from "@nestjs/common";
import { SettingsService } from "../../application/settings.service";
// Список задач, що стоять через ліміт моделі, належить контексту помічника.
import { waiting } from "../../../assistant/public-api";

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
}
