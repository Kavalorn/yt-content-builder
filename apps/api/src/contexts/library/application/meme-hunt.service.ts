import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import type { AssetSet, MemeHunt, MemeHuntAdded, MemeHuntSkipped } from "@ycb/contracts";
import { IMAGE_MAX_BYTES, type Upload } from "../../../platform/upload";
import { ModelCallService } from "../../assistant/public-api";
import { AssetSetRules, type LabelKind } from "../domain/asset-set";
import { ImageSize } from "../domain/image-size";
import { MemeHuntRules, MemePrompt, MemeReply, type MemeLink } from "../domain/meme-hunt";
import { AssetSetDirectory } from "../infrastructure/asset-sets/asset-set.directory";
import { RemoteImage } from "../infrastructure/asset-sets/remote-image";
import { MemeHuntStore } from "../infrastructure/memes/meme-hunt.store";

/** Пошук у мережі кількох шаблонів — як і пошук знаків. */
const TIMEOUT_MS = 600_000;
/** Вужчий за це мем у мініатюрі — каша: модель не розгледить ні пози, ні обличчя. */
const MIN_WIDTH = 250;

type Fetched = { link: MemeLink; upload: Upload } | { link: MemeLink; why: string };

/**
 * Меми за запитом людини — конкретні («Stonks, Success Kid») чи під емоцію
 * («щось про паніку перед релізом»).
 *
 * Claude шукає в мережі й називає адреси шаблонів, назви й емоції; завантажує
 * й перевіряє картинки сервер. На відміну від знаків брендів, знайдене одразу
 * лягає в набір: мемів не замінюють, а додають, і зайвий прибирається з
 * набору так само, як будь-який файл. Що не лягло — у підсумку пошуку з
 * причиною.
 */
@Injectable()
export class MemeHuntService {
  /** Пошуки, що йдуть у цьому процесі. `running` на диску без запису тут — перерваний перезапуском. */
  private readonly running = new Map<string, AbortController>();

  constructor(
    private readonly calls: ModelCallService,
    private readonly dir: AssetSetDirectory,
    private readonly store: MemeHuntStore,
  ) {}

  async list(set: string): Promise<MemeHunt[]> {
    return Promise.all((await this.store.list(set)).map((h) => this.alive(h)));
  }

  /** Заводить пошук і відпускає: Claude шукає у фоні, сторінка опитує список. */
  async start(setId: string, rawPrompt: unknown): Promise<MemeHunt> {
    const set = await this.dir.get(setId);
    if (!set) throw new Error("немає такого набору");
    if (!AssetSetRules.isMemeSet(set)) throw new Error("меми шукаються лише в наборі мемів");
    const prompt = MemeHuntRules.prompt(rawPrompt);
    // Два пошуки в один набір навипередки поклали б той самий мем двічі.
    if ((await this.list(set.id)).some((h) => h.status === "running")) {
      throw new Error("пошук у цьому наборі вже йде — дочекайтесь його");
    }

    const hunt: MemeHunt = {
      id: randomUUID(),
      set: set.id,
      prompt,
      status: "running",
      added: [],
      skipped: [],
      startedAt: Date.now(),
      finishedAt: null,
      error: null,
    };
    await this.store.save(hunt);
    const abort = new AbortController();
    this.running.set(hunt.id, abort);
    void this.run(hunt, set, abort.signal).finally(() => this.running.delete(hunt.id));
    return hunt;
  }

  /** Закрити пошук: той, що йде, — зупинити. Уже додане лишається в наборі. */
  async dismiss(setId: string, id: string): Promise<void> {
    const hunt = await this.store.get(id);
    if (!hunt || hunt.set !== setId) return;
    this.running.get(id)?.abort(new Error("пошук скасовано"));
    await this.store.remove(id);
  }

  private async run(hunt: MemeHunt, set: AssetSet, signal: AbortSignal): Promise<void> {
    const save = async (next: MemeHunt) => {
      // Закрили, поки шукали: підсумок нікому не потрібен.
      if (signal.aborted) return;
      await this.store.save(next);
    };
    try {
      const res = await this.calls.call({ key: "thumb", jobId: null, signal, cost: () => {} }, "meme-hunt", null, {
        prompt: MemePrompt.build({
          request: hunt.prompt,
          existing: set.files.map((f) => f.aliases[0] ?? f.name),
          vocabulary: MemeHuntService.vocabulary(set, "tags"),
          categories: MemeHuntService.vocabulary(set, "categories"),
        }),
        profile: "publish",
        needs: "text",
        tools: "none",
        web: true,
        // Нейтральна тека: `CLAUDE.md` каналу про сценарії, а не про пошук картинок.
        cwd: os.tmpdir(),
        timeoutMs: TIMEOUT_MS,
      });
      const reply = MemeReply.parse(res.result);
      if (signal.aborted) return;

      const { added, skipped } = await this.add(set.id, reply.memes, signal);
      skipped.push(...reply.missing.map((label) => ({ label, why: "Claude не знайшов картинки" })));
      if (reply.memes.length === 0 && reply.missing.length === 0) {
        skipped.push({ label: hunt.prompt, why: "Claude не назвав жодного мему" });
      }
      await save({ ...hunt, status: "ready", added, skipped, finishedAt: Date.now() });
    } catch (error) {
      if (signal.aborted) return;
      const why = error instanceof Error ? error.message : String(error);
      await save({ ...hunt, status: "failed", error: why, finishedAt: Date.now() }).catch(() => {});
    }
  }

  /**
   * Адреси Claude — у набір. Завантаження паралельні, а запис по черзі: збіг
   * імен розв'язує `saveFile` числом, і двоє навипередки взяли б одне.
   * Той самий файл, що вже лежить у наборі, і назва, яку вже має інший мем, —
   * не новий мем.
   */
  private async add(setId: string, links: MemeLink[], signal: AbortSignal) {
    const set = await this.dir.get(setId);
    if (!set) throw new Error("набір зник, поки шукали");
    const hashes = new Set(
      await Promise.all(set.files.map((f) => readFile(f.path).then(MemeHuntService.hash, () => ""))),
    );
    const names = new Set(set.files.flatMap((f) => f.aliases.map((a) => a.toLowerCase())));

    const fetched: Fetched[] = await Promise.all(
      links.map((link) =>
        RemoteImage.fetch(link.url, link.name, IMAGE_MAX_BYTES).then(
          (upload) => ({ link, upload }),
          (error: unknown) => ({ link, why: error instanceof Error ? error.message : String(error) }),
        ),
      ),
    );

    const added: MemeHuntAdded[] = [];
    const skipped: MemeHuntSkipped[] = [];
    for (const got of fetched) {
      if (signal.aborted) break;
      const label = got.link.name;
      if ("why" in got) {
        skipped.push({ label, why: got.why });
        continue;
      }
      const why = MemeHuntService.refusal(got.upload, got.link, hashes, names);
      if (why) {
        skipped.push({ label, why });
        continue;
      }
      const ext = path.extname(got.upload.name).toLowerCase();
      const file = await this.dir.saveFile(set.id, { ...got.upload, name: `${MemeHuntRules.stem(label)}${ext}` });
      const aliases = AssetSetRules.aliases([label, ...got.link.aliases]);
      const categories = AssetSetRules.tags(got.link.categories);
      const tags = AssetSetRules.tags(got.link.tags);
      await this.dir.setAliases(set.id, file, aliases);
      if (categories.length) await this.dir.setLabels(set.id, file, "categories", categories);
      if (tags.length) await this.dir.setLabels(set.id, file, "tags", tags);
      hashes.add(MemeHuntService.hash(got.upload.bytes));
      for (const a of aliases) names.add(a.toLowerCase());
      added.push({ file, label, categories, tags });
    }
    return { added, skipped };
  }

  /** Чому картинка не лягає в набір; `null` — лягає. */
  private static refusal(upload: Upload, link: MemeLink, hashes: Set<string>, names: Set<string>): string | null {
    if (hashes.has(MemeHuntService.hash(upload.bytes))) return "такий файл уже є в наборі";
    if ([link.name, ...link.aliases].some((n) => names.has(n.toLowerCase()))) return "мем із такою назвою вже є";
    if (path.extname(upload.name).toLowerCase() === ".svg") return "SVG, а не фото шаблону";
    const size = ImageSize.read(upload.bytes);
    if (size && size.width < MIN_WIDTH) return `замала: ${size.width} px`;
    return null;
  }

  /** Емоції чи категорії, якими набір уже позначено, — найчастіші спершу. */
  private static vocabulary(set: AssetSet, kind: LabelKind): string[] {
    const counts = new Map<string, number>();
    for (const file of set.files) for (const label of file[kind]) counts.set(label, (counts.get(label) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([tag]) => tag);
  }

  private async alive(hunt: MemeHunt): Promise<MemeHunt> {
    if (hunt.status !== "running" || this.running.has(hunt.id)) return hunt;
    const lost: MemeHunt = { ...hunt, status: "failed", error: "перервано: сервер перезапускався", finishedAt: Date.now() };
    await this.store.save(lost).catch(() => {});
    return lost;
  }

  private static hash(bytes: Buffer): string {
    return createHash("sha1").update(bytes).digest("hex");
  }
}
