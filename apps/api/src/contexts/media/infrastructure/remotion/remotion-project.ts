import path from "node:path";
import { VIDEO_ROOT } from "../../../../platform/config";

type ChannelFiles = { entry: string; publicDir: string };

/**
 * Як кликати Remotion CLI на теку каналу.
 *
 * Проєкт Remotion один на всі канали: CLI шукає `package.json`,
 * `remotion.config.ts` і `tsconfig.json` у корені відео-аппи й від нього ж
 * рахує `--public-dir`. Тож запускається він звідти, а канал — це його точка
 * входу і його `public/`. Без них CLI взяв би `src/index.ts` і `public/` кореня,
 * яких там немає, — або, гірше, чужого каналу.
 */
export class RemotionProject {
  static readonly cwd = VIDEO_ROOT;

  /** Точка входу й тека каналу — перед рештою аргументів команди. */
  static args(app: ChannelFiles): { entry: string; publicDir: string } {
    return {
      entry: RemotionProject.rel(app.entry),
      publicDir: `--public-dir=${RemotionProject.rel(app.publicDir)}`,
    };
  }

  /** Відносно кореня: CLI іде через оболонку, і шлях із пробілом розпався б на два аргументи. */
  private static rel(target: string): string {
    return path.relative(VIDEO_ROOT, target).split(path.sep).join("/");
  }
}
