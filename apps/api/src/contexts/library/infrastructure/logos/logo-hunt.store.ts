import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import type { LogoHunt } from "@ycb/contracts";
import { assetLibraryDir } from "../../../../platform/config";
import { writeFile } from "../../../../platform/files";
import type { Upload } from "../../../../platform/upload";
import type { Rejected } from "../../domain/logo-hunt";

const ID = /^[a-z0-9-]{8,40}$/;
const HUNT = "hunt.json";
const REJECTED = "rejected.json";
/** Скільки відкинутого пам'ятати на бренд: давнє забувається першим. */
const REJECTED_MAX = 60;

/**
 * Пошуки знаків на диску, поруч із бібліотекою: тека на пошук, у ній `hunt.json`
 * і завантажені кандидати. На диску, а не в пам'яті — API перезапускається з
 * кожною правкою, а знайдене Claude коштує виклику.
 *
 * Тека з крапкою — не набір: бібліотека таких не бачить.
 */
@Injectable()
export class LogoHuntStore {
  readonly root = path.join(assetLibraryDir, ".hunts");

  async list(): Promise<LogoHunt[]> {
    const names = await readdir(this.root).catch(() => [] as string[]);
    const hunts = await Promise.all(names.filter((n) => ID.test(n)).map((id) => this.get(id)));
    return hunts.filter((h): h is LogoHunt => h !== null).sort((a, b) => a.startedAt - b.startedAt);
  }

  async get(id: string): Promise<LogoHunt | null> {
    if (!ID.test(id)) return null;
    const raw = await readFile(path.join(this.root, id, HUNT), "utf8").catch(() => null);
    try {
      return raw ? (JSON.parse(raw) as LogoHunt) : null;
    } catch {
      return null;
    }
  }

  async save(hunt: LogoHunt): Promise<void> {
    await mkdir(this.dir(hunt.id), { recursive: true });
    await writeFile(path.join(this.dir(hunt.id), HUNT), `${JSON.stringify(hunt, null, 2)}\n`);
  }

  /** Кандидат лягає в теку пошуку зі своїм id попереду: два «logo.svg» з різних сайтів не зіткнуться. */
  async saveCandidate(id: string, candidate: string, upload: Upload): Promise<string> {
    const target = path.join(this.dir(id), `${candidate}-${upload.name}`);
    await writeFile(target, upload.bytes);
    return target;
  }

  async remove(id: string): Promise<void> {
    if (ID.test(id)) await rm(this.dir(id), { recursive: true, force: true });
  }

  async rejected(key: string): Promise<Rejected> {
    return (await this.allRejected())[key] ?? { urls: [], hashes: [] };
  }

  async reject(key: string, add: Rejected): Promise<void> {
    if (!key || (add.urls.length === 0 && add.hashes.length === 0)) return;
    const all = await this.allRejected();
    const was = all[key] ?? { urls: [], hashes: [] };
    const merge = (old: string[], fresh: string[]) => [...old.filter((x) => !fresh.includes(x)), ...fresh].slice(-REJECTED_MAX);
    all[key] = { urls: merge(was.urls, add.urls), hashes: merge(was.hashes, add.hashes) };
    await mkdir(this.root, { recursive: true });
    await writeFile(path.join(this.root, REJECTED), `${JSON.stringify(all, null, 2)}\n`);
  }

  private async allRejected(): Promise<Record<string, Rejected>> {
    const raw = await readFile(path.join(this.root, REJECTED), "utf8").catch(() => null);
    try {
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, Rejected>) : {};
    } catch {
      return {};
    }
  }

  private dir(id: string): string {
    return path.join(this.root, id);
  }
}
