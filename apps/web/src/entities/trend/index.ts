export {
  useCopyTrends,
  useDiscoverChannels,
  useFollowChannel,
  useHideVideo,
  useSweepTrends,
  useToggleChannel,
  useTrendBoard,
  useUnfollowChannel,
  type TrendFilters,
} from "./api/hooks";
export {
  PAGE_SIZE_OPTIONS,
  PAGE_SIZES,
  useBoardPrefs,
  VIEWS,
  type TrendView,
} from "./model/prefs";
export {
  BLAZING,
  HOT,
  HOTTEST,
  isAccelerating,
  isFiery,
  sortDir,
  SORTS,
  TONE_CLASS,
  TONE_SOLID,
  toneOf,
  WARM,
  WINDOWS,
  type Tone,
} from "./model/view";
export { Flame, fireOf } from "./ui/Flame";
