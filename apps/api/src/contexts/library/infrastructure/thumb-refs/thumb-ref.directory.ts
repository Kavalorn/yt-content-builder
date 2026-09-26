import { Injectable } from "@nestjs/common";
import { mkdir, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { thumbRefsDir } from "../../../../platform/config";
import { exists, writeFile } from "../../../../platform/files";
import type { Upload } from "../../../../platform/upload";
import { ThumbRefName, type ThumbRef } from "../../domain/thumb-ref";

@Injectable()
export class ThumbRefDirectory {
  async list(): Promise<ThumbRef[]> {
    let names: string[];
    try {
      names = (await readdir(thumbRefsDir)).filter((n) => ThumbRefName.isImage(n)).sort();
    } catch {
      return [];
    }
    return Promise.all(
      names.map(async (name, i) => {
        const full = path.join(thumbRefsDir, name);
        const bytes = await stat(full)
          .then((s) => s.size)
          .catch(() => 0);
        return { name, path: full, bytes, used: i < ThumbRefName.PROMPT_LIMIT };
      }),
    );
  }

  /** Збіг імен не перезаписує мовчки — дописується число: ім'я керує порядком. */
  async save(file: Upload): Promise<ThumbRef> {
    const name = ThumbRefName.safe(file.name);
    if (!name) throw new Error("еталон має бути png, jpg або webp");
    await mkdir(thumbRefsDir, { recursive: true });

    const ext = path.extname(name);
    const base = name.slice(0, name.length - ext.length);
    let unique = name;
    for (let i = 2; await exists(path.join(thumbRefsDir, unique)); i++) unique = `${base}-${i}${ext}`;

    const full = path.join(thumbRefsDir, unique);
    await writeFile(full, file.bytes);
    return (await this.list()).find((r) => r.name === unique) ?? { name: unique, path: full, bytes: file.size, used: false };
  }

  async remove(rawName: string): Promise<boolean> {
    const name = ThumbRefName.safe(rawName);
    if (!name) return false;
    try {
      await unlink(path.join(thumbRefsDir, name));
      return true;
    } catch {
      return false;
    }
  }
}
