import type { ThumbRefDirectory } from "../../infrastructure/thumb-refs/thumb-ref.directory";
import type { TrackCatalog } from "../../infrastructure/tracks/track-catalog";

export type LibraryServices = { tracks: TrackCatalog; thumbRefs: ThumbRefDirectory };

/** Бібліотека для кроків конвеєра, які ще живуть поза DI. Зникне разом із ними. */
export class LibraryBridge {
  private static connected: LibraryServices | null = null;

  static connect(services: LibraryServices): void {
    LibraryBridge.connected = services;
  }

  static get tracks(): TrackCatalog {
    return LibraryBridge.resolve().tracks;
  }

  static get thumbRefs(): ThumbRefDirectory {
    return LibraryBridge.resolve().thumbRefs;
  }

  private static resolve(): LibraryServices {
    if (!LibraryBridge.connected) throw new Error("LibraryModule ще не піднявся — бібліотека недоступна");
    return LibraryBridge.connected;
  }
}
