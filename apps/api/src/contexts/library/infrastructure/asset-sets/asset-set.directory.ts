import { Injectable } from "@nestjs/common";
import type { AssetFile, AssetSet, AssetSetInput, AssetTone } from "@ycb/contracts";
import { mkdir, readdir, readFile, rm, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { assetLibraryDir } from "../../../../platform/config";
import { exists, writeFile } from "../../../../platform/files";
import { svgToPng } from "../../../../platform/raster";
import type { Upload } from "../../../../platform/upload";
import { AssetSetRules, SvgTone, type AssetManifest } from "../../domain/asset-set";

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
    await this.writeManifest(id, { ...input, aliases: {} });
    return id;
  }

  async update(id: string, raw: unknown): Promise<void> {
    const manifest = await this.manifest(await this.need(id));
    await this.writeManifest(id, { ...manifest, ...AssetSetRules.normalize(raw) });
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
    if (manifest.aliases[name]) {
      const { [name]: _gone, ...rest } = manifest.aliases;
      await this.writeManifest(id, { ...manifest, aliases: rest });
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
    const files = await Promise.all(names.map((name) => this.file(dir, name, manifest.aliases[name])));
    return { id, name: manifest.name, trigger: manifest.trigger, scenes: manifest.scenes, thumb: manifest.thumb, files };
  }

  private async file(dir: string, name: string, aliases: string[] | undefined): Promise<AssetFile> {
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
      ? { name, path: full, bytes, aliases, auto: false, tone }
      : { name, path: full, bytes, aliases: AssetSetRules.autoAliases(name, title), auto: true, tone };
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

  private async writeManifest(id: string, manifest: AssetManifest): Promise<void> {
    await writeFile(path.join(this.dir(id), AssetSetRules.MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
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
