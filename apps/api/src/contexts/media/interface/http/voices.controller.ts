import { All, Controller } from "@nestjs/common";
import { readdir } from "node:fs/promises";
import { ttsProject } from "../../../../platform/config";

/**
 * Голоси, які вміє озвучка.
 *
 * Це список тек із еталонними записами в даних сервісу: форма створення
 * відео питає його, щоб не тримати ті самі імена в двох місцях. Порожній
 * список — не помилка: сервіс могли ще жодного разу не запустити.
 */
@Controller("api/voices")
export class VoicesController {
  @All()
  async list() {
    try {
      const names = await readdir(ttsProject.voices, { withFileTypes: true });
      return names.filter((e) => e.isDirectory()).map((e) => e.name);
    } catch {
      return [];
    }
  }
}
