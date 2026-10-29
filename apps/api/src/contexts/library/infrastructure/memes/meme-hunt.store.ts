import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import type { MemeHunt } from "@ycb/contracts";
import { assetLibraryDir } from "../../../../platform/config";
import { writeFile } from "../../../../platform/files";

const ID = /^[a-z0-9-]{8,40}$/;

/**
 * Пошуки мемів на диску, поруч із бібліотекою: файл на пошук. На диску, а не
 * в пам'яті — API перезапускається з кожною правкою, а підсумок «що додано»
 * людина має побачити й після цього.
 *
 * Тека з крапкою — не набір: бібліотека таких не бачить.
 */
@Injectable()
export class MemeHuntStore {
  readonly root = path.join(assetLibraryDir, ".meme-hunts");

  async list(set: string): Promise<MemeHunt[]> {
    const names = await readdir(this.root).catch(() => [] as string[]);
    const hunts = await Promise.all(
      names.filter((n) => n.endsWith(".json")).map((n) => this.get(n.slice(0, -".json".length))),
    );
    return hunts.filter((h): h is MemeHunt => h !== null && h.set === set).sort((a, b) => a.startedAt - b.startedAt);
  }

  async get(id: string): Promise<MemeHunt | null> {
    if (!ID.test(id)) return null;
    const raw = await readFile(this.file(id), "utf8").catch(() => null);
    try {
      return raw ? (JSON.parse(raw) as MemeHunt) : null;
    } catch {
      return null;
    }
  }

  async save(hunt: MemeHunt): Promise<void> {
    await mkdir(this.root, { recursive: true });
    await writeFile(this.file(hunt.id), `${JSON.stringify(hunt, null, 2)}\n`);
  }

  async remove(id: string): Promise<void> {
    if (ID.test(id)) await rm(this.file(id), { force: true });
  }

  private file(id: string): string {
    return path.join(this.root, `${id}.json`);
  }
}
