import path from "node:path";
import { Injectable } from "@nestjs/common";
import type { AssetFile, AssetSet } from "@ycb/contracts";
import { ModelCallService, type CallContext } from "../../assistant/public-api";
import { AssetSetRules } from "../domain/asset-set";
import { BrandNames, BrandPrompt, BrandReply, type BrandLogo, type BrandRequest } from "../domain/brand-logo";
import { MentionIndex } from "../domain/mentions";
import { AssetSetDirectory } from "../infrastructure/asset-sets/asset-set.directory";
import { LogoSources, type FoundLogo } from "../infrastructure/logos/logo-sources";

/** Набір, куди лягають знайдені знаки, — той самий, що вже тримає логотипи. */
const LOGO_SET = "logos";
const LOGO_SET_NAME = "Логотипи";
const TIMEOUT_MS = 300_000;

/** Текст відео, у якому шукаються бренди. */
export type BrandVideo = {
  title: string;
  /** Сценарій — те саме, з чим сцени звіряють назви. */
  script: string;
  /** Тека каналу: виклик іде з неї, як і решта викликів задачі. */
  cwd: string;
};

type LibraryHit = { set: AssetSet; file: AssetFile };

/**
 * Знаки брендів, яких у бібліотеці ще немає, — самі, на кроці «Розкладка
 * ассетів», до сцен.
 *
 * Модель лише каже, чий знак показати і як бренд названо в тексті: у словах
 * вона сильніша за збіг назв («G P T six Astra» — це OpenAI, «Inception V
 * three» — Google). Знак шукає й кладе сервер, і кладе в набір із назвами з
 * тексту — тож сцени підхоплять його звичайним збігом, як і решту бібліотеки.
 */
@Injectable()
export class BrandLogoService {
  constructor(
    private readonly calls: ModelCallService,
    private readonly dir: AssetSetDirectory,
    private readonly sources: LogoSources,
  ) {}

  async forVideo(ctx: CallContext, video: BrandVideo, log: (line: string) => void = () => {}): Promise<BrandLogo[]> {
    const sets = await this.dir.list();
    const res = await this.calls.call(ctx, "brand-logos", null, {
      prompt: BrandPrompt.build({
        title: video.title,
        script: video.script,
        library: sets.flatMap((set) => set.files.map((f) => ({ file: f.name, aliases: f.aliases }))),
      }),
      profile: "publish",
      needs: "text",
      tools: "none",
      cwd: video.cwd,
      timeoutMs: TIMEOUT_MS,
    });
    const brands = BrandReply.parse(res.result);
    log(`брендів у тексті: ${brands.length}${brands.length ? ` — ${brands.map((b) => b.name).join(", ")}` : ""}`);

    const out: BrandLogo[] = [];
    for (const brand of brands) {
      if (ctx.signal.aborted) throw ctx.signal.reason;
      let result: BrandLogo;
      try {
        result = await this.resolve(brand, video.script, ctx.signal);
      } catch (error) {
        if (ctx.signal.aborted) throw error;
        result = { name: brand.name, status: "failed", aliases: [], why: error instanceof Error ? error.message : String(error) };
      }
      log(BrandLogoService.line(result));
      out.push(result);
    }
    return out;
  }

  private async resolve(brand: BrandRequest, text: string, signal: AbortSignal): Promise<BrandLogo> {
    // Назви, які справді є в тексті: лише за ними сцени знак і підкладуть.
    // Повтори — геть тим самим правилом, що й у бібліотеці: «NVIDIA» і «N VIDIA» — одна назва.
    const said = AssetSetRules.aliases([brand.name, ...brand.aliases]).filter((alias) =>
      BrandLogoService.mentioned([alias], text),
    );
    if (said.length === 0) {
      return { name: brand.name, status: "failed", aliases: [], why: "жодної з назв у тексті не знайшлось" };
    }

    // Список наборів — щоразу заново: попередній бренд міг щойно додати файл.
    const hit = this.libraryHit(brand, await this.dir.list());
    if (hit) return this.link(brand, hit, said, text);

    const why: string[] = [];
    const slugs = [...new Set([...brand.simpleIcons, BrandNames.slug(brand.name)].filter(Boolean))];
    for (const attempt of [
      () => this.sources.simpleIcons(slugs).then((r) => ({ r, label: "Simple Icons" })),
      () => this.sources.wikidata(brand.wikipedia, brand.name, signal).then((r) => ({ r, label: "Wikidata" })),
      () => this.sources.site(brand.domain, signal).then((r) => ({ r, label: "сайт" })),
    ]) {
      const { r, label } = await attempt();
      if ("found" in r) return this.add(brand, r.found, said);
      why.push(`${label}: ${r.why}`);
    }
    return { name: brand.name, status: "failed", aliases: said, why: why.join(" · ") };
  }

  /** Знак уже в бібліотеці. Текст називає бренд інакше — дописуємо назву, щоб сцени його знайшли. */
  private async link(brand: BrandRequest, hit: LibraryHit, said: string[], text: string): Promise<BrandLogo> {
    const file = { set: hit.set.id, name: hit.file.name, path: hit.file.path };
    const known = hit.file.aliases.filter((alias) => BrandLogoService.mentioned([alias], text));
    if (known.length) return { name: brand.name, status: "exists", aliases: known, file };
    await this.dir.setAliases(hit.set.id, hit.file.name, [...hit.file.aliases, ...said]);
    return { name: brand.name, status: "linked", aliases: said, file };
  }

  private async add(brand: BrandRequest, found: FoundLogo, said: string[]): Promise<BrandLogo> {
    const set = await this.logoSet();
    const ext = path.extname(found.upload.name).toLowerCase();
    // Ім'я з Simple Icons — їхній slug, як у решти бібліотеки; інше — slug назви бренду.
    const stem = found.source === "simple-icons" ? path.basename(found.upload.name, ext) : BrandNames.slug(brand.name) || "logo";
    const saved = await this.dir.saveFile(set, { ...found.upload, name: `${stem}${ext}` });
    await this.dir.setAliases(set, saved, AssetSetRules.aliases([brand.name, ...said]));
    return {
      name: brand.name,
      status: "added",
      aliases: said,
      source: found.source,
      file: { set, name: saved, path: path.join(this.dir.root, set, saved) },
    };
  }

  /**
   * Файл, який уже є знаком цього бренду, — тоді нового не шукаємо: той, що
   * назвала модель; той, чия назва збігається з назвою бренду; той, чиє ім'я —
   * slug бренду (`nextdotjs.svg`). Назва з тексту («G P T») для цього не
   * годиться — вона може належати й чомусь іншому.
   */
  private libraryHit(brand: BrandRequest, sets: AssetSet[]): LibraryHit | null {
    const all = sets.flatMap((set) => set.files.map((file) => ({ set, file })));
    const named = brand.existing ? all.find((h) => h.file.name.toLowerCase() === brand.existing!.toLowerCase()) : undefined;
    if (named) return named;
    const key = MentionIndex.key(brand.name);
    const byName = all.find((h) => h.file.aliases.some((alias) => MentionIndex.key(alias) === key));
    if (byName) return byName;
    const slugs = new Set([BrandNames.slug(brand.name), ...brand.simpleIcons].filter(Boolean));
    return all.find((h) => slugs.has(BrandNames.slug(path.basename(h.file.name, path.extname(h.file.name))))) ?? null;
  }

  /** Знайшовся б цей набір назв у тексті тим самим збігом, яким його шукають сцени. */
  private static mentioned(aliases: string[], text: string): boolean {
    return new MentionIndex([{ key: "brand", aliases }]).count(text).size > 0;
  }

  /** Набір знаків; немає — заводиться такий, що йде сценам за згадкою. */
  private async logoSet(): Promise<string> {
    const sets = await this.dir.list();
    const known = sets.find((s) => s.id === LOGO_SET) ?? sets.find((s) => s.trigger === "mention" && /лого|logo/i.test(s.name));
    if (known) return known.id;
    return this.dir.create({ name: LOGO_SET_NAME, trigger: "mention", scenes: { on: true, prompt: "" }, thumb: { on: false, prompt: "" } });
  }

  private static line(b: BrandLogo): string {
    const said = b.aliases.length ? ` (${b.aliases.join(", ")})` : "";
    switch (b.status) {
      case "added":
        return `${b.name}${said}: додано ${b.file!.name} з ${b.source}`;
      case "linked":
        return `${b.name}: уже був ${b.file!.name}, дописано назви${said}`;
      case "exists":
        return `${b.name}: уже був ${b.file!.name}`;
      case "failed":
        return `${b.name}${said}: не знайшовся — ${b.why}`;
    }
  }
}
