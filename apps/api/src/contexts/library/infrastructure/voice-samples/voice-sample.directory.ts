import { Injectable } from "@nestjs/common";
import type { VoiceSample } from "@ycb/contracts";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { ttsProject } from "../../../../platform/config";

const ANCHOR = "anchor.wav";
const META = "anchor.json";

/**
 * Еталонні голоси каналу — ті самі, якими говорить локальна озвучка:
 * `<дані озвучки>/output/voices/<голос>/anchor.wav` і поруч `anchor.json` з
 * текстом запису. Моделі OpenRouter, що клонують голос, отримують обидва:
 * запис — звучання, текст — щоб не вгадувати, що в записі сказано.
 */
@Injectable()
export class VoiceSampleDirectory {
  async list(): Promise<VoiceSample[]> {
    const entries = await readdir(ttsProject.voices, { withFileTypes: true }).catch(() => []);
    const samples = await Promise.all(
      entries.filter((e) => e.isDirectory()).map((e) => this.read(e.name)),
    );
    return samples.filter((s): s is VoiceSample => s !== null).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Лише ім'я теки голосу: шлях із запиту до диска не доходить. */
  async resolve(name: string): Promise<VoiceSample> {
    const safe = /^[\w.-]+$/.test(name) && !name.startsWith(".");
    const sample = safe ? await this.read(name) : null;
    if (!sample) throw new Error(`немає еталонного голосу «${name}»`);
    return sample;
  }

  private async read(name: string): Promise<VoiceSample | null> {
    const dir = path.join(ttsProject.voices, name);
    const file = path.join(dir, ANCHOR);
    if (!(await stat(file).catch(() => null))?.isFile()) return null;

    const meta = await readFile(path.join(dir, META), "utf8")
      .then((raw) => JSON.parse(raw) as Record<string, unknown>)
      .catch(() => ({}) as Record<string, unknown>);
    return {
      name,
      path: file,
      text: typeof meta.ref_text === "string" ? meta.ref_text.trim() : "",
      durationSec: typeof meta.duration === "number" ? meta.duration : null,
      language: typeof meta.language === "string" ? meta.language : null,
    };
  }
}
