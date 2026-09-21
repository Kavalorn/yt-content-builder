/**
 * Контекст публікації: канал, квота і картка відео.
 *
 * Тут єдине місце в застосунку, після якого щось стає незворотним — відео
 * лягає на чужий сервер. Звідси й правила: згода на вивантаження одноразова,
 * час виходу міняється спершу на каналі й лише потім у себе, а залишок квоти
 * рахується власною книгою витрат, бо Google його не віддає.
 *
 * Розвідка трендів теж ходить у YouTube — але за чужими каналами, не за
 * нашим. Клієнт API і облік квоти спільні, і віддає їх цей контекст.
 */

export {
  authUrl,
  channelBrief,
  channelBriefs,
  completeAuth,
  disconnect,
  lookupChannel,
  parseChannelQuery,
  parseDuration,
  readTokens,
  recentUploads,
  redirectUri,
  refreshChannel,
  rescheduleVideo,
  searchChannels,
  setThumbnail,
  uploadVideo,
  videoFacts,
  videoStatus,
  videoStatuses,
  videoStudioUrl,
  videoUrl,
  youtubeStatus,
  YouTubeError,
  type Channel,
  type ChannelBrief,
  type UploadedVideo,
  type VideoFacts,
  type VideoMeta,
  type YouTubeStatus,
} from "./infrastructure/youtube/youtube-api";

export {
  affordable,
  canUpload,
  charge,
  markExhausted,
  quotaState,
  QUOTA_COSTS,
  seedSpentToday,
  type QuotaOp,
  type QuotaState,
} from "./application/quota";

export { syncPublished, syncPublishedQuietly } from "./application/publish-sync";

export {
  actsOf,
  cardOf,
  cardPatch,
  cardProblems,
  defaultDescription,
  parseCard,
  sanitizeCard,
  sourcesOf,
  splitTags,
  suggestCard,
  PRIVACIES,
  PRIVACY_LABELS,
  TITLE_MAX,
  DESCRIPTION_MAX,
  TAGS_MAX_CHARS,
  type Card,
  type Privacy,
} from "./application/card";

export { composeDescription, timecode, type Chapter } from "./domain/description";
