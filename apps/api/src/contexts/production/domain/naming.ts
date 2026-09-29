import path from "node:path";

export class VideoNaming {
  static dirName(no: number) {
    return `yt-video-${no}`;
  }

  /** Тека ассетів відео — у теці того каналу, де воно робиться. */
  static assetsDir(app: { baseAssets: string }, no: number) {
    return path.join(app.baseAssets, VideoNaming.dirName(no));
  }

  /** `Best TTS For Storytelling` → `best-tts-for-storytelling` */
  static slugify(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/g, "");
  }

  /** `tts-storytelling` → `TtsStorytelling` */
  static pascalCase(slug: string): string {
    return slug
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean)
      .map((part) => part[0]!.toUpperCase() + part.slice(1))
      .join("");
  }
}
