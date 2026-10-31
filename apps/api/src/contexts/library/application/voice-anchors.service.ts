import { Injectable } from "@nestjs/common";
import type { VoiceAnchor } from "@ycb/contracts";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { config } from "../../../platform/config";
import { probeDuration } from "../../../platform/ffmpeg";
import { runOrThrow } from "../../../platform/process";
import type { Upload } from "../../../platform/upload";
import { PythonServiceClient } from "../../media/public-api";
import { VoiceAnchorRules } from "../domain/voice-anchor";
import { VoiceSampleDirectory } from "../infrastructure/voice-samples/voice-sample.directory";
import { VoiceUsage } from "./ports/voice-usage.port";
import { ENHANCE_UPLOAD_EXTS } from "./voice-enhance.service";

/** Дві хвилини запису навіть у відео з OBS — з великим запасом. */
export const VOICE_UPLOAD_MAX_BYTES = 200_000_000;

/** Без моделі це секунди; решта — на випадок, коли сервіс озвучки ще тільки піднімається. */
const ANCHOR_TIMEOUT_MS = 120_000;

export type NewVoice = { name: string; text: string; file: Upload };

/** Що міняти: відсутнє поле лишається як є. */
export type VoiceEdit = { name?: string; text?: string };

/**
 * Голоси локальної озвучки: які є, новий зі свого запису, нове ім'я чи текст, прибрати доданий.
 *
 * Anchor робить сервіс `tts` тим самим кодом, що й для перших голосів, — обрізка
 * тиші, гучність, нормалізація тексту. Тут лише прийом файлу й перевірки, які
 * дешевше зробити до виклику: ім'я, тривалість і чи текст узагалі від цього запису.
 */
@Injectable()
export class VoiceAnchorsService {
  constructor(
    private readonly directory: VoiceSampleDirectory,
    private readonly services: PythonServiceClient,
    private readonly usage: VoiceUsage,
  ) {}

  async list(): Promise<VoiceAnchor[]> {
    const usage = this.usage.usage();
    return (await this.directory.entries()).map(({ uploaded, ...sample }) => {
      const used = usage.get(sample.name.toLowerCase());
      return {
        ...sample,
        removable: uploaded && !this.isDefault(sample.name),
        isDefault: this.isDefault(sample.name),
        goodLength: sample.durationSec !== null && VoiceAnchorRules.isGoodLength(sample.durationSec),
        usedBy: used?.total ?? 0,
        activeUse: used?.active ?? 0,
      };
    });
  }

  async add({ name, text, file }: NewVoice): Promise<VoiceAnchor[]> {
    const problem = VoiceAnchorRules.nameProblem(name);
    if (problem) throw new Error(problem);
    const ext = path.extname(file.name).toLowerCase();
    if (!ENHANCE_UPLOAD_EXTS.includes(ext)) throw new Error(`запис має бути ${ENHANCE_UPLOAD_EXTS.join(", ")}`);
    if (await this.directory.taken(name)) throw new Error(`голос «${name}» уже є`);

    // Сирий запис — поруч із записами перших голосів: `records/<голос>/<голос>.wav` і текст.
    const dir = this.directory.recordDir(name);
    const record = path.join(dir, `${name}.wav`);
    const tmp = path.join(os.tmpdir(), `ycb-voice-${randomUUID()}${ext}`);
    try {
      await mkdir(dir, { recursive: true });
      await writeFile(tmp, file.bytes);
      await runOrThrow("ffmpeg", ["-y", "-v", "error", "-i", tmp, "-vn", "-ac", "1", "-c:a", "pcm_s16le", "-f", "wav", `${record}.part`], {
        timeoutMs: 300_000,
      }).catch((error: unknown) => {
        throw new Error(`ffmpeg не прочитав звук: ${error instanceof Error ? error.message : error}`);
      });
      await rename(`${record}.part`, record);

      const sec = await probeDuration(record);
      if (sec === null) throw new Error("у файлі немає звуку");
      const bad = VoiceAnchorRules.recordingProblem(sec, text);
      if (bad) throw new Error(bad);

      await writeFile(path.join(dir, "transcript.txt"), text, "utf8");
      await this.services.call(
        "tts",
        "anchor",
        { voice: name, source: record, text, file: file.name },
        // Відеокарта не потрібна: черга до неї не чекає ні цього, ні цим.
        { gpu: false, timeoutMs: ANCHOR_TIMEOUT_MS },
      );
    } catch (error) {
      // Ім'я лишається вільним для наступної спроби.
      await this.directory.remove(name).catch(() => {});
      throw error;
    } finally {
      await rm(tmp, { force: true });
    }
    return this.list();
  }

  /**
   * Нове ім'я й виправлений текст запису. Ім'я міняється лише доданому голосу —
   * як і «прибрати»; задачі з ним ідуть слідом. Текст — будь-якому: запис той
   * самий, а нормалізує текст сервіс `tts`, як і для нового голосу.
   */
  async edit(name: string, change: VoiceEdit): Promise<VoiceAnchor[]> {
    const voice = (await this.list()).find((v) => v.name === name);
    if (!voice) throw new Error(`немає голосу «${name}»`);
    const to = change.name ?? name;
    const text = change.text !== undefined && change.text !== voice.text ? change.text : null;
    if (to === name && text === null) return this.list();
    if (voice.activeUse) throw new Error("цим голосом озвучується задача, що в роботі");

    if (to !== name) {
      if (!voice.removable) {
        throw new Error(voice.isDefault ? "типовий голос не перейменовується" : "вбудований голос не перейменовується");
      }
      const problem = VoiceAnchorRules.nameProblem(to);
      if (problem) throw new Error(problem);
      // Лише інший регістр — та сама тека на Windows, її й перейменовуємо.
      if (to.toLowerCase() !== name.toLowerCase() && (await this.directory.taken(to))) {
        throw new Error(`голос «${to}» уже є`);
      }
    }
    if (text !== null) {
      const bad = VoiceAnchorRules.textProblem(voice.durationSec, text);
      if (bad) throw new Error(bad);
    }

    // Спершу текст: його може не прийняти сервіс, а перейменування — суто тек.
    if (text !== null) {
      await this.services.call("tts", "retext", { voice: name, text }, { gpu: false, timeoutMs: ANCHOR_TIMEOUT_MS });
      const transcript = path.join(this.directory.recordDir(name), "transcript.txt");
      if (await stat(transcript).catch(() => null)) await writeFile(transcript, text, "utf8");
    }
    if (to !== name) {
      await this.directory.rename(name, to);
      this.usage.retarget(name, to);
    }
    return this.list();
  }

  async remove(name: string): Promise<VoiceAnchor[]> {
    const voice = (await this.list()).find((v) => v.name === name);
    if (!voice) throw new Error(`немає голосу «${name}»`);
    if (!voice.removable) throw new Error(voice.isDefault ? "типовий голос не прибирається" : "вбудований голос не прибирається");
    if (voice.activeUse) throw new Error("цим голосом озвучується задача, що в роботі");
    await this.directory.remove(name);
    return this.list();
  }

  private isDefault(name: string): boolean {
    return name.toLowerCase() === config.tts.voice.toLowerCase();
  }
}
