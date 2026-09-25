import type { ThumbGenerator } from "../../application/thumb-generator";
import type { PythonServiceClient } from "../../infrastructure/python/python-service.client";
import type { RemotionStudio } from "../../infrastructure/remotion/remotion-studio";

export type MediaServices = { services: PythonServiceClient; studio: RemotionStudio; thumbs: ThumbGenerator };

/** Служби медіа для коду, який ще живе поза DI. Зникне разом із ним. */
export class MediaBridge {
  private static connected: MediaServices | null = null;

  static connect(services: MediaServices): void {
    MediaBridge.connected = services;
  }

  static get services(): PythonServiceClient {
    return MediaBridge.resolve().services;
  }

  static get studio(): RemotionStudio {
    return MediaBridge.resolve().studio;
  }

  static get thumbs(): ThumbGenerator {
    return MediaBridge.resolve().thumbs;
  }

  private static resolve(): MediaServices {
    if (!MediaBridge.connected) throw new Error("MediaModule ще не піднявся — служби медіа недоступні");
    return MediaBridge.connected;
  }
}
