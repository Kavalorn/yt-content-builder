import { Injectable } from "@nestjs/common";
import { VoiceParts, type VoicePart, type VoiceSample, type VoiceTake } from "@ycb/contracts";
import { createHash } from "node:crypto";
import { mkdir, open, readFile, rm, stat, writeFile, type FileHandle } from "node:fs/promises";
import path from "node:path";
import { decodePcm, toMp3 } from "../../../platform/ffmpeg";
import { PartCheck } from "../domain/part-check";
import { SpeechAudio } from "../domain/speech-audio";
import { SpeechSignal } from "../domain/speech-signal";
import {
  OpenRouterSpeechClient,
  SpeakError,
  type SpeakRequest,
} from "../infrastructure/openrouter/openrouter-speech.client";

/** Частота склейки: Fish Audio віддає 44.1 кГц, решту ffmpeg підтягне до неї. */
const SR = 44_100;
/** Пауза між частинами, с. Частина закінчує розділ — як `pause_paragraph` у локальній склейці. */
const GAP_SEC = 0.75;
/** Пауза між шматками однієї частини, с: ріжуться вони між реченнями — як `pause_sentence`. */
const PIECE_GAP_SEC = 0.35;
const MP3_BITRATE = "192k";
/**
 * Збій, що минає сам (черга, перевантаження, обрив), — перед повтором чекаємо,
 * щоразу довше: безкоштовна модель під навантаженням відмовляє хвилинами.
 */
const RETRY_WAIT_MS = [10_000, 30_000, 60_000, 120_000];
/** Коротший текст не ділиться: такий модель озвучує за секунди, і тайм-аут — уже не про довжину. */
const MIN_PIECE_CHARS = 200;
/** Після тайм-ауту запити стають коротшими за той, що не встиг, з запасом: межа в постачальника не різка. */
const PIECE_SHRINK = 0.7;

export type PartsJob = {
  key: string;
  model: string;
  /** Увесь текст із межами — так він ляже в запис. */
  text: string;
  blocks: string[];
  voice: string | null;
  speed: number | null;
  clone: VoiceSample | null;
  reference: SpeakRequest["reference"];
  options: Record<string, Record<string, unknown>>;
  /** Найнижча ціна знака з каталогу — для оцінки. */
  perChar: number | null;
  /** Секунд на знак, поки свого темпу ще немає: з попередніх записів або число каналу. */
  secPerChar: number;
  /** Скільки разів переробити частину з браком. */
  retries: number;
  /** Номери частин (з одиниці), які треба записати наново, хоч вони й є на диску. */
  redo: ReadonlySet<number>;
  /** Тека моделі в записах пісочниці. */
  dir: string;
  stamp: string;
};

export type PartsHooks = {
  signal: AbortSignal;
  log: (message: string, level?: "info" | "warn") => void;
  progress: (p: { done: number; total: number; etaSec?: number; message?: string }) => void;
  /** Запит пішов — оцінка його ціни, поки справжньої немає. */
  spent: (estimate: number) => void;
};

export type PartsResult = { take: VoiceTake; sidecar: string; generations: string[] };

/** Що лежить поруч зі звуком частини: з цим наступний прогін вирішує, чи брати її з диска. */
type PartMeta = {
  text: string;
  file: string;
  /** Без тиші по краях. */
  duration: number;
  ratio: number;
  f0: number;
  problems: string[];
  attempts: number;
  /** Зі скількох запитів склеєна; немає — з одного. */
  pieces?: number;
  provider?: string;
  createdAt: number;
};

/** Скільки запитів пішло за прогін — з них ціна запису. */
type Tally = { chars: number; generations: string[]; provider?: string };

/** Звук одного запиту як його віддав постачальник. */
type Audio = { ext: string; bytes: Buffer };

/** Що потрібно, щоб озвучити текст частини: прогін, його хуки й номер частини для журналу. */
type Ctx = { job: PartsJob; hooks: PartsHooks; tally: Tally; n: number };

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

const hash = (value: string, length: number) => createHash("sha1").update(value).digest("hex").slice(0, length);

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(done, ms);
    function done() {
      signal.removeEventListener("abort", done);
      clearTimeout(timer);
      if (signal.aborted) reject(new Error("скасовано"));
      else resolve();
    }
    signal.addEventListener("abort", done, { once: true });
  });
}

/** WAV, що пишеться шматками: розмір у заголовок — наприкінці, коли він відомий. */
class WavStream {
  private bytes = 0;

  private constructor(private readonly handle: FileHandle) {}

  static async open(file: string): Promise<WavStream> {
    const handle = await open(file, "w");
    await handle.write(SpeechAudio.wavHeader(0, SR, 1));
    return new WavStream(handle);
  }

  /** Секунди, записані досі, — там почнеться наступний шматок. */
  get seconds(): number {
    return this.bytes / 2 / SR;
  }

  async samples(x: Float32Array): Promise<void> {
    const pcm = SpeechSignal.pcm16(x);
    await this.handle.write(pcm);
    this.bytes += pcm.length;
  }

  async silence(sec: number): Promise<void> {
    const gap = Buffer.alloc(Math.round(sec * SR) * 2);
    await this.handle.write(gap);
    this.bytes += gap.length;
  }

  async close(): Promise<void> {
    try {
      await this.handle.write(SpeechAudio.wavHeader(this.bytes, SR, 1), 0, 44, 0);
    } finally {
      await this.handle.close();
    }
  }
}

/**
 * Озвучка по частинах моделлю OpenRouter — так, як локальна Qwen3-TTS озвучує
 * чанки: кожна частина окремим запитом, перевірка, переробка браку, склейка.
 *
 * Частини лежать на диску під хешем свого тексту, окремо для кожного набору
 * голосу й швидкості: зупинка чи збій постачальника на сьомій частині не
 * коштують шести готових — наступний прогін того самого тексту бере їх з
 * диска. Так само працює й «новий дубль» однієї частини: названа йде наново,
 * решта — як є, і склейка збирається заново.
 *
 * Частину, яку модель не встигає озвучити за раз (Fish Audio Free обриває
 * запит після хвилини генерації), записують кількома коротшими запитами між
 * реченнями й склеюють так само, як частини між собою.
 *
 * Склейка нічого не вигадує: обрізана тиша, гучність -23 LUFS, краї стику на
 * рівні межі речення, мікро-фейди й пауза між частинами — ті самі кроки, що в
 * `qwen3tts`. Ліміту true peak немає — див. `SpeechSignal`.
 */
@Injectable()
export class VoicePartsRunner {
  /**
   * Найдовший запит, який модель устигає озвучити, у знаках. Дізнається з
   * першого тайм-ауту й тримається, поки живе сервер: інакше кожна наступна
   * частина марнувала б хвилину на відмову, перш ніж поділитись.
   */
  private readonly limits = new Map<string, number>();

  /** Паузи перед повтором запиту; тести ставлять мілісекунди. */
  retryWaits: readonly number[] = RETRY_WAIT_MS;

  constructor(private readonly client: OpenRouterSpeechClient) {}

  async run(job: PartsJob, hooks: PartsHooks): Promise<PartsResult> {
    const cache = path.join(job.dir, "parts", VoicePartsRunner.settingsKey(job));
    await mkdir(cache, { recursive: true });

    const bases = job.blocks.map((block) => path.join(cache, hash(block, 16)));
    const kept = await Promise.all(
      job.blocks.map((block, i) => (job.redo.has(i + 1) ? null : VoicePartsRunner.kept(bases[i]!, block))),
    );
    const total = job.blocks.length;
    const todo = job.blocks.reduce((sum, block, i) => sum + (kept[i] ? 0 : block.length), 0);
    if (kept.some(Boolean)) {
      hooks.log(`з диска ${kept.filter(Boolean).length} з ${total} частин`);
    }

    const pace = { chars: 0, sec: 0 };
    const tally: Tally = { chars: 0, generations: [] };
    const metas: PartMeta[] = [];
    const began = Date.now();
    let made = 0;

    for (const [i, block] of job.blocks.entries()) {
      if (hooks.signal.aborted) throw new Error("скасовано");
      const n = i + 1;
      let meta = kept[i] ?? null;
      if (!meta) {
        try {
          meta = await this.record({ job, hooks, tally, n }, block, bases[i]!, {
            secPerChar: pace.chars ? pace.sec / pace.chars : job.secPerChar,
            calibrated: pace.chars > 0,
          });
        } catch (error) {
          if (hooks.signal.aborted) throw error;
          throw new Error(`частина ${n} з ${total}: ${message(error)}`);
        }
        made += block.length;
      }
      // Темп для перевірки — з чистих частин прогону, і з тих, що з диска: інакше
      // відновлений прогін міряв би все чужим темпом і сипав би too_short.
      if (!meta.problems.length) {
        pace.chars += block.length;
        pace.sec += meta.duration;
      }
      metas.push(meta);

      const left = todo - made;
      hooks.progress({
        done: n,
        total: total + 1,
        message: n < total ? `частина ${n + 1} з ${total}` : "склеюю",
        ...(made && left ? { etaSec: Math.round((((Date.now() - began) / 1000) * left) / made) } : {}),
      });
    }

    return this.assemble(job, metas, tally, hooks);
  }

  /** Частина наново: звук, перевірка, переробка браку. Зауваження без браку лишаються позначкою. */
  private async record(
    ctx: Ctx,
    block: string,
    base: string,
    rate: { secPerChar: number; calibrated: boolean },
  ): Promise<PartMeta> {
    const { job, hooks, n } = ctx;
    const attempts = job.retries + 1;
    let meta: PartMeta | null = null;

    for (let attempt = 1; attempt <= attempts; attempt++) {
      const { file, pieces } = await this.voice(ctx, block, base);
      const x = SpeechSignal.trim(await decodePcm(file, SR, hooks.signal), SR);
      const check = PartCheck.run(x, SR, { chars: block.length, ...rate });
      meta = {
        text: block,
        file,
        duration: check.duration,
        ratio: check.ratio,
        f0: check.f0,
        problems: check.problems,
        attempts: attempt,
        ...(pieces > 1 ? { pieces } : {}),
        ...(ctx.tally.provider ? { provider: ctx.tally.provider } : {}),
        createdAt: Date.now(),
      };

      hooks.log(
        `частина ${n}: ${check.duration.toFixed(1)} с · ratio ${check.ratio.toFixed(2)}` +
          (pieces > 1 ? ` · з ${pieces} запитів` : "") +
          (check.problems.length ? ` · ${check.problems.join(", ")}` : ""),
        check.problems.length ? "warn" : "info",
      );
      const hard = PartCheck.hard(check.problems);
      if (!hard.length || attempt === attempts) break;
      hooks.log(`частина ${n}: ${hard.join(", ")} → спроба ${attempt + 1} з ${attempts}`, "warn");
    }

    await writeFile(`${base}.json`, `${JSON.stringify(meta, null, 2)}\n`, "utf8");
    return meta!;
  }

  /** Звук частини у файл: як віддав постачальник, а зі шматків — склеєний у MP3. */
  private async voice(ctx: Ctx, block: string, base: string): Promise<{ file: string; pieces: number }> {
    const audios = await this.speech(ctx, block);
    if (audios.length === 1) {
      const file = `${base}.${audios[0]!.ext}`;
      await writeFile(file, audios[0]!.bytes);
      return { file, pieces: 1 };
    }

    const file = `${base}.mp3`;
    const wav = `${base}.join.wav`;
    const out = await WavStream.open(wav);
    try {
      for (const [k, audio] of audios.entries()) {
        const piece = `${base}.${k + 1}.${audio.ext}`;
        await writeFile(piece, audio.bytes);
        let x: Float32Array;
        try {
          x = SpeechSignal.trim(await decodePcm(piece, SR, ctx.hooks.signal), SR);
        } finally {
          await rm(piece, { force: true });
        }
        await out.samples(SpeechSignal.fade(SpeechSignal.shapeEdges(x, SR, { head: k > 0, tail: k < audios.length - 1 }), SR));
        if (k < audios.length - 1) await out.silence(PIECE_GAP_SEC);
      }
    } finally {
      await out.close();
    }
    try {
      await toMp3(wav, file, MP3_BITRATE, ctx.hooks.signal);
    } finally {
      await rm(wav, { force: true });
    }
    return { file, pieces: audios.length };
  }

  /**
   * Звук тексту — одним запитом, а коли модель не встигає, кількома коротшими
   * між реченнями. Після першого тайм-ауту межа запам'ятовується для моделі, і
   * далі довгий текст ділиться одразу, без хвилини на відмову.
   */
  private async speech(ctx: Ctx, text: string): Promise<Audio[]> {
    const { job, hooks } = ctx;
    const limit = this.limits.get(job.model);
    const ahead = limit && text.length > limit ? VoiceParts.pieces(text, limit) : [text];
    if (ahead.length > 1) return this.each(ctx, ahead);

    // На що текст розпадеться, якщо не встигне. Одне довге речення чи короткий
    // текст не діляться — їхній тайм-аут повторюється з паузою, як будь-який збій.
    const shorter = Math.floor(text.length * PIECE_SHRINK);
    const pieces = text.length >= 2 * MIN_PIECE_CHARS ? VoiceParts.pieces(text, shorter) : [text];
    try {
      return [await this.request(ctx, text, pieces.length > 1)];
    } catch (error) {
      if (hooks.signal.aborted || !SpeakError.timedOut(error) || pieces.length < 2) throw error;
      this.limits.set(job.model, Math.min(limit ?? Infinity, shorter));
      hooks.log(
        `частина ${ctx.n}: ${message(error)} — модель не встигає ${text.length} знаків за запит, ` +
          `далі запити до ${shorter} знаків`,
        "warn",
      );
      return this.each(ctx, pieces);
    }
  }

  private async each(ctx: Ctx, pieces: string[]): Promise<Audio[]> {
    const out: Audio[] = [];
    for (const piece of pieces) out.push(...(await this.speech(ctx, piece)));
    return out;
  }

  /**
   * Один запит. Збій, що минає сам, повторюється з паузою. Тайм-аут тексту,
   * який можна поділити (`splittable`), не повторюється: той самий запит
   * знову впреться в ту саму хвилину, — його ділить `speech`.
   */
  private async request(ctx: Ctx, text: string, splittable: boolean): Promise<Audio> {
    const { job, hooks, tally } = ctx;
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await this.client.speak(
          job.key,
          { model: job.model, input: text, voice: job.voice, speed: job.speed, reference: job.reference, options: job.options },
          hooks.signal,
        );
        tally.chars += text.length;
        if (result.generationId) tally.generations.push(result.generationId);
        if (result.provider) tally.provider = result.provider;
        hooks.spent(job.perChar !== null ? job.perChar * text.length : 0);
        return SpeechAudio.playable(result.contentType, result.bytes, result.fellBack);
      } catch (error) {
        if (hooks.signal.aborted) throw error;
        const timedOut = SpeakError.timedOut(error);
        if (timedOut && splittable) throw error;
        const ms = this.retryWaits[attempt];
        if (ms === undefined || !(timedOut || SpeakError.transient(error))) throw error;
        hooks.log(`частина ${ctx.n}: ${message(error)} → ще раз за ${ms / 1000} с`, "warn");
        await wait(ms, hooks.signal);
      }
    }
  }

  /**
   * Частини → один запис. WAV пишеться частина за частиною, а не збирається в
   * пам'яті: година звуку — це гігабайт відліків float32.
   */
  private async assemble(job: PartsJob, metas: PartMeta[], tally: Tally, hooks: PartsHooks): Promise<PartsResult> {
    const { signal } = hooks;
    const tone = PartCheck.medianF0(metas.map((m) => m.f0));
    const wav = path.join(job.dir, `${job.stamp}_0.wav`);
    const mp3 = path.join(job.dir, `${job.stamp}_0.mp3`);
    const parts: VoicePart[] = [];

    const out = await WavStream.open(wav);
    try {
      for (const [i, meta] of metas.entries()) {
        if (signal.aborted) throw new Error("скасовано");
        let x = SpeechSignal.trim(await decodePcm(meta.file, SR, signal), SR);
        x = SpeechSignal.shapeEdges(x, SR, { head: i > 0, tail: i < metas.length - 1 });
        x = SpeechSignal.fade(x, SR);
        const start = out.seconds;
        await out.samples(x);

        const pitch = tone ? PartCheck.pitch(meta.f0, tone) : null;
        if (pitch) hooks.log(`частина ${i + 1}: ${pitch}`, "warn");
        parts.push({
          index: i + 1,
          text: meta.text,
          path: meta.file,
          start: Number(start.toFixed(3)),
          end: Number(out.seconds.toFixed(3)),
          ratio: meta.ratio,
          problems: pitch ? [...meta.problems, pitch] : meta.problems,
          attempts: meta.attempts,
          ...(meta.pieces ? { pieces: meta.pieces } : {}),
          createdAt: meta.createdAt,
        });
        if (i < metas.length - 1) await out.silence(GAP_SEC);
      }
    } finally {
      await out.close();
    }
    const durationSec = Number(out.seconds.toFixed(3));

    try {
      await toMp3(wav, mp3, MP3_BITRATE, signal);
    } finally {
      await rm(wav, { force: true });
    }

    const take: VoiceTake = {
      path: mp3,
      model: job.model,
      text: job.text,
      voice: job.voice,
      ...(job.clone ? { clone: job.clone.name } : {}),
      ...(job.speed !== null ? { speed: job.speed } : {}),
      ...(Object.keys(job.options).length ? { options: job.options } : {}),
      ...(tally.provider ? { provider: tally.provider } : {}),
      durationSec,
      bytes: (await stat(mp3)).size,
      // Усе з диска — нічого й не коштувало.
      cost: tally.generations.length ? null : 0,
      estimate: job.perChar !== null ? job.perChar * tally.chars : null,
      createdAt: Date.now(),
      parts,
    };
    const sidecar = path.join(job.dir, `${job.stamp}_0.json`);
    await writeFile(sidecar, `${JSON.stringify(take, null, 2)}\n`, "utf8");
    return { take, sidecar, generations: tally.generations };
  }

  /**
   * Тека частин на набір налаштувань: той самий текст іншим голосом чи іншою
   * швидкістю — це вже інша частина. Еталон рахується з тривалістю: переписали
   * запис голосу — старі частини звучать іншою людиною.
   */
  private static settingsKey(job: PartsJob): string {
    const clone = job.clone ? [job.clone.name, job.clone.durationSec, job.clone.text.length] : null;
    return hash(JSON.stringify([job.voice, clone, job.speed, job.options]), 12);
  }

  /** Готова частина з диска — або `null`, якщо її треба записати: тексту іншого, звуку нема, брак. */
  private static async kept(base: string, block: string): Promise<PartMeta | null> {
    const meta = await readFile(`${base}.json`, "utf8")
      .then((raw) => JSON.parse(raw) as PartMeta)
      .catch(() => null);
    if (!meta || meta.text !== block || PartCheck.hard(meta.problems).length) return null;
    return (await stat(meta.file).catch(() => null))?.isFile() ? meta : null;
  }
}
