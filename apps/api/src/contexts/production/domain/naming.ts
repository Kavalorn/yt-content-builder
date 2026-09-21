import path from "node:path";
import { videoApp, ttsProject } from "../../../platform/config";

export const videoDirName = (no: number) => `yt-video-${no}`;

export const assetsDir = (no: number) => path.join(videoApp.baseAssets, videoDirName(no));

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
