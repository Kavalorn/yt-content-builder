import { Injectable } from "@nestjs/common";
import type { VoiceSample } from "@ycb/contracts";
import { readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { ttsProject } from "../../../../platform/config";
import { VoiceAnchorRules } from "../../domain/voice-anchor";

const ANCHOR = "anchor.wav";
const META = "anchor.json";

/** Еталон разом із тим, звідки він узявся: доданий на сторінці «Голос» чи ні. */
export type VoiceEntry = VoiceSample & { uploaded: boolean };

/**
 * Еталонні голоси каналу — ті самі, якими говорить локальна озвучка:
 * `<дані озвучки>/output/voices/<голос>/anchor.wav` і поруч `anchor.json` з
 * текстом запису. Моделі OpenRouter, що клонують голос, отримують обидва:
 * запис — звучання, текст — щоб не вгадувати, що в записі сказано.
 *
 * Сирий запис голосу, доданого на сторінці, лежить у `<дані озвучки>/records/<голос>/`
 * — так само, як записи перших голосів.
 */
@Injectable()
export class VoiceSampleDirectory {
  async list(): Promise<VoiceSample[]> {
    return (await this.entries()).map(({ uploaded: _, ...sample }) => sample);
  }

  async entries(): Promise<VoiceEntry[]> {
    const entries = await readdir(ttsProject.voices, { withFileTypes: true }).catch(() => []);
    const samples = await Promise.all(
      entries.filter((e) => e.isDirectory()).map((e) => this.read(e.name)),
    );
    return samples.filter((s): s is VoiceEntry => s !== null).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Лише ім'я теки голосу: шлях із запиту до диска не доходить. */
  async resolve(name: string): Promise<VoiceSample> {
    const sample = VoiceAnchorRules.isName(name) ? await this.read(name) : null;
    if (!sample) throw new Error(`немає еталонного голосу «${name}»`);
    const { uploaded: _, ...rest } = sample;
    return rest;
  }

  /** Тека з таким ім'ям уже є — хай навіть без anchor: її займати не можна. На Windows — без огляду на регістр. */
  async taken(name: string): Promise<boolean> {
    const dirs = await Promise.all([this.voiceDir(name), this.recordDir(name)].map((d) => stat(d).catch(() => null)));
    return dirs.some(Boolean);
  }

  voiceDir(name: string): string {
    return path.join(ttsProject.voices, name);
  }

  recordDir(name: string): string {
    return path.join(ttsProject.records, name);
  }

  /**
   * Голос під новим ім'ям разом із сирим записом: `records/<голос>/<голос>.wav`
   * шукає за ім'ям і сервіс озвучки. Чи можна — вирішує той, хто кличе.
   */
  async rename(from: string, to: string): Promise<void> {
    if (!VoiceAnchorRules.isName(from)) throw new Error(`немає голосу «${from}»`);
    if (!VoiceAnchorRules.isName(to)) throw new Error(`недопустиме ім'я «${to}»`);
    await rename(this.voiceDir(from), this.voiceDir(to));
    const record = path.join(this.recordDir(to), `${to}.wav`);
    let records = false;
    let moved = false;
    try {
      if (await stat(this.recordDir(from)).catch(() => null)) {
        await rename(this.recordDir(from), this.recordDir(to));
        records = true;
        const wav = path.join(this.recordDir(to), `${from}.wav`);
        if (await stat(wav).catch(() => null)) {
          await rename(wav, record);
          moved = true;
        }
      }
    } catch (error) {
      if (records) await rename(this.recordDir(to), this.recordDir(from)).catch(() => {});
      await rename(this.voiceDir(to), this.voiceDir(from)).catch(() => {});
      throw error;
    }

    // `voice` і шлях запису в `anchor.json` — лише довідка, але хай не бреше.
    const meta = path.join(this.voiceDir(to), META);
    const json = await readFile(meta, "utf8")
      .then((raw) => JSON.parse(raw) as Record<string, unknown>)
      .catch(() => null);
    if (!json) return;
    json.voice = to;
    const source = json.source as { kind?: unknown; path?: unknown } | undefined;
    if (moved && source?.kind === "upload") source.path = record;
    await writeFile(meta, JSON.stringify(json, null, 2), "utf8");
  }

  /** Голос разом із сирим записом. Чи можна — вирішує той, хто кличе. */
  async remove(name: string): Promise<void> {
    if (!VoiceAnchorRules.isName(name)) throw new Error(`немає голосу «${name}»`);
    await rm(this.voiceDir(name), { recursive: true, force: true });
    await rm(this.recordDir(name), { recursive: true, force: true });
  }

  private async read(name: string): Promise<VoiceEntry | null> {
    const dir = this.voiceDir(name);
    const file = path.join(dir, ANCHOR);
    if (!(await stat(file).catch(() => null))?.isFile()) return null;

    const meta = await readFile(path.join(dir, META), "utf8")
      .then((raw) => JSON.parse(raw) as Record<string, unknown>)
      .catch(() => ({}) as Record<string, unknown>);
    const source = meta.source as { kind?: unknown } | undefined;
    return {
      name,
      path: file,
      text: typeof meta.ref_text === "string" ? meta.ref_text.trim() : "",
      durationSec: typeof meta.duration === "number" ? meta.duration : null,
      language: typeof meta.language === "string" ? meta.language : null,
      uploaded: source?.kind === "upload",
    };
  }
}
