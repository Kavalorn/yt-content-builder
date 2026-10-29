import { Injectable } from "@nestjs/common";
import type { AssetFile, AssetProbeHit, AssetSet, AssetTarget, AssetTrigger } from "@ycb/contracts";
import type { Upload } from "../../../platform/upload";
import type { LabelKind } from "../domain/asset-set";
import { MentionIndex } from "../domain/mentions";
import { AssetSetDirectory } from "../infrastructure/asset-sets/asset-set.directory";
import { RemoteImage } from "../infrastructure/asset-sets/remote-image";

/** Текст відео, у якому шукаються назви. */
export type AssetSources = {
  title: string;
  description: string;
  /** Начитка з часом початку кожного речення — сценам треба знати, коли назву вимовлено. */
  sentences: { start: number; text: string }[];
  /** Сценарій одним текстом — там, де таймінгів немає (мініатюра). */
  script: string;
};

export type PickedFile = {
  file: AssetFile;
  /** Як файл назвати моделі: перша з його назв. */
  label: string;
  /** Секунди початку речень, де назву вимовлено; для `always` — порожньо. */
  times: number[];
  inTitle: boolean;
  inDescription: boolean;
  /** Скільки разів згадано в сценарії. */
  count: number;
};

export type PickedSet = {
  id: string;
  name: string;
  trigger: AssetTrigger;
  /** Інструкція набору для цього кроку. */
  prompt: string;
  files: PickedFile[];
};

/** Що з бібліотеки піде мініатюрі: набори з файлами за вагою і скільки знайдено всього. */
export type ThumbPlan = { sets: PickedSet[]; found: number };

/** Файли плану, готові моделі: шляхи референсів, їхні назви й дописка до промпту. */
export type ThumbLibraryRefs = { refs: string[]; labels: string[]; note: string };

/**
 * Бібліотека наборів: сторінка править набори, кроки беруть із них файли.
 *
 * Що саме взяти, вирішує тут збіг назв, а не модель: так модель не бачить
 * сотні зайвих файлів, мініатюра вкладається в ліміт референсів, а сцени
 * знають секунду, на якій назву вимовлено.
 */
@Injectable()
export class AssetLibraryService {
  constructor(private readonly dir: AssetSetDirectory) {}

  list(): Promise<AssetSet[]> {
    return this.dir.list();
  }

  async create(raw: unknown): Promise<AssetSet[]> {
    await this.dir.create(raw);
    return this.list();
  }

  async update(id: string, raw: unknown): Promise<AssetSet[]> {
    await this.dir.update(id, raw);
    return this.list();
  }

  async remove(id: string): Promise<AssetSet[]> {
    await this.dir.remove(id);
    return this.list();
  }

  async addFile(id: string, file: Upload): Promise<AssetSet[]> {
    await this.dir.saveFile(id, file);
    return this.list();
  }

  /** Картинка, перетягнута зі сторінки в браузері: є лише її адреса й підпис. */
  async addFileFromUrl(id: string, url: string, hint: string, maxBytes: number): Promise<AssetSet[]> {
    return this.addFile(id, await RemoteImage.fetch(url, hint, maxBytes));
  }

  /** Свій файл на місце наявного — з тими самими назвами. */
  async replaceFile(id: string, name: string, file: Upload): Promise<AssetSet[]> {
    await this.dir.replaceFile(id, name, file);
    return this.list();
  }

  async replaceFileFromUrl(id: string, name: string, url: string, hint: string, maxBytes: number): Promise<AssetSet[]> {
    return this.replaceFile(id, name, await RemoteImage.fetch(url, hint, maxBytes));
  }

  async removeFile(id: string, name: string): Promise<AssetSet[]> {
    if (!(await this.dir.removeFile(id, name))) throw new Error("немає такого файлу в наборі");
    return this.list();
  }

  async setAliases(id: string, name: string, aliases: unknown): Promise<AssetSet[]> {
    await this.dir.setAliases(id, name, aliases);
    return this.list();
  }

  /** Теги (емоції) чи категорії файлу — мітки для пошуку на сторінці. */
  async setLabels(id: string, name: string, kind: LabelKind, labels: unknown): Promise<AssetSet[]> {
    await this.dir.setLabels(id, name, kind, labels);
    return this.list();
  }

  /** Що знайшлося б у цьому тексті — з усіх наборів, ввімкнені вони чи ні. */
  async probe(text: string): Promise<AssetProbeHit[]> {
    const hits: AssetProbeHit[] = [];
    for (const set of await this.list()) {
      const counts = AssetLibraryService.index(set.files).count(text);
      for (const file of set.files) {
        const count = counts.get(file.name);
        if (count) hits.push({ set: set.name, file: file.name, label: file.aliases[0] ?? file.name, count });
      }
    }
    return hits.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }

  /**
   * Файли для кроку: з наборів, підкладених цьому кроку, — усі (`always`) або
   * ті, чию назву знайдено в назві, описі чи сценарії (`mention`); `never` — жодного.
   * Сценам — у порядку появи, мініатюрі — за вагою: назва відео, опис, частота.
   */
  async pick(target: AssetTarget, src: AssetSources): Promise<PickedSet[]> {
    const out: PickedSet[] = [];
    for (const set of await this.list()) {
      const use = set[target];
      if (!use.on || set.trigger === "never" || set.files.length === 0) continue;
      const files =
        set.trigger === "always"
          ? set.files.map((file) => AssetLibraryService.bare(file))
          : AssetLibraryService.mentioned(set.files, src);
      if (files.length === 0) continue;
      const order = target === "scenes" ? AssetLibraryService.byTime : AssetLibraryService.byWeight;
      out.push({ id: set.id, name: set.name, trigger: set.trigger, prompt: use.prompt, files: files.sort(order) });
    }
    return out;
  }

  /** Файл, який можна дати моделі картинок: SVG — растровою копією. */
  raster(set: string, file: AssetFile, signal?: AbortSignal): Promise<string> {
    return this.dir.raster(set, file, signal);
  }

  /**
   * Де шукати назви для мініатюри: тексти задачі й напис із промпту — те, що
   * в ньому взято в лапки. `Top text: "AMD"` дає знак AMD, хоч би про що було
   * відео. Увесь промпт не годиться: «YouTube thumbnail» у кожному шаблоні
   * підкладав би знак YouTube до кожного кадру. Так рахують і крок, і
   * пісочниця — вона показує рівно те, що піде на кроці.
   */
  static thumbSources(job: { title: string; description: string; script: string }, prompt: string): AssetSources {
    const caption = [...prompt.matchAll(/["«“]([^"«»“”\n]{1,80})["»”]/g)].map((m) => m[1]!.trim());
    return {
      title: job.title,
      description: job.description,
      sentences: [],
      script: [job.script, ...caption].filter((text) => text.trim()).join("\n\n"),
    };
  }

  /** Усі файли для мініатюри, за вагою; скільки з них піде, вирішує `fit`. */
  async thumbPlan(src: AssetSources): Promise<ThumbPlan> {
    const sets = await this.pick("thumb", src);
    return { sets, found: sets.reduce((n, set) => n + set.files.length, 0) };
  }

  /** Перші `room` файлів плану — стільки, скільки лишилось місць у ліміті моделі. */
  static fit(plan: ThumbPlan, room: number): ThumbPlan {
    let left = Math.max(room, 0);
    const sets: PickedSet[] = [];
    for (const set of plan.sets) {
      const files = set.files.slice(0, left);
      left -= files.length;
      if (files.length) sets.push({ ...set, files });
    }
    return { sets, found: plan.found };
  }

  /**
   * Файли плану — референсами після `first` своїх, SVG растровою копією.
   * Промпт дізнається, котра картинка що: інакше модель бачить лише «ще кілька
   * картинок» і не знає, котра з них логотип OpenAI. Файл, що не
   * розтеризувався, пропускається, а `warn` каже котрий.
   */
  async thumbRefs(
    plan: ThumbPlan,
    first: number,
    signal: AbortSignal | undefined,
    warn: (message: string) => void,
  ): Promise<ThumbLibraryRefs> {
    const refs: string[] = [];
    const labels: string[] = [];
    const blocks: string[] = [];
    for (const set of plan.sets) {
      const taken: string[] = [];
      for (const pick of set.files) {
        try {
          refs.push(await this.raster(set.id, pick.file, signal));
        } catch (error) {
          if (signal?.aborted) throw error;
          warn(`«${pick.label}» не пішов референсом: ${error instanceof Error ? error.message : String(error)}`);
          continue;
        }
        labels.push(pick.label);
        taken.push(`image ${first + refs.length} — ${pick.label}`);
      }
      if (taken.length) blocks.push(`From the «${set.name}» set: ${taken.join("; ")}.${set.prompt ? `\n${set.prompt}` : ""}`);
    }
    if (labels.length === 0) return { refs: [], labels: [], note: "" };
    return {
      refs,
      labels,
      note:
        "\n\nReference images from the channel library, numbered in the order they are attached:\n" +
        blocks.join("\n\n"),
    };
  }

  private static mentioned(files: AssetFile[], src: AssetSources): PickedFile[] {
    const index = AssetLibraryService.index(files);
    if (index.empty) return [];
    const title = index.count(src.title);
    const description = index.count(src.description);
    const times = new Map<string, number[]>();
    const counts = new Map<string, number>();

    if (src.sentences.length) {
      for (const sentence of src.sentences) {
        for (const [key, n] of index.count(sentence.text)) {
          counts.set(key, (counts.get(key) ?? 0) + n);
          times.set(key, [...(times.get(key) ?? []), sentence.start]);
        }
      }
    } else {
      for (const [key, n] of index.count(src.script)) counts.set(key, n);
    }

    return files.flatMap((file): PickedFile[] => {
      const picked = {
        ...AssetLibraryService.bare(file),
        times: times.get(file.name) ?? [],
        inTitle: title.has(file.name),
        inDescription: description.has(file.name),
        count: counts.get(file.name) ?? 0,
      };
      return picked.count || picked.inTitle || picked.inDescription ? [picked] : [];
    });
  }

  private static index(files: AssetFile[]): MentionIndex {
    return new MentionIndex(files.map((f) => ({ key: f.name, aliases: f.aliases })));
  }

  private static bare(file: AssetFile): PickedFile {
    return {
      file,
      label: file.aliases[0] ?? file.name,
      times: [],
      inTitle: false,
      inDescription: false,
      count: 0,
    };
  }

  private static byTime(a: PickedFile, b: PickedFile): number {
    const first = (f: PickedFile) => f.times[0] ?? Number.POSITIVE_INFINITY;
    return first(a) - first(b) || a.label.localeCompare(b.label);
  }

  private static byWeight(a: PickedFile, b: PickedFile): number {
    return (
      Number(b.inTitle) - Number(a.inTitle) ||
      Number(b.inDescription) - Number(a.inDescription) ||
      b.count - a.count ||
      a.label.localeCompare(b.label)
    );
  }
}
