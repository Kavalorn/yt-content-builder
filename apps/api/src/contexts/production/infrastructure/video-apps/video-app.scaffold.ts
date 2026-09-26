import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { APPS_DIR, appRel, defaultVideoApp, REPO_ROOT, videoAppAt, type VideoApp } from "../../../../platform/config";
import { VideoAppRules } from "../../domain/video-app";

const TEMPLATE = path.join(REPO_ROOT, "apps", "api", "templates", "video-app");
/** Файли каркаса, у яких є що підставити. Решта копіюється як є. */
const TEXT = /\.(md|json|ts|tsx|mjs|css)$|^\.gitignore$|^\.prettierrc$/;
/** Теки, які конвеєр наповнює сам: у git їх немає. */
const EMPTY_DIRS = ["base_assets", "out", path.join("public", "brand"), path.join("src", "shared")];

export type NewApp = { name: string; title: string; niche: string; skills: boolean };

/**
 * Нова аппа — порожній каркас Remotion і заготовка конституції, без жодного
 * компонента чужого каналу: стиль складає перше відео. Скіли Remotion —
 * довідка, а не стиль, тож копіюються за галочкою.
 */
@Injectable()
export class VideoAppScaffold {
  create(input: NewApp): VideoApp {
    const named = VideoAppRules.folder(input.name);
    if (!named.ok) throw new Error(named.error);

    const root = path.join(APPS_DIR, named.folder);
    if (existsSync(root)) throw new Error(`${appRel(root)} уже є — оберіть її або інше ім'я`);
    if (!existsSync(TEMPLATE)) throw new Error(`немає каркаса аппи: ${TEMPLATE}`);

    const skillsFrom = path.join(defaultVideoApp.root, ".claude", "skills");
    const withSkills = input.skills && existsSync(skillsFrom);

    VideoAppScaffold.copy(TEMPLATE, root, VideoAppScaffold.values(named.folder, input, withSkills));
    for (const dir of EMPTY_DIRS) mkdirSync(path.join(root, dir), { recursive: true });
    if (withSkills) VideoAppScaffold.copySkills(skillsFrom, root);
    return videoAppAt(root);
  }

  private static values(folder: string, input: NewApp, withSkills: boolean): Record<string, string> {
    const niche = input.niche.trim();
    return {
      APP_NAME: folder,
      CHANNEL_TITLE: input.title.trim() || folder,
      NICHE: niche
        ? /[.!?…]$/.test(niche)
          ? niche
          : `${niche}.`
        : "ще не описана — опиши її тут одним-двома реченнями, щойно вона стане ясна з перших відео.",
      SKILLS_RULE: withSkills
        ? "Використовуй скіл remotion-best-practices."
        : "Скілів Remotion у цій аппі немає — спирайся на документацію Remotion.",
    };
  }

  private static copy(from: string, to: string, values: Record<string, string>): void {
    mkdirSync(to, { recursive: true });
    for (const entry of readdirSync(from, { withFileTypes: true })) {
      const source = path.join(from, entry.name);
      const target = path.join(to, entry.name);
      if (entry.isDirectory()) {
        VideoAppScaffold.copy(source, target, values);
      } else if (TEXT.test(entry.name)) {
        const text = readFileSync(source, "utf8").replace(/\{\{([A-Z_]+)\}\}/g, (whole, key: string) => values[key] ?? whole);
        writeFileSync(target, text);
      } else {
        cpSync(source, target);
      }
    }
  }

  private static copySkills(skillsFrom: string, root: string): void {
    cpSync(skillsFrom, path.join(root, ".claude", "skills"), { recursive: true });
    const agents = path.join(defaultVideoApp.root, ".agents", "skills");
    if (existsSync(agents)) cpSync(agents, path.join(root, ".agents", "skills"), { recursive: true });
    const lock = path.join(defaultVideoApp.root, "skills-lock.json");
    if (existsSync(lock)) cpSync(lock, path.join(root, "skills-lock.json"));
  }
}
