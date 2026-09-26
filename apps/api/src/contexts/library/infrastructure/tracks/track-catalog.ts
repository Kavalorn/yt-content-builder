import { Injectable } from "@nestjs/common";
import { readdir, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { musicProject } from "../../../../platform/config";
import { exists, fileSize, readChunk } from "../../../../platform/files";
import { TrackName, type Track } from "../../domain/track";
import { WavHeader } from "../../domain/wav-header";
import { TrackSidecar } from "./track-sidecar";

const HEADER_BYTES = 4096;
const MAX_NAME_SUFFIX = 100;

/**
 * Каталог згенерованих підкладок у `outputs\` проєкту музики. Централізованого
 * каталогу немає, тож він будується з диска; тривалість — із заголовка WAV,
 * а не через ffprobe: число лежить у перших ста байтах.
 */
@Injectable()
export class TrackCatalog {
  async list(): Promise<Track[]> {
    const tracks = await Promise.all((await this.wavFiles()).map((file) => this.describe(file)));
    return tracks.sort((a, b) => (b.durationSec ?? 0) - (a.durationSec ?? 0));
  }

  /** `null` — файлу вже немає. */
  async at(file: string): Promise<Track | null> {
    const full = path.resolve(file);
    return (await exists(full)) ? this.describe(full) : null;
  }

  /** Правки поза текою підкладок заборонені. */
  contains(file: string): boolean {
    const dir = path.resolve(musicProject.outputs).toLowerCase();
    const resolved = path.resolve(file).toLowerCase();
    return path.dirname(resolved) === dir && resolved.endsWith(".wav");
  }

  /** Продовження називає себе саме, тож зайняте ім'я — не глухий кут: дописуємо номер. */
  async freeName(wanted: string): Promise<string> {
    const base = TrackName.validate(wanted);
    if (!base) throw new Error(TrackName.RULE);
    for (let n = 1; n < MAX_NAME_SUFFIX; n++) {
      const name = n === 1 ? base : `${base}-${n}`;
      if (!(await exists(this.fileOf(name)))) return name;
    }
    throw new Error(`сотня треків з іменем ${base} — час прибрати зайві`);
  }

  fileOf(name: string): string {
    return path.join(musicProject.outputs, `${name}.wav`);
  }

  noteParent(wav: string, source: string): Promise<void> {
    return TrackSidecar.writeParent(wav, source);
  }

  async rename(from: string, name: string): Promise<string> {
    if (!this.contains(from)) throw new Error("цей файл не з каталогу підкладок");
    const clean = TrackName.validate(name);
    if (!clean) throw new Error(TrackName.RULE);

    const to = this.fileOf(clean);
    if (to.toLowerCase() === from.toLowerCase()) return from;
    if (await exists(to)) throw new Error(`трек із таким іменем уже є: ${clean}`);
    if (!(await exists(from))) throw new Error("файлу вже немає на диску");

    await rename(from, to);
    if (await exists(TrackSidecar.pathOf(from))) {
      await rename(TrackSidecar.pathOf(from), TrackSidecar.pathOf(to)).catch(() => {});
    }
    await this.retargetChildren(from, to);
    return to;
  }

  async remove(file: string): Promise<void> {
    if (!this.contains(file)) throw new Error("цей файл не з каталогу підкладок");
    if (!(await exists(file))) throw new Error("файлу вже немає на диску");
    await unlink(file);
    await unlink(TrackSidecar.pathOf(file)).catch(() => {});
  }

  /** Інакше перше ж перейменування оригіналу розсипало б сім'ю продовжень. */
  private async retargetChildren(from: string, to: string): Promise<void> {
    const was = path.resolve(from).toLowerCase();
    for (const wav of await this.wavFiles()) {
      const parent = (await TrackSidecar.read(wav))?.extended_from;
      if (typeof parent !== "string" || path.resolve(parent).toLowerCase() !== was) continue;
      await TrackSidecar.writeParent(wav, to).catch(() => {});
    }
  }

  private async wavFiles(): Promise<string[]> {
    try {
      return (await readdir(musicProject.outputs))
        .filter((name) => name.toLowerCase().endsWith(".wav"))
        .map((name) => path.join(musicProject.outputs, name));
    } catch {
      return [];
    }
  }

  private async describe(full: string): Promise<Track> {
    const [header, meta] = await Promise.all([this.readHeader(full).catch(() => null), TrackSidecar.read(full)]);
    return {
      name: path.basename(full).replace(/\.wav$/i, ""),
      path: full,
      bytes: fileSize(full),
      durationSec: header ? Math.round(header.durationSec * 100) / 100 : null,
      sampleRate: header?.sampleRate ?? null,
      channels: header?.channels ?? null,
      caption: ((meta?.caption ?? meta?.cot_caption) as string | undefined) ?? null,
      bpm: (meta?.bpm as number) ?? (meta?.cot_bpm as number) ?? null,
      // Порожня в запиті тональність заповнена в тому, що вивела LM, — беремо перше непорожнє.
      keyscale: ((meta?.keyscale || meta?.cot_keyscale) as string) || null,
      instrumental: (meta?.instrumental as boolean) ?? null,
      seed: typeof meta?.seed === "number" ? meta.seed : null,
      extendedFrom: (meta?.extended_from as string) ?? null,
    };
  }

  private async readHeader(file: string) {
    const chunk = await readChunk(file, 0, HEADER_BYTES);
    return WavHeader.parse(new DataView(chunk.buffer, chunk.byteOffset, chunk.byteLength), fileSize(file));
  }
}
