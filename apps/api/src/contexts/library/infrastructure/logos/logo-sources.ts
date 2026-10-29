import { Injectable } from "@nestjs/common";
import { publicUrlProblem } from "../../../../platform/net-guard";
import type { Upload } from "../../../../platform/upload";
import type { LogoSource } from "../../domain/brand-logo";
import { RemoteImage } from "../asset-sets/remote-image";

/** Знак більший за це — уже не знак, а плакат. */
const LOGO_MAX_BYTES = 5_000_000;
const TIMEOUT_MS = 15_000;
const PAGE_MAX_BYTES = 1_500_000;
const MAX_REDIRECTS = 5;
/** Wikidata відповідає «too many requests» на кілька запитів поспіль. */
const WIKIDATA_GAP_MS = 400;
const WIKIDATA_RETRY_MS = 3_000;
/** Растр із Commons — копією такої ширини: оригінал буває на п'ять тисяч пікселів. */
const COMMONS_WIDTH = 512;
/** Іконка сайту, дрібніша за це, у кадрі розпливеться. */
const ICON_MIN_SIDE = 120;

/** Wikimedia просить себе назвати; пошта людини сюди не йде. */
const WIKI_AGENT = "yt-content-builder/0.1 (logo lookup in a local video tool)";
const BROWSER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";

export type FoundLogo = { upload: Upload; source: LogoSource; url: string };

/** Пошук в одному джерелі: знак або причина, чому його там немає. */
export type LogoAttempt = { found: FoundLogo } | { why: string };

type WikiClaim = { rank?: string; mainsnak?: { datavalue?: { value?: unknown } } };
type WikiEntities = { entities?: Record<string, { missing?: string; claims?: Record<string, WikiClaim[]> }> };

/**
 * Звідки береться знак бренду, від найкращого до запасного.
 *
 * Simple Icons — той самий набір, з якого складено бібліотеку: чистий SVG у
 * фірмовому кольорі. Wikidata — властивість «логотип» (P154) з файлом на
 * Commons: там є й те, чого Simple Icons не тримає (OpenAI, університети,
 * лікарні). Сайт бренду — іконка зі сторінки: SVG або `apple-touch-icon`.
 */
@Injectable()
export class LogoSources {
  private wikidataAt = 0;

  async simpleIcons(slugs: string[]): Promise<LogoAttempt> {
    for (const slug of slugs) {
      const url = `https://cdn.simpleicons.org/${slug}`;
      try {
        return { found: { upload: await RemoteImage.fetch(url, slug, LOGO_MAX_BYTES), source: "simple-icons", url } };
      } catch (error) {
        if (!/відповів 404/.test(LogoSources.message(error))) return { why: LogoSources.message(error) };
      }
    }
    return { why: slugs.length ? `немає (${slugs.join(", ")})` : "немає" };
  }

  /** За назвою статті Вікіпедії; немає статті — пошуком за назвою бренду. */
  async wikidata(article: string | null, name: string, signal: AbortSignal): Promise<LogoAttempt> {
    try {
      let file = article ? await this.logoByArticle(article, signal) : null;
      if (file === null) file = await this.logoBySearch(name, signal);
      if (!file) return { why: "без знаку" };
      const raster = !/\.svg$/i.test(file);
      const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}${raster ? `?width=${COMMONS_WIDTH}` : ""}`;
      return { found: { upload: await RemoteImage.fetch(url, name, LOGO_MAX_BYTES), source: "wikidata", url } };
    } catch (error) {
      if (signal.aborted) throw error;
      return { why: LogoSources.message(error) };
    }
  }

  /** Іконка з головної сторінки сайту: SVG — найкраща, растр — не дрібніший за ~120 px. */
  async site(domain: string | null, signal: AbortSignal): Promise<LogoAttempt> {
    if (!domain) return { why: "сайт невідомий" };
    try {
      const page = await LogoSources.page(`https://${domain}/`, signal);
      const icons = LogoSources.icons(page.html, page.url);
      icons.push(new URL("/apple-touch-icon.png", page.url).toString());
      for (const url of [...new Set(icons)]) {
        try {
          const upload = await RemoteImage.fetch(url, domain, LOGO_MAX_BYTES);
          const side = LogoSources.pngWidth(upload.bytes);
          if (side !== null && side < ICON_MIN_SIDE) continue;
          return { found: { upload, source: "site", url } };
        } catch {
          if (signal.aborted) throw signal.reason;
        }
      }
      return { why: `${domain}: придатної іконки немає` };
    } catch (error) {
      if (signal.aborted) throw error;
      return { why: LogoSources.message(error) };
    }
  }

  /** Картинка за адресою, яку назвав Claude: ті самі межі, що й для знайденого тут, — до 5 МБ, растр не дрібніший за ~120 px. */
  async image(url: string, hint: string): Promise<Upload> {
    const upload = await RemoteImage.fetch(url, hint, LOGO_MAX_BYTES);
    const side = LogoSources.pngWidth(upload.bytes);
    if (side !== null && side < ICON_MIN_SIDE) throw new Error(`замала: ${side} px`);
    return upload;
  }

  /**
   * Іконки, оголошені в `<link rel="…icon…">`, від найкращої: SVG, далі
   * найбільша за `sizes`. `.ico` не беремо — бібліотека його не читає.
   */
  static icons(html: string, base: string): string[] {
    const scored: { url: string; score: number }[] = [];
    for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
      const rel = LogoSources.attr(tag, "rel")?.toLowerCase() ?? "";
      const href = LogoSources.attr(tag, "href");
      if (!href || !/\bicon\b|apple-touch-icon/.test(rel) || /\.ico(\?|$)/i.test(href)) continue;
      let url: string;
      try {
        url = new URL(href, base).toString();
      } catch {
        continue;
      }
      const type = LogoSources.attr(tag, "type")?.toLowerCase() ?? "";
      const svg = type.includes("svg") || /\.svg(\?|$)/i.test(href);
      const sizes = (LogoSources.attr(tag, "sizes") ?? "").match(/\d+/g)?.map(Number) ?? [];
      // Маска Safari — одноколірна: краще, ніж нічого, але гірша за будь-який кольоровий знак.
      const score = svg ? (rel.includes("mask-icon") ? ICON_MIN_SIDE : 1000) : Math.max(0, ...sizes) || (rel.includes("apple") ? 180 : 0);
      if (svg || score >= ICON_MIN_SIDE) scored.push({ url, score });
    }
    return scored.sort((a, b) => b.score - a.score).map((s) => s.url);
  }

  /** Ширина PNG із заголовка; не PNG — `null`, перевірити нічим. */
  static pngWidth(bytes: Buffer): number | null {
    if (bytes.length < 24 || bytes.toString("latin1", 1, 4) !== "PNG") return null;
    return bytes.readUInt32BE(16);
  }

  /** Файл знаку з P154 сутності, прив'язаної до статті. Статті немає — `null`, є без знаку — `""`. */
  private async logoByArticle(article: string, signal: AbortSignal): Promise<string | null> {
    const data = await this.wikidataJson<WikiEntities>(
      { action: "wbgetentities", sites: "enwiki", titles: article, props: "claims", normalize: "1" },
      signal,
    );
    const entity = Object.values(data.entities ?? {})[0];
    if (!entity || entity.missing !== undefined) return null;
    return LogoSources.logoClaim(entity.claims) ?? "";
  }

  private async logoBySearch(name: string, signal: AbortSignal): Promise<string | null> {
    const found = await this.wikidataJson<{ search?: { id: string }[] }>(
      { action: "wbsearchentities", search: name, language: "en", type: "item", limit: "3" },
      signal,
    );
    const ids = (found.search ?? []).map((s) => s.id);
    if (ids.length === 0) return null;
    const data = await this.wikidataJson<WikiEntities>({ action: "wbgetentities", ids: ids.join("|"), props: "claims" }, signal);
    // У порядку пошуку: перший збіг — найімовірніший.
    for (const id of ids) {
      const file = LogoSources.logoClaim(data.entities?.[id]?.claims);
      if (file) return file;
    }
    return null;
  }

  /** Знак із рангом «бажаний», інакше перший чинний. */
  private static logoClaim(claims: Record<string, WikiClaim[]> | undefined): string | null {
    const all = (claims?.P154 ?? []).filter((c) => c.rank !== "deprecated");
    const best = all.find((c) => c.rank === "preferred") ?? all[0];
    const value = best?.mainsnak?.datavalue?.value;
    return typeof value === "string" && value.trim() ? value.trim() : null;
  }

  /** Запити до Wikidata — по одному й з паузою: так вона не відмовляє. */
  private async wikidataJson<T>(params: Record<string, string>, signal: AbortSignal): Promise<T> {
    const url = `https://www.wikidata.org/w/api.php?${new URLSearchParams({ ...params, format: "json" })}`;
    for (let attempt = 0; ; attempt++) {
      const wait = this.wikidataAt + WIKIDATA_GAP_MS - Date.now();
      if (wait > 0) await LogoSources.sleep(wait, signal);
      this.wikidataAt = Date.now();
      const res = await fetch(url, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
        headers: { "user-agent": WIKI_AGENT, accept: "application/json" },
      });
      const text = await res.text();
      const limited = res.status === 429 || /too many requests/i.test(text.slice(0, 200));
      if (limited && attempt === 0) {
        await LogoSources.sleep(WIKIDATA_RETRY_MS, signal);
        continue;
      }
      if (limited) throw new Error("Wikidata обмежила запити — спробуйте пізніше");
      if (!res.ok) throw new Error(`Wikidata відповіла ${res.status}`);
      try {
        return JSON.parse(text) as T;
      } catch {
        throw new Error("Wikidata віддала не JSON");
      }
    }
  }

  /** Головна сторінка сайту: лише публічні адреси, кожна переадресація — окремо. */
  private static async page(raw: string, signal: AbortSignal): Promise<{ url: string; html: string }> {
    let current = raw;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const problem = await publicUrlProblem(current);
      if (problem) throw new Error(problem);
      const url = new URL(current);
      let res: Response;
      try {
        res = await fetch(url, {
          redirect: "manual",
          signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
          headers: { "user-agent": BROWSER_AGENT, accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5" },
        });
      } catch (error) {
        if (signal.aborted) throw error;
        throw new Error(`${url.hostname} недоступний`);
      }
      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        await res.body?.cancel().catch(() => {});
        current = new URL(location, url).toString();
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        throw new Error(`${url.hostname} відповів ${res.status}`);
      }
      const bytes = Buffer.from(await res.arrayBuffer());
      return { url: url.toString(), html: bytes.subarray(0, PAGE_MAX_BYTES).toString("utf8") };
    }
    throw new Error("забагато переадресацій");
  }

  private static attr(tag: string, name: string): string | null {
    const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
    return m ? (m[1] ?? m[2] ?? m[3] ?? "").trim() : null;
  }

  private static sleep(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(signal.reason);
        },
        { once: true },
      );
    });
  }

  private static message(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
