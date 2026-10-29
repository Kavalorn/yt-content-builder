import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import type { AssetFile, LogoCandidate, LogoHunt, LogoHuntItem, LogoHuntPicks, LogoHuntReplaced } from "@ycb/contracts";
import type { StepKey } from "../../../platform/config";
import { IMAGE_MAX_BYTES, type Upload } from "../../../platform/upload";
import { ModelCallService } from "../../assistant/public-api";
import { AssetSetRules } from "../domain/asset-set";
import { BrandNames } from "../domain/brand-logo";
import { HuntPrompt, HuntReply, HuntRules, type HuntLink, type HuntTarget, type Rejected } from "../domain/logo-hunt";
import { AssetSetDirectory } from "../infrastructure/asset-sets/asset-set.directory";
import { RemoteImage } from "../infrastructure/asset-sets/remote-image";
import { LogoHuntStore } from "../infrastructure/logos/logo-hunt.store";
import { LogoSources } from "../infrastructure/logos/logo-sources";

/** Пошук у мережі на кілька брендів — довше, ніж назвати бренди з тексту. */
const TIMEOUT_MS = 600_000;
const TARGETS_MAX = 12;

/** Від чийого імені пошук: задача (витрати — їй, рядки — в її журнал) чи сторінка бібліотеки. */
export type HuntOwner = {
  jobId: string | null;
  key: StepKey;
  /** Тека, з якої кличеться Claude. */
  cwd: string;
  cost: (usd: number) => void;
  log: (line: string, level?: "info" | "warn") => void;
};

/** Сторінка бібліотеки: задачі немає, тека нейтральна — `CLAUDE.md` каналу до пошуку знаків стосунку не має. */
export const LIBRARY_HUNT: HuntOwner = { jobId: null, key: "assets", cwd: os.tmpdir(), cost: () => {}, log: () => {} };

/**
 * Інші знаки замість відкинутих людиною.
 *
 * Claude шукає в мережі й називає адреси картинок; завантажує й перевіряє їх
 * сервер, і в бібліотеку нічого не йде, поки людина не вибере. Вибраний
 * кандидат стає на місце відкинутого файлу з тими самими назвами — сцени
 * підхоплять його звичайним збігом. Що людина бачила й не взяла, пам'ятається
 * за брендом: наступний пошук того самого не принесе.
 */
@Injectable()
export class LogoHuntService {
  /** Пошуки, що йдуть у цьому процесі. `running` на диску без запису тут — перерваний перезапуском. */
  private readonly running = new Map<string, AbortController>();

  constructor(
    private readonly calls: ModelCallService,
    private readonly dir: AssetSetDirectory,
    private readonly sources: LogoSources,
    private readonly store: LogoHuntStore,
  ) {}

  async list(jobId: string | null): Promise<LogoHunt[]> {
    const hunts = (await this.store.list()).filter((h) => h.jobId === jobId);
    return Promise.all(hunts.map((h) => this.alive(h)));
  }

  async get(id: string): Promise<LogoHunt | null> {
    const hunt = await this.store.get(id);
    return hunt ? this.alive(hunt) : null;
  }

  /** Що вибрали на сторінці бібліотеки: файли наборів. Бренд — перша з назв файлу. */
  async targetsOf(raw: unknown): Promise<HuntTarget[]> {
    const sets = await this.dir.list();
    return (Array.isArray(raw) ? raw : []).map((item) => {
      const r = (item ?? {}) as { set?: unknown; name?: unknown };
      const set = sets.find((s) => s.id === r.set);
      const file = set?.files.find((f) => f.name === r.name);
      if (!set || !file) throw new Error(`немає файлу ${String(r.name)} у бібліотеці`);
      const brand = file.aliases[0] ?? path.basename(file.name, path.extname(file.name));
      return { brand, aliases: file.aliases, set: set.id, file: file.name };
    });
  }

  /** Заводить пошук і відпускає: Claude шукає у фоні, сторінка опитує список. */
  async start(targets: HuntTarget[], rawNote: unknown, owner: HuntOwner): Promise<LogoHunt> {
    if (targets.length === 0) throw new Error("не вибрано жодного знаку");
    if (targets.length > TARGETS_MAX) throw new Error(`за раз — до ${TARGETS_MAX} знаків`);
    const busy = new Set(
      (await this.list(owner.jobId)).filter((h) => h.status === "running").flatMap((h) => h.items.map((i) => LogoHuntService.key(i.brand))),
    );
    const taken = targets.filter((t) => busy.has(LogoHuntService.key(t.brand)));
    if (taken.length) throw new Error(`уже шукається: ${taken.map((t) => t.brand).join(", ")}`);

    const hunt: LogoHunt = {
      id: randomUUID(),
      jobId: owner.jobId,
      status: "running",
      note: HuntRules.note(rawNote),
      items: targets.map((t) => ({
        brand: t.brand,
        aliases: t.aliases,
        set: t.set,
        file: t.file,
        path: t.set && t.file ? path.join(this.dir.root, t.set, t.file) : null,
        candidates: [],
        why: null,
      })),
      startedAt: Date.now(),
      finishedAt: null,
      error: null,
    };
    await this.store.save(hunt);
    const abort = new AbortController();
    this.running.set(hunt.id, abort);
    void this.run(hunt, targets, owner, abort.signal).finally(() => this.running.delete(hunt.id));
    return hunt;
  }

  /**
   * Вибір людини: кожен вибраний кандидат — на місце свого файлу, решта —
   * у відкинуті. Бренди без вибору лишаються як були; з `again` їх одразу
   * шукають ще раз — уже без того, що щойно показали.
   */
  async apply(
    id: string,
    rawPicks: unknown,
    again: { owner: HuntOwner; note: unknown } | null,
  ): Promise<{ replaced: LogoHuntReplaced[]; next: LogoHunt | null }> {
    const hunt = await this.get(id);
    if (!hunt) throw new Error("немає такого пошуку");
    if (hunt.status === "running") throw new Error("пошук ще йде");
    const picks = LogoHuntService.picks(rawPicks);

    const replaced: LogoHuntReplaced[] = [];
    const left: HuntTarget[] = [];
    for (const [i, item] of hunt.items.entries()) {
      const chosen = item.candidates.find((c) => c.id === picks[String(i)]);
      await this.forget(item, chosen ?? null);
      if (chosen) {
        const bytes = await readFile(chosen.path);
        replaced.push({ brand: item.brand, file: await this.put(item, { name: chosen.name, size: bytes.length, bytes }) });
      }
      else left.push({ brand: item.brand, aliases: item.aliases, set: item.set, file: item.file });
    }
    await this.store.remove(id);
    const next = again && left.length ? await this.start(left, again.note, again.owner) : null;
    return { replaced, next };
  }

  /** Закрити пошук: той, що йде, — зупинити; показане — у відкинуті, бо жоден не підійшов. */
  async dismiss(id: string): Promise<void> {
    const hunt = await this.store.get(id);
    if (!hunt) return;
    this.running.get(id)?.abort(new Error("пошук скасовано"));
    if (hunt.status === "ready") for (const item of hunt.items) await this.forget(item, null);
    await this.store.remove(id);
  }

  private async run(hunt: LogoHunt, targets: HuntTarget[], owner: HuntOwner, signal: AbortSignal): Promise<void> {
    const save = async (next: LogoHunt) => {
      await this.store.save(next);
      // Закрили, поки писали: тека щойно з'явилась знову — геть її.
      if (signal.aborted) await this.store.remove(hunt.id);
    };
    try {
      const rejected = await Promise.all(targets.map((t) => this.store.rejected(LogoHuntService.key(t.brand))));
      owner.log(`шукаю інші знаки: ${targets.map((t) => t.brand).join(", ")}`);
      const res = await this.calls.call({ key: owner.key, jobId: owner.jobId, signal, cost: owner.cost }, "logo-hunt", null, {
        prompt: HuntPrompt.build({ targets, note: hunt.note, rejected }),
        profile: "publish",
        needs: "text",
        tools: "none",
        web: true,
        cwd: owner.cwd,
        timeoutMs: TIMEOUT_MS,
      });
      const links = HuntReply.parse(res.result, targets.length);
      const items: LogoHuntItem[] = [];
      for (const [i, item] of hunt.items.entries()) {
        if (signal.aborted) return;
        items.push(await this.candidates(hunt.id, i, item, links.get(i + 1) ?? [], rejected[i]!));
      }
      if (signal.aborted) return;
      await save({ ...hunt, items, status: "ready", finishedAt: Date.now() });
      owner.log(`інші знаки: ${items.map((i) => `${i.brand} — ${i.candidates.length}`).join(", ")}`);
    } catch (error) {
      if (signal.aborted) return;
      const why = error instanceof Error ? error.message : String(error);
      await save({ ...hunt, status: "failed", error: why, finishedAt: Date.now() }).catch(() => {});
      owner.log(`інші знаки не шукались: ${why}`, "warn");
    }
  }

  /** Адреси Claude — у файли: не картинка, задрібна, та сама, що відкинута, — геть. */
  private async candidates(huntId: string, i: number, item: LogoHuntItem, links: HuntLink[], rejected: Rejected): Promise<LogoHuntItem> {
    if (links.length === 0) return { ...item, why: "Claude не назвав жодної адреси" };
    const seen = new Set(rejected.hashes);
    const current = item.path ? await readFile(item.path).catch(() => null) : null;
    if (current) seen.add(LogoHuntService.hash(current));

    const fresh = links.filter((l) => !rejected.urls.includes(l.url));
    const fetched = await Promise.all(
      fresh.map((link) =>
        this.sources.image(link.url, item.brand).then(
          (upload) => ({ link, upload }),
          (error: unknown) => ({ link, why: error instanceof Error ? error.message : String(error) }),
        ),
      ),
    );

    const candidates: LogoCandidate[] = [];
    const why: string[] = [];
    for (const got of fetched) {
      if ("why" in got) {
        why.push(`${LogoHuntService.host(got.link.url)}: ${got.why}`);
        continue;
      }
      const hash = LogoHuntService.hash(got.upload.bytes);
      if (seen.has(hash)) continue;
      seen.add(hash);
      const id = `${i + 1}-${candidates.length + 1}`;
      candidates.push({
        id,
        url: got.link.url,
        path: await this.store.saveCandidate(huntId, id, got.upload),
        name: got.upload.name,
        bytes: got.upload.bytes.length,
        note: got.link.note,
      });
    }
    return { ...item, candidates, why: candidates.length ? null : why.join(" · ") || "усе знайдене вже відкидали" };
  }

  /**
   * Знак на місце цілі: вибраний із пошуку чи свій файл людини.
   *
   * Старий файл — знак саме цього бренду: новий стає на його місце з його
   * назвами. Старий — чужий (модель поставила C# знак C++) або його немає
   * зовсім: новий лягає окремим файлом у набір логотипів, а чужий лишається
   * своєму бренду — інакше заміна для C# переписала б знак C++.
   */
  async put(target: HuntTarget, upload: Upload): Promise<LogoHuntReplaced["file"]> {
    const own = target.set && target.file ? (await this.dir.get(target.set))?.files.find((f) => f.name === target.file) : undefined;
    if (target.set && own && LogoHuntService.owns(target.brand, own)) {
      const saved = await this.dir.replaceFile(target.set, own.name, upload);
      return { set: target.set, name: saved, path: path.join(this.dir.root, target.set, saved) };
    }

    const ext = path.extname(AssetSetRules.safeFile(upload.name) ?? "").toLowerCase();
    if (!ext) throw new Error("файл набору має бути svg, png, jpg або webp");
    const set = await this.dir.logoSet();
    const stem = BrandNames.slug(target.brand.replace(/#/g, "sharp")) || "logo";
    const saved = await this.dir.saveFile(set, { ...upload, name: `${stem}${ext}` });
    // Назви, які вже тримає чужий файл, — йому: інакше одна згадка підкладала б обидва знаки.
    const taken = new Set((own?.aliases ?? []).map((a) => a.toLowerCase()));
    const aliases = AssetSetRules.aliases([target.brand, ...target.aliases]).filter((a) => !taken.has(a.toLowerCase()));
    await this.dir.setAliases(set, saved, aliases);
    return { set, name: saved, path: path.join(this.dir.root, set, saved) };
  }

  /** Картинка, перетягнута зі сторінки в браузері, — сервер забирає її за адресою. */
  async putFromUrl(target: HuntTarget, url: string, hint: string): Promise<LogoHuntReplaced["file"]> {
    return this.put(target, await RemoteImage.fetch(url, hint || target.brand, IMAGE_MAX_BYTES));
  }

  /** Показане й не взяте — у відкинуті бренду, як і старий файл, якщо його замінено. */
  private async forget(item: LogoHuntItem, chosen: LogoCandidate | null): Promise<void> {
    const shown = item.candidates.filter((c) => c !== chosen);
    const hashes = await Promise.all(shown.map((c) => readFile(c.path).then(LogoHuntService.hash, () => null)));
    if (chosen && item.path) hashes.push(await readFile(item.path).then(LogoHuntService.hash, () => null));
    await this.store.reject(LogoHuntService.key(item.brand), {
      urls: shown.map((c) => c.url),
      hashes: hashes.filter((h): h is string => h !== null),
    });
  }

  private async alive(hunt: LogoHunt): Promise<LogoHunt> {
    if (hunt.status !== "running" || this.running.has(hunt.id)) return hunt;
    const lost: LogoHunt = { ...hunt, status: "failed", error: "перервано: сервер перезапускався", finishedAt: Date.now() };
    await this.store.save(lost).catch(() => {});
    return lost;
  }

  private static picks(raw: unknown): LogoHuntPicks {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, string] => typeof e[1] === "string"));
  }

  /** Файл — знак цього бренду: назва бренду — ім'я файлу чи одна з його назв («Node.js» — `nodedotjs.svg`). */
  private static owns(brand: string, file: AssetFile): boolean {
    const key = BrandNames.slug(brand);
    return [path.basename(file.name, path.extname(file.name)), ...file.aliases].some((name) => BrandNames.slug(name) === key);
  }

  private static key(brand: string): string {
    return BrandNames.slug(brand);
  }

  private static hash(bytes: Buffer): string {
    return createHash("sha1").update(bytes).digest("hex");
  }

  private static host(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  }
}
