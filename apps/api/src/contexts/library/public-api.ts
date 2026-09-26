export { LibraryModule } from "./library.module";
export { LibraryBridge } from "./interface/legacy/library.bridge";

export { TrackCatalog } from "./infrastructure/tracks/track-catalog";
export { ThumbRefDirectory } from "./infrastructure/thumb-refs/thumb-ref.directory";
export { MusicPoolService } from "./application/music-pool.service";
export { TrackName, TrackSelection, type Track } from "./domain/track";
export { ThumbRefName, type ThumbRef } from "./domain/thumb-ref";

/** Порти, якими бібліотека питає виробництво; реалізує їх виробництво. */
export { ChoreQueue, type Chore } from "./application/ports/chore-queue.port";
export { TrackUsage, type TrackUse } from "./application/ports/track-usage.port";
