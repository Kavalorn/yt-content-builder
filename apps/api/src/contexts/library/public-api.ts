/**
 * Контекст бібліотеки: те, що зроблено наперед і лежить до потреби.
 *
 * Підкладки, серії кадрів із пісочниці, еталони стилю мініатюр. Спільне в них
 * не походження, а роль: усе це роблять поза задачею, щоб потім було з чого
 * вибирати. Тому тут і два верстаки — вони не про конвеєр, а про запас.
 *
 * Звідки береться звук чи картинка, бібліотека не вирішує: важкі рушії
 * належать контексту генерації, і кличуть їх через нього.
 */

export {
  deleteTrack,
  freeTrackName,
  insideOutputs,
  listTracks,
  markFitting,
  noteParent,
  pickFromPool,
  pickRandomFitting,
  renameTrack,
  trackAt,
  validTrackName,
  type Track,
} from "./application/tracks";

export {
  benchStatus,
  cancelGeneration,
  startGeneration,
  startLonger,
  type BenchStatus,
} from "./application/music-bench";

export {
  benchOutDir,
  cancelThumbTest,
  startThumbTest,
  thumbBenchSnapshot,
  thumbBenchStatus,
  type ThumbBenchStatus,
} from "./application/thumb-bench";

export {
  listThumbRefs,
  removeThumbRef,
  saveThumbRef,
  safeRefName,
  type ThumbRef,
} from "./application/thumb-refs";

export { musicPool, setMusicPool } from "./application/pool";
export { knownTracks } from "./application/known-tracks";
