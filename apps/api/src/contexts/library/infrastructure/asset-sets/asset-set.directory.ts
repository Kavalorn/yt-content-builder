import { Injectable } from "@nestjs/common";
import type { AssetFile, AssetSet, AssetSetInput, AssetTone } from "@ycb/contracts";
import { mkdir, readdir, readFile, rm, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { assetLibraryDir } from "../../../../platform/config";
import { exists, writeFile } from "../../../../platform/files";
import { svgToPng } from "../../../../platform/raster";
import type { Upload } from "../../../../platform/upload";
import { AssetSetRules, SvgTone, type AssetManifest, type LabelKind } from "../../domain/asset-set";

const LABEL_KINDS: readonly LabelKind[] = ["tags", "categories"];

/** Сторона растрової копії SVG: моделі картинок більшого не треба. */
const RASTER_SIDE = 1024;
/** `exists` платформи — лише про файли. */
const isDir = (target: string): Promise<boolean> =>
  stat(target).then(
    (s) => s.isDirectory(),
    () => false,
  );

/** Тло під знак — те, на якому його видно. */
const PLATE: Record<AssetTone, string> = { dark: "#ffffff", color: "#ffffff", light: "#1a1e23" };

/**
 * Бібліотека на диску: тека на набір, у ній файли й `set.json` з
 * налаштуваннями. Тека — одиниця, яку можна скопіювати на іншу машину чи
 * наповнити руками: файл, кинутий у неї повз сторінку, теж набору належить.
 */
@Injectable()
export class AssetSetDirectory {
  readonly root = assetLibraryDir;

  async list(): Promise<AssetSet[]> {
    let entries;
    try {
      entries = await readdir(this.root, { withFileTypes: true });
    } catch {
      return [];
    }
    const ids = entries
      .filter((e) => e.isDirectory() && AssetSetRules.safeId(e.name))
      .map((e) => e.name)
      .sort();
    const sets = await Promise.all(ids.map((id) => this.read(id)));
    return sets.sort((a, b) => a.name.localeCompare(b.name, "uk"));
  }

  async get(id: string): Promise<AssetSet | null> {
    const safe = AssetSetRules.safeId(id);
    if (!safe || !(await isDir(this.dir(safe)))) return null;
    return this.read(safe);
  }

  async create(raw: unknown): Promise<string> {
    const input = AssetSetRules.normalize(raw);
    await mkdir(this.root, { recursive: true });
    const taken = new Set((await readdir(this.root).catch(() => [] as string[])).map((n) => n.toLowerCase()));
    const id = AssetSetRules.folder(input.name, taken);
    await mkdir(this.dir(id), { recursive: true });
    await this.writeManifest(id, { ...input, aliases: {}, tags: {}, categories: {} });
    return id;
  }

  async update(id: string, raw: unknown): Promise<void> {
    const manifest = await this.manifest(await this.need(id));
    await this.writeManifest(id, { ...manifest, ...AssetSetRules.normalize(raw) });
  }

  /** Набір знаків брендів; немає — заводиться такий, що йде сценам за згадкою. */
  async logoSet(): Promise<string> {
    const sets = await this.list();
    const known = sets.find((s) => s.id === "logos") ?? sets.find((s) => AssetSetRules.isLogoSet(s));
    if (known) return known.id;
    return this.create({ name: "Логотипи", trigger: "mention", scenes: { on: true, prompt: "" }, thumb: { on: false, prompt: "" } });
  }

  /** Тека зі всіма файлами — назавжди: сторінка питає підтвердження до цього. */
  async remove(id: string): Promise<void> {
    await rm(this.dir(await this.need(id)), { recursive: true, force: true });
  }

  /** Збіг імен не перезаписує мовчки — дописується число. */
  async saveFile(id: string, file: Upload): Promise<string> {
    const dir = this.dir(await this.need(id));
    const name = AssetSetRules.safeFile(file.name);
    if (!name) throw new Error("файл набору має бути svg, png, jpg або webp");
    const ext = path.extname(name);
    const base = name.slice(0, name.length - ext.length);
    let unique = name;
    for (let i = 2; await exists(path.join(dir, unique)); i++) unique = `${base}-${i}${ext}`;
    await writeFile(path.join(dir, unique), file.bytes);
    return unique;
  }

  /**
   * Інший файл на місце наявного — з тими самими назвами й мітками: сцени
   * знайдуть його за тим самим збігом. Ім'я лишається, міняється хіба
   * розширення; новий не записався — старий повертається на місце.
   */
  async replaceFile(id: string, rawName: string, file: Upload): Promise<string> {
    const set = await this.get(await this.need(id));
    const old = set?.files.find((f) => f.name === AssetSetRules.safeFile(rawName));
    if (!set || !old) throw new Error("немає такого файлу в наборі");
    const ext = path.extname(AssetSetRules.safeFile(file.name) ?? "").toLowerCase();
    if (!ext) throw new Error("файл набору має бути svg, png, jpg або webp");

    const backup = await readFile(old.path);
    // Спершу геть старий: інакше новий з тим самим ім'ям ліг би поруч як `-2`.
    await this.removeFile(set.id, old.name);
    try {
      const saved = await this.saveFile(set.id, { ...file, name: `${path.basename(old.name, path.extname(old.name))}${ext}` });
      await this.setAliases(set.id, saved, old.aliases);
      await this.keepLabels(set.id, saved, old);
      return saved;
    } catch (error) {
      const back = await this.saveFile(set.id, { name: old.name, size: backup.length, bytes: backup });
      if (!old.auto) await this.setAliases(set.id, back, old.aliases);
      await this.keepLabels(set.id, back, old);
      throw error;
    }
  }

  private async keepLabels(id: string, name: string, old: AssetFile): Promise<void> {
    for (const kind of LABEL_KINDS) if (old[kind].length) await this.setLabels(id, name, kind, old[kind]);
  }

  async removeFile(id: string, rawName: string): Promise<boolean> {
    const dir = this.dir(await this.need(id));
    const name = AssetSetRules.safeFile(rawName);
    if (!name) return false;
    try {
      await unlink(path.join(dir, name));
    } catch {
      return false;
    }
    await rm(this.rasterPath(id, name), { force: true });
    const manifest = await this.manifest(id);
    if (manifest.aliases[name] || manifest.tags[name] || manifest.categories[name]) {
      const without = (map: Record<string, string[]>) => {
        const { [name]: _gone, ...rest } = map;
        return rest;
      };
      await this.writeManifest(id, {
        ...manifest,
        aliases: without(manifest.aliases),
        tags: without(manifest.tags),
        categories: without(manifest.categories),
      });
    }
    return true;
  }

  /** Порожній список — назад до назв з імені файлу. */
  async setAliases(id: string, rawName: string, raw: unknown): Promise<void> {
    const dir = this.dir(await this.need(id));
    const name = AssetSetRules.safeFile(rawName);
    if (!name || !(await exists(path.join(dir, name)))) throw new Error("немає такого файлу в наборі");
    const manifest = await this.manifest(id);
    const aliases = AssetSetRules.aliases(raw);
    const { [name]: _old, ...rest } = manifest.aliases;
    await this.writeManifest(id, { ...manifest, aliases: aliases.length ? { ...rest, [name]: aliases } : rest });
  }

  /** Теги чи категорії файлу; порожній список — їх у файлу немає. */
  async setLabels(id: string, rawName: string, kind: LabelKind, raw: unknown): Promise<void> {
    const dir = this.dir(await this.need(id));
    const name = AssetSetRules.safeFile(rawName);
    if (!name || !(await exists(path.join(dir, name)))) throw new Error("немає такого файлу в наборі");
    const manifest = await this.manifest(id);
    const labels = AssetSetRules.tags(raw);
    const { [name]: _old, ...rest } = manifest[kind];
    await this.writeManifest(id, { ...manifest, [kind]: labels.length ? { ...rest, [name]: labels } : rest });
  }

  /**
   * Файл, який можна дати моделі картинок: растровий — як є, SVG — копією PNG
   * на тлі, де знак видно. Копія живе поруч у `.raster/` і перезнімається,
   * коли SVG новіший за неї.
   */
  async raster(set: string, file: AssetFile, signal?: AbortSignal): Promise<string> {
    if (AssetSetRules.isRaster(file.name)) return file.path;
    const out = this.rasterPath(set, file.name);
    const [src, copy] = await Promise.all([stat(file.path), stat(out).catch(() => null)]);
    if (copy && copy.mtimeMs >= src.mtimeMs) return out;
    await mkdir(path.dirname(out), { recursive: true });
    const svg = await readFile(file.path, "utf8");
    await svgToPng(svg, out, { size: RASTER_SIDE, background: PLATE[file.tone ?? "color"], signal });
    return out;
  }

  private async read(id: string): Promise<AssetSet> {
    const manifest = await this.manifest(id);
    const dir = this.dir(id);
    const names = (await readdir(dir).catch(() => [] as string[])).filter((n) => AssetSetRules.isFile(n)).sort();
    const files = await Promise.all(
      names.map((name) =>
        this.file(dir, name, manifest.aliases[name], {
          tags: manifest.tags[name] ?? [],
          categories: manifest.categories[name] ?? [],
        }),
      ),
    );
    return { id, name: manifest.name, trigger: manifest.trigger, scenes: manifest.scenes, thumb: manifest.thumb, files };
  }

  private async file(
    dir: string,
    name: string,
    aliases: string[] | undefined,
    labels: Record<LabelKind, string[]>,
  ): Promise<AssetFile> {
    const full = path.join(dir, name);
    const bytes = await stat(full)
      .then((s) => s.size)
      .catch(() => 0);
    let title: string | null = null;
    let tone: AssetTone | null = null;
    if (name.toLowerCase().endsWith(".svg")) {
      const svg = await readFile(full, "utf8").catch(() => "");
      title = SvgTone.title(svg);
      tone = svg ? SvgTone.of(svg) : null;
    }
    return aliases?.length
      ? { name, path: full, bytes, aliases, auto: false, ...labels, tone }
      : { name, path: full, bytes, aliases: AssetSetRules.autoAliases(name, title), auto: true, ...labels, tone };
  }

  private async manifest(id: string): Promise<AssetManifest> {
    const raw = await readFile(path.join(this.dir(id), AssetSetRules.MANIFEST), "utf8").catch(() => null);
    let parsed: unknown = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      /* кривий set.json — набір з типовими налаштуваннями, файли на місці */
    }
    return AssetSetRules.manifest(parsed, id);
  }

  /** Порожні мітки не пишуться: набори, яким вони ні до чого, лишаються такими, як були. */
  private async writeManifest(id: string, manifest: AssetManifest): Promise<void> {
    const out: Partial<AssetManifest> = { ...manifest };
    for (const kind of LABEL_KINDS) if (Object.keys(manifest[kind]).length === 0) delete out[kind];
    await writeFile(path.join(this.dir(id), AssetSetRules.MANIFEST), `${JSON.stringify(out, null, 2)}\n`);
  }

  private async need(id: string): Promise<string> {
    const safe = AssetSetRules.safeId(id);
    if (!safe || !(await isDir(this.dir(safe)))) throw new Error("немає такого набору");
    return safe;
  }

  private dir(id: string): string {
    return path.join(this.root, id);
  }

  private rasterPath(id: string, name: string): string {
    return path.join(this.dir(id), AssetSetRules.RASTER_DIR, `${name}.png`);
  }
}
