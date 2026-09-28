export { LibraryModule } from "./library.module";

export { TrackCatalog } from "./infrastructure/tracks/track-catalog";
export { MusicPoolService } from "./application/music-pool.service";
export { TrackName, TrackSelection, type Track } from "./domain/track";
export { ThumbRefName, type ThumbRef } from "./domain/thumb-ref";

/** Порти, якими бібліотека питає виробництво; реалізує їх виробництво. */
export { TrackUsage, type TrackUse } from "./application/ports/track-usage.port";
