import path from "node:path";
import { exists, readJson, writeFile } from "../../../../platform/files";

/** `<трек>.meta.json` поруч із wav — рецепт генерації. Необов'язковий: половина каталогу без нього. */
export class TrackSidecar {
  static pathOf(wav: string): string {
    return wav.replace(/\.wav$/i, ".meta.json");
  }

  static async read(wav: string): Promise<Record<string, unknown> | null> {
    const file = TrackSidecar.pathOf(wav);
    if (!(await exists(file))) return null;
    try {
      return (await readJson(file)) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  /** Сервіс музики про зразок не знає — спорідненість знає лише той, хто натиснув «подовжити». */
  static async writeParent(wav: string, source: string): Promise<void> {
    const meta = (await TrackSidecar.read(wav)) ?? {};
    await writeFile(TrackSidecar.pathOf(wav), JSON.stringify({ ...meta, extended_from: path.resolve(source) }, null, 1));
  }
}
