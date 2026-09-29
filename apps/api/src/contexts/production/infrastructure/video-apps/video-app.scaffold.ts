import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { appRel, CHANNELS_DIR, defaultVideoApp, REPO_ROOT, videoAppAt, type VideoApp } from "../../../../platform/config";
import { VideoAppRules } from "../../domain/video-app";

const TEMPLATE = path.join(REPO_ROOT, "apps", "api", "templates", "video-channel");
/** Файли каркаса, у яких є що підставити. Решта копіюється як є. */
const TEXT = /\.(md|json|ts|tsx|mjs|css)$/;
/** Теки, які конвеєр наповнює сам: у git їх немає. */
const EMPTY_DIRS = ["base_assets", "out", path.join("public", "brand"), path.join("src", "shared")];

export type NewApp = { name: string; title: string; niche: string };

/** Канал, якому потрібна тека. `taken` — корені тек, що вже належать іншим каналам. */
export type ChannelForApp = { id: string; title: string; handle: string | null; niche: string; taken: string[] };

/**
 * Тека каналу у відео-аппі — порожній каркас і заготовка конституції, без
 * жодного компонента чужого каналу: стиль складає перше відео. Залежностей тут
 * немає — вони спільні в корені. Скіли Remotion — довідка, а не стиль, тож
 * копіюються з першого каналу.
 */
@Injectable()
export class VideoAppScaffold {
  create(input: NewApp): VideoApp {
    const named = VideoAppRules.folder(input.name);
    if (!named.ok) throw new Error(named.error);

    const root = path.join(CHANNELS_DIR, named.folder);
    if (existsSync(root)) throw new Error(`${appRel(root)} уже є — оберіть інше ім'я`);
    if (!existsSync(TEMPLATE)) throw new Error(`немає каркаса теки каналу: ${TEMPLATE}`);

    const skillsFrom = path.join(defaultVideoApp.root, ".claude", "skills");
    const withSkills = existsSync(skillsFrom);

    VideoAppScaffold.copy(TEMPLATE, root, VideoAppScaffold.values(input, withSkills));
    for (const dir of EMPTY_DIRS) mkdirSync(path.join(root, dir), { recursive: true });
    if (withSkills) VideoAppScaffold.copySkills(skillsFrom, root);
    return videoAppAt(root);
  }

  /**
   * Тека для каналу — на ім'я з його @ручки.
   *
   * Тека з таким ім'ям, нічия, — його ж: канал прибрали зі списку й підключили
   * знову, а відео й стиль лишились на диску. Чужа — береться наступне ім'я.
   */
  forChannel(channel: ChannelForApp): VideoApp {
    const base = VideoAppRules.suggestName(channel.title, channel.handle, channel.id);
    const taken = new Set(channel.taken.map((t) => videoAppAt(t).root));
    for (let n = 1; ; n++) {
      const name = n === 1 ? base : `${base}-${n}`;
      const root = path.join(CHANNELS_DIR, name);
      if (taken.has(root)) continue;
      if (!existsSync(root)) return this.create({ name, title: channel.title, niche: channel.niche });
      if (existsSync(path.join(root, "src", "Root.tsx"))) return videoAppAt(root);
    }
  }

  private static values(input: NewApp, withSkills: boolean): Record<string, string> {
    const niche = input.niche.trim();
    return {
      CHANNEL_TITLE: input.title.trim() || input.name,
      NICHE: niche
        ? /[.!?…]$/.test(niche)
          ? niche
          : `${niche}.`
        : "ще не описана — опиши її тут одним-двома реченнями, щойно вона стане ясна з перших відео.",
      SKILLS_RULE: withSkills
        ? "Використовуй скіл remotion-best-practices."
        : "Скілів Remotion у цій теці немає — спирайся на документацію Remotion.",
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
