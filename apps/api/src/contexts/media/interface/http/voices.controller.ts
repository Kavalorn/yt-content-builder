import { All, Controller } from "@nestjs/common";
import { readdir } from "node:fs/promises";
import { ttsProject } from "../../../../platform/config";

/** Голоси — теки з еталонними записами в даних озвучки. Сервіс ще не запускався — порожній список. */
@Controller("api/voices")
export class VoicesController {
  @All()
  async list(): Promise<string[]> {
    try {
      const entries = await readdir(ttsProject.voices, { withFileTypes: true });
      return entries.filter((e) => e.isDirectory()).map((e) => e.name);
    } catch {
      return [];
    }
  }
}
