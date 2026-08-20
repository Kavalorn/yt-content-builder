import { readdir } from "node:fs/promises";
import path from "node:path";
import { myVideo, ttsProject } from "../config";

/**
 * Іменування нового відео.
 *
 * У my-video прижилась схема `base_assets/yt-video-<N>`, і той самий `<N>` іде
 * назвою проєкту в qwen3-tts. Номер шукається одразу в обох місцях: тека з
 * ассетами могла бути прибрана, а проєкт озвучки лишитись, і повторно зайняти
 * зайнятий номер означало б затерти чужі чанки.
 */

async function maxVideoNo(dir: string): Promise<number> {
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return 0;
  }

  let max = 0;
  for (const name of entries) {
    const m = /^yt-video-(\d+)$/.exec(name);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max;
}

export async function nextVideoNo(): Promise<number> {
  const [assets, projects] = await Promise.all([
    maxVideoNo(myVideo.baseAssets),
    maxVideoNo(ttsProject.outputProjects),
  ]);
  return Math.max(assets, projects) + 1;
}

export const videoDirName = (no: number) => `yt-video-${no}`;

export const assetsDir = (no: number) => path.join(myVideo.baseAssets, videoDirName(no));

/** `Best TTS For Storytelling` → `best-tts-for-storytelling` */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** `tts-storytelling` → `TtsStorytelling` */
export function pascalCase(slug: string): string {
  return slug
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");
}
