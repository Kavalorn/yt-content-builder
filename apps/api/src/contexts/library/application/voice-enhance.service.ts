import { Injectable } from "@nestjs/common";
import type {
  EnhanceLab,
  EnhanceMastering,
  EnhanceModel,
  EnhanceRun,
  EnhanceSource,
  EnhanceStartInput,
  MasteringSettings,
} from "@ycb/contracts";
import { EQ_BANDS } from "@ycb/contracts";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { enhanceProject, REPO_ROOT, ttsProject } from "../../../platform/config";
import { measureLevels, measureLoudness, probeDuration } from "../../../platform/ffmpeg";
import { runOrThrow } from "../../../platform/process";
import type { Upload } from "../../../platform/upload";
import { PythonServiceClient, type PyEvent } from "../../media/public-api";
import { Bench } from "../domain/bench";
import {
  ENHANCE_MODELS,
  enhanceFragment,
  enhanceModel,
  enhanceSteps,
  LEVELING_VERSION,
} from "../domain/enhance-models";
import {
  balanceEq,
  MASTERING_INPUT_LUFS,
  masteringChain,
  masteringGain,
  masteringKey,
  masteringLimit,
  masteringSettings,
} from "../domain/mastering";

/** Що приймається як свій запис: звук і відео (з OBS звук беруть із контейнера). */
export const ENHANCE_UPLOAD_EXTS = [
  ".wav", ".mp3", ".m4a", ".flac", ".ogg", ".opus", ".aac", ".webm", ".mp4", ".mkv", ".mov",
];

/** Пів гігабайта — година запису з OBS влазить, а файл однаково лежить у памʼяті запиту. */
export const ENHANCE_UPLOAD_MAX_BYTES = 500_000_000;

/** Фіналів озвучки в списку — лише свіжі: старіші відео давно вийшли. */
const TTS_FINALS = 15;

/** Між позначкою часу й іменем свого запису — щоб імʼя читалось назад. */
const NAME_MARK = "__";

/** Тека прогону: `<час>-<модель>`; «+» — у моделях-ланцюжках (`dereverb+unipase`). */
const RUN_ID = /^[\w+-]+$/;

type Run = { model: string; source: EnhanceSource; from: number; to: number | null; level: boolean };

/**
 * Пісочниця «Покращення голосу».
 *
 * Джерело — свій запис (завантажений сюди), еталон голосу з даних озвучки чи
 * фінал Qwen3-TTS. Прогін вирізає фрагмент у WAV, віддає його сервісу
 * `enhance` і кладе поруч результат: порівнюють завжди той самий фрагмент до й
 * після, а не цілий запис із куском.
 *
 * Прогін рівно один, як і на інших верстаках: відеокарта одна, і моделі
 * озвучки та музики на час прогону з неї вивантажуються.
 */
@Injectable()
export class VoiceEnhanceService {
  private readonly bench = new Bench();
  private run: Run | null = null;
  private result: EnhanceRun | null = null;
  /** Рендери «студії», що йдуть: прогін → той самий рендер. */
  private readonly rendering = new Map<string, Promise<void>>();
  /** Тривалість за шляхом і часом зміни: ffprobe на кожне відкриття сторінки — зайве. */
  private readonly durations = new Map<string, number | null>();

  constructor(private readonly services: PythonServiceClient) {}

  models(): EnhanceModel[] {
    return ENHANCE_MODELS.map((spec) => {
      const { code: _code, weights: _weights, chain: _chain, ...m } = spec;
      const steps = enhanceSteps(spec);
      return {
        ...m,
        code: steps.every((s) => existsSync(path.join(REPO_ROOT, s.code))),
        weights: steps.every((s) => s.weights.files.every((f) => existsSync(path.join(enhanceProject.root, s.weights.dir, f)))),
        weightsMb: steps.reduce((sum, s) => sum + s.weightsMb, 0),
      };
    });
  }

  status(): EnhanceLab {
    return {
      ...this.bench.core(),
      model: this.run?.model ?? null,
      source: this.run?.source.path ?? null,
      from: this.run?.from ?? null,
      to: this.run?.to ?? null,
      result: this.result,
    };
  }

  // ── джерела ─────────────────────────────────────────────────────────────

  async sources(): Promise<EnhanceSource[]> {
    const [uploads, records, finals] = await Promise.all([this.uploads(), this.records(), this.finals()]);
    return [...uploads, ...records, ...finals];
  }

  /** Свій запис: будь-що, що читає ffmpeg, лягає FLAC — без втрат і грається в браузері. */
  async addSource(file: Upload): Promise<EnhanceSource[]> {
    const ext = path.extname(file.name).toLowerCase();
    if (!ENHANCE_UPLOAD_EXTS.includes(ext)) throw new Error(`запис має бути ${ENHANCE_UPLOAD_EXTS.join(", ")}`);

    const base = path.basename(file.name, ext).replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60);
    const name = `${VoiceEnhanceService.stamp()}${NAME_MARK}${base || "запис"}.flac`;
    await mkdir(enhanceProject.uploads, { recursive: true });

    const tmp = path.join(os.tmpdir(), `ycb-enhance-${randomUUID()}${ext}`);
    const part = path.join(enhanceProject.uploads, `${name}.part`);
    try {
      await writeFile(tmp, file.bytes);
      await runOrThrow("ffmpeg", ["-y", "-v", "error", "-i", tmp, "-vn", "-c:a", "flac", "-f", "flac", part], {
        timeoutMs: 600_000,
      });
      await rename(part, path.join(enhanceProject.uploads, name));
    } catch (error) {
      await rm(part, { force: true });
      throw new Error(`ffmpeg не прочитав звук: ${error instanceof Error ? error.message : error}`);
    } finally {
      await rm(tmp, { force: true });
    }
    return this.sources();
  }

  async removeSource(file: string): Promise<EnhanceSource[]> {
    const target = path.resolve(file);
    if (path.dirname(target).toLowerCase() !== path.resolve(enhanceProject.uploads).toLowerCase()) {
      throw new Error("видаляти можна лише свої записи");
    }
    await rm(target, { force: true });
    return this.sources();
  }

  private async uploads(): Promise<EnhanceSource[]> {
    const names = await readdir(enhanceProject.uploads).catch(() => [] as string[]);
    const files = names.filter((n) => n.endsWith(".flac")).map((n) => path.join(enhanceProject.uploads, n));
    const items = await Promise.all(
      files.map((file) => {
        const stem = path.basename(file, ".flac");
        const mark = stem.indexOf(NAME_MARK);
        return this.source(file, "upload", mark < 0 ? stem : stem.slice(mark + NAME_MARK.length));
      }),
    );
    return VoiceEnhanceService.newest(items);
  }

  /** Еталони голосу, з яких озвучка клонує голос каналу, — сирі записи з мікрофона. */
  private async records(): Promise<EnhanceSource[]> {
    const voices = await readdir(ttsProject.records, { withFileTypes: true }).catch(() => []);
    const items = await Promise.all(
      voices
        .filter((v) => v.isDirectory())
        .map((v) => this.source(path.join(ttsProject.records, v.name, `${v.name}.wav`), "record", v.name)),
    );
    return VoiceEnhanceService.newest(items);
  }

  private async finals(): Promise<EnhanceSource[]> {
    const projects = await readdir(ttsProject.outputProjects, { withFileTypes: true }).catch(() => []);
    const items = await Promise.all(
      projects
        .filter((p) => p.isDirectory())
        .map((p) => this.source(path.join(ttsProject.outputProjects, p.name, "final", `${p.name}.wav`), "tts", p.name)),
    );
    return VoiceEnhanceService.newest(items).slice(0, TTS_FINALS);
  }

  private async source(file: string, kind: EnhanceSource["kind"], label: string): Promise<EnhanceSource | null> {
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) return null;
    const key = `${file}|${info.mtimeMs}`;
    if (!this.durations.has(key)) this.durations.set(key, await probeDuration(file));
    return { path: file, label, kind, durationSec: this.durations.get(key) ?? null, createdAt: Math.round(info.mtimeMs) };
  }

  private static newest(items: (EnhanceSource | null)[]): EnhanceSource[] {
    return items.filter((s): s is EnhanceSource => s !== null).sort((a, b) => b.createdAt - a.createdAt);
  }

  // ── прогін ──────────────────────────────────────────────────────────────

  async start(input: EnhanceStartInput): Promise<EnhanceLab> {
    if (this.bench.running) throw new Error("прогін уже триває");
    const spec = enhanceModel(String(input.model ?? ""));
    if (!spec) throw new Error(`невідома модель ${input.model}`);
    for (const step of enhanceSteps(spec)) {
      if (!existsSync(path.join(REPO_ROOT, step.code))) throw new Error(`немає коду ${step.label}: ${step.code}`);
    }

    // Джерело — лише зі списку: шлях приходить зі сторінки, а ffmpeg прочитав би будь-який файл машини.
    const source = (await this.sources()).find((s) => s.path === input.source);
    if (!source) throw new Error("немає такого джерела");
    const { from, to } = enhanceFragment(input.from, input.to, source.durationSec);

    this.run = { model: spec.id, source, from, to, level: input.level === true };
    this.result = null;
    this.bench.begin({ done: 0, total: 1, message: "вирізаю фрагмент" });
    this.bench.log(
      `${spec.label}: ${source.label}, ${VoiceEnhanceService.span(from, to)}${this.run.level ? ", з вирівнюванням гучності" : ""}`,
    );
    void this.execute(this.run);
    return this.status();
  }

  cancel(): EnhanceLab {
    this.bench.cancel();
    return this.status();
  }

  private async execute(run: Run): Promise<void> {
    const id = `${VoiceEnhanceService.stamp()}-${run.model}`;
    const dir = path.join(enhanceProject.runs, id);
    const original = path.join(dir, "original.wav");
    const enhanced = path.join(dir, `${run.model}.wav`);
    const leveled = run.level ? path.join(dir, `${run.model}-level.wav`) : null;
    try {
      await mkdir(dir, { recursive: true });
      const cut = ["-ss", String(run.from), ...(run.to === null ? [] : ["-t", String(run.to - run.from)])];
      await runOrThrow(
        "ffmpeg",
        ["-y", "-v", "error", ...cut, "-i", run.source.path, "-vn", "-ac", "1", "-c:a", "pcm_s16le", original],
        { signal: this.bench.signal, timeoutMs: 600_000 },
      );

      // Ланцюжок — моделі по черзі: вихід однієї — вхід наступної; проміжні файли
      // лишаються в теці прогону під іменем ланки.
      const steps = enhanceSteps(enhanceModel(run.model)!);
      let input = original;
      const result = { sr_in: 0, sr_out: 0, duration: 0, seconds: 0 };
      for (const [i, step] of steps.entries()) {
        const output = i === steps.length - 1 ? enhanced : path.join(dir, `${step.id}.wav`);
        const done = await this.services.call<{ sr_in: number; sr_out: number; duration: number; seconds: number }>(
          "enhance",
          "enhance",
          { model: step.id, input, output },
          {
            signal: this.bench.signal,
            onEvent: (e) => this.relay(e),
            // Моделі друкують, що вантажать, — це корисно; попередження бібліотек — ні.
            onLine: (line, stream) => {
              const text = line.trim();
              if (!text || /Warning|warnings\.warn|^\s*(File|import|from) /.test(text)) return;
              this.bench.log(text, stream === "stderr" ? "warn" : "info");
            },
          },
        );
        if (i === 0) Object.assign(result, { sr_in: done.sr_in, duration: done.duration });
        result.sr_out = done.sr_out;
        result.seconds += done.seconds;
        input = output;
      }

      if (leveled) {
        this.bench.progress({ done: 1, total: 1, message: "вирівнюю гучність" });
        await this.level(enhanced, leveled, this.bench.signal);
      }
      const [lufsOriginal, lufsEnhanced, lufsLeveled] = await Promise.all(
        [original, enhanced, leveled].map((file) => (file ? measureLoudness(file, this.bench.signal) : null)),
      );

      const done: EnhanceRun = {
        id,
        model: run.model,
        source: { path: run.source.path, label: run.source.label, kind: run.source.kind },
        from: run.from,
        to: run.to,
        original,
        enhanced,
        leveled,
        ...(leveled ? { levelV: LEVELING_VERSION } : {}),
        lufs: { original: lufsOriginal ?? null, enhanced: lufsEnhanced ?? null, leveled: lufsLeveled ?? null },
        durationSec: result.duration,
        srIn: result.sr_in,
        srOut: result.sr_out,
        seconds: result.seconds,
        createdAt: Date.now(),
      };
      await writeFile(path.join(dir, "run.json"), JSON.stringify(done, null, 2), "utf8");
      this.result = done;
      this.bench.progress({ done: 1, total: 1, message: "готово" });
      this.bench.log(`готово: ${result.duration.toFixed(1)} с звуку за ${result.seconds.toFixed(1)} с`);
    } catch (error) {
      await rm(dir, { recursive: true, force: true });
      this.bench.fail(error);
    } finally {
      this.bench.end();
    }
  }

  private relay(e: PyEvent): void {
    if (e.event === "log") this.bench.log(String(e.message), (e.level as "info") ?? "info");
    if (e.event === "progress") {
      this.bench.progress({
        done: Number(e.done),
        total: Number(e.total),
        etaSec: e.eta_sec as number | undefined,
        message: e.message as string | undefined,
      });
    }
  }

  // ── історія ─────────────────────────────────────────────────────────────

  async runs(): Promise<EnhanceRun[]> {
    const ids = await readdir(enhanceProject.runs).catch(() => [] as string[]);
    const runs = await Promise.all(
      ids.map(async (id) => {
        const raw = await readFile(path.join(enhanceProject.runs, id, "run.json"), "utf8").catch(() => null);
        if (!raw) return null;
        try {
          return JSON.parse(raw) as EnhanceRun;
        } catch {
          return null;
        }
      }),
    );
    return runs
      .filter((r): r is EnhanceRun => r !== null)
      .map(VoiceEnhanceService.current)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  /**
   * Вирівнювання іншої версії — наче його й немає: сторінка запропонує
   * перерахувати. «Студія» з нього — так само: її зроблено з іншого звуку.
   */
  private static current(run: EnhanceRun): EnhanceRun {
    if (!run.leveled || run.levelV === LEVELING_VERSION) return run;
    return {
      ...run,
      leveled: null,
      studio: null,
      studioKey: null,
      lufs: run.lufs ? { ...run.lufs, leveled: null, studio: null } : run.lufs,
    };
  }

  /**
   * Вирівняна гучність для прогону, що йшов без неї (чи з іншою її версією).
   * Модель удруге не рахує — лише ffmpeg по її результату, тож відеокарта й
   * верстак не потрібні.
   */
  async levelRun(id: string): Promise<EnhanceRun[]> {
    await this.leveled(await VoiceEnhanceService.read(id));
    return this.runs();
  }

  /**
   * «Студія»: вирівняний звук (якщо його ще немає — спершу він) крізь мастеринг
   * з чинними налаштуваннями. Два проходи ffmpeg: ланцюжок, а тоді — підсилення
   * до цілі за виміряною гучністю й лімітер.
   *
   * Одночасні запити на той самий прогін (сторінка перераховує «студію» сама,
   * щойно змінили налаштування) чекають один рендер, а не пишуть файл удвох.
   */
  async masterRun(id: string): Promise<EnhanceRun[]> {
    const busy = this.rendering.get(id);
    if (busy) {
      await busy;
      return this.runs();
    }
    const work = this.master(id).finally(() => this.rendering.delete(id));
    this.rendering.set(id, work);
    await work;
    return this.runs();
  }

  private async master(id: string): Promise<void> {
    const { settings, key } = await this.masteringSettings();
    const { run, base } = await this.studioInput(id, settings);
    if (run.studio && run.studioKey === key) return;

    const dir = path.join(enhanceProject.runs, id);
    const studio = path.join(dir, `${run.model}-studio.wav`);
    const tmp = path.join(dir, `${run.model}-studio.part.wav`);
    // Без вирівнювання — лише статично до рівня, на який розраховано ланцюжок.
    const loud = settings.level ? null : await measureLoudness(base);
    const pre = loud === null ? "" : `volume=${(MASTERING_INPUT_LUFS - loud).toFixed(2)}dB,`;
    try {
      await runOrThrow(
        "ffmpeg",
        ["-y", "-v", "error", "-i", base, "-af", pre + masteringChain(settings), "-c:a", "pcm_f32le", tmp],
        { timeoutMs: 600_000 },
      );
      const mid = await measureLevels(tmp);
      const gain = mid === null ? 0 : masteringGain(settings.lufs, mid.lufs, mid.peak);
      await runOrThrow(
        "ffmpeg",
        ["-y", "-v", "error", "-i", tmp, "-af", masteringLimit(gain), "-ar", String(run.srOut), "-c:a", "pcm_s16le", studio],
        { timeoutMs: 600_000 },
      );
    } finally {
      await rm(tmp, { force: true });
    }
    run.studio = studio;
    run.studioKey = key;
    run.lufs = { original: null, enhanced: null, leveled: null, ...run.lufs, studio: await measureLoudness(studio) };
    await this.write(run);
  }

  /** Прогін із чинною вирівняною гучністю — дорахованою, якщо її ще немає. */
  private async leveled(run: EnhanceRun): Promise<EnhanceRun> {
    if (run.leveled && run.levelV === LEVELING_VERSION) return run;
    const leveled = path.join(enhanceProject.runs, run.id, `${run.model}-level.wav`);
    await this.level(run.enhanced, leveled);
    run.leveled = leveled;
    run.levelV = LEVELING_VERSION;
    // Стару «студію» зроблено з іншого звуку.
    run.studio = null;
    run.studioKey = null;
    run.lufs = {
      original: run.lufs?.original ?? (await measureLoudness(run.original)),
      enhanced: run.lufs?.enhanced ?? (await measureLoudness(run.enhanced)),
      leveled: await measureLoudness(leveled),
      studio: null,
    };
    await this.write(run);
    return run;
  }

  private static async read(id: string): Promise<EnhanceRun> {
    if (!RUN_ID.test(id)) throw new Error("немає такого прогону");
    const raw = await readFile(path.join(enhanceProject.runs, id, "run.json"), "utf8").catch(() => null);
    if (!raw) throw new Error("немає такого прогону");
    return JSON.parse(raw) as EnhanceRun;
  }

  private async write(run: EnhanceRun): Promise<void> {
    await writeFile(path.join(enhanceProject.runs, run.id, "run.json"), JSON.stringify(run, null, 2), "utf8");
    if (this.result?.id === run.id) this.result = run;
  }

  // ── мастеринг ───────────────────────────────────────────────────────────

  private static readonly MASTERING_FILE = path.join(enhanceProject.root, "sandbox", "mastering.json");

  async masteringSettings(): Promise<EnhanceMastering> {
    const raw = await readFile(VoiceEnhanceService.MASTERING_FILE, "utf8").catch(() => null);
    let stored: Partial<MasteringSettings> = {};
    try {
      stored = raw ? (JSON.parse(raw) as Partial<MasteringSettings>) : {};
    } catch {
      stored = {};
    }
    const settings = masteringSettings(stored);
    return { settings, key: masteringKey(settings) };
  }

  /**
   * Еквалайзер під цей прогін: спектр його вирівняного звуку (вхід «студії»)
   * проти звичайного мовлення (`balanceEq`). Решта налаштувань — як були;
   * «студія» з новим еквалайзером рендериться вже окремо.
   */
  async balanceRun(id: string): Promise<EnhanceMastering> {
    const { settings } = await this.masteringSettings();
    const { base } = await this.studioInput(id, settings);
    const { levels } = await this.services.call<{ levels: number[] }>(
      "enhance",
      "spectrum",
      { input: base, centers: [...EQ_BANDS] },
      { gpu: false },
    );
    return this.setMastering({ ...settings, eq: balanceEq(levels) });
  }

  /** Що йде в «студію»: вирівняна гучність (дорахована, якщо треба) чи сам результат моделі. */
  private async studioInput(id: string, settings: MasteringSettings): Promise<{ run: EnhanceRun; base: string }> {
    const raw = await VoiceEnhanceService.read(id);
    if (!settings.level) return { run: raw, base: raw.enhanced };
    const run = await this.leveled(raw);
    return { run, base: run.leveled! };
  }

  async setMastering(input: Partial<MasteringSettings>): Promise<EnhanceMastering> {
    const settings = masteringSettings(input);
    await mkdir(path.dirname(VoiceEnhanceService.MASTERING_FILE), { recursive: true });
    await writeFile(VoiceEnhanceService.MASTERING_FILE, JSON.stringify(settings, null, 2), "utf8");
    return { settings, key: masteringKey(settings) };
  }

  /**
   * Вирівнювання — у сервісі `enhance` (`leveling.py`): фрази й паузи шукає
   * numpy, відеокарта не потрібна, тож і черги до неї немає.
   */
  private async level(src: string, dest: string, signal?: AbortSignal): Promise<void> {
    await this.services.call(
      "enhance",
      "level",
      { input: src, output: dest },
      { gpu: false, signal, onEvent: (e) => e.event === "log" && this.bench.log(String(e.message)) },
    );
  }

  async removeRun(id: string): Promise<EnhanceRun[]> {
    if (!RUN_ID.test(id)) throw new Error("немає такого прогону");
    await rm(path.join(enhanceProject.runs, id), { recursive: true, force: true });
    if (this.result?.id === id) this.result = null;
    return this.runs();
  }

  private static span(from: number, to: number | null): string {
    return to === null ? (from > 0 ? `з ${from} с до кінця` : "увесь запис") : `${from}–${to} с`;
  }

  /** `20261029-141231` — і для імен файлів, і для порядку. */
  private static stamp(): string {
    return new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
  }
}
