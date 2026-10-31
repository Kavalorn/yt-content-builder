import path from "node:path";
import { Injectable } from "@nestjs/common";
import { assetLibraryDir, enhanceProject, musicProject, thumbRefsDir, ttsProject } from "../../../../platform/config";
import { VideoAppDirectory } from "../video-apps/video-app.directory";

/**
 * Теки, з яких `/api/file` погоджується щось віддати: теки всіх каналів
 * (рахуються щоразу — нову заводять у роботі), проєкти моделей, еталони мініатюр
 * і бібліотека наборів.
 */
@Injectable()
export class ReadableFiles {
  constructor(private readonly apps: VideoAppDirectory) {}

  allows(file: string): boolean {
    const resolved = path.resolve(file).toLowerCase();
    return this.roots().some((root) => resolved === root || resolved.startsWith(root + path.sep));
  }

  private roots(): string[] {
    return [
      ...this.apps.knownRoots(),
      ttsProject.root,
      musicProject.root,
      enhanceProject.root,
      thumbRefsDir,
      assetLibraryDir,
    ].map((p) => path.resolve(p).toLowerCase());
  }
}
