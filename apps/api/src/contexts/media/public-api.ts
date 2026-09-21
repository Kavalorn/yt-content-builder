/**
 * Контекст генерації медіа: усе, що вміють важкі рушії.
 *
 * Три Python-сервіси (озвучка, музика, мініатюри) і Remotion. Спільного в них
 * більше, ніж різного: кожен довго стартує, тримає свою модель у пам'яті й
 * претендує на ту саму відеокарту — тому черга на неї теж тут, а не в тому,
 * хто рушій кличе.
 *
 * Назовні контекст віддає виклик операції та стан сервісів. Як саме
 * запускається `uv`, чим відрізняється NDJSON від SSE і коли вивантажувати
 * модель — його справа й нікого більше.
 */

export {
  SERVICES,
  callService,
  ensureService,
  serviceApp,
  serviceUrl,
  servicesStatus,
  stopAllServices,
  stopService,
  type PyEvent,
  type ServiceCallOptions,
} from "./infrastructure/python/service-client";

export {
  startStudio,
  stopStudio,
  studioStatus,
  studioUrl,
} from "./infrastructure/remotion/studio";

export {
  generateThumbs,
  imageTokens,
  randomSeeds,
  snapTo16,
  type Progress,
  type ThumbRunCtx,
} from "./application/thumbnails";

export {
  remotionEnv,
  remotionTemp,
  sweepRemotionTemp,
} from "./infrastructure/remotion/temp";
