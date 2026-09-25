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
  /**
   * Токен каналу — для аналітики, яка ходить у свої API Google сама.
   *
   * Квоти Data API ці API не чіпають, тож і книгою витрат тут нема чого
   * рахувати; а згода, оновлення токена й позначка про протухлу згоду лишаються
   * тут, в одному місці.
   */
  accessToken,
  channelBrief,
  channelBriefs,
  lookupChannel,
  parseChannelQuery,
  parseDuration,
  recentUploads,
  redirectUri,
  rescheduleVideo,
  searchChannels,
  setThumbnail,
  uploadVideo,
  videoFacts,
  videoStatus,
  videoStatuses,
  videoStudioUrl,
  videoUrl,
  YouTubeError,
  type ChannelBrief,
  type UploadedVideo,
  type VideoFacts,
  type VideoMeta,
} from "./infrastructure/youtube/youtube-api";

/**
 * Канали.
 *
 * Обраний канал вирішує, для кого нове відео і чиї відео видно; уже заведене
 * відео їде на свій канал, хай який обраний. Тому сусідам віддаються обидва
 * питання окремо: `youtubeStatus` — про обраний, `channelOf` — про канал
 * конкретної задачі.
 */
export {
  addClient,
  affordableFor,
  channelIds,
  channelOf,
  channelOrActive,
  channelSetup,
  connectChannel,
  consentUrl,
  disconnectChannel,
  findChannel,
  forgetChannel,
  hasLiveChannel,
  liveChannels,
  projectOfChannel,
  quotaOfChannel,
  refreshChannel,
  setChannelApp,
  setChannelContact,
  setChannelSettings,
  switchChannel,
  youtubeStatus,
  type Connected,
} from "./application/channels";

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
  contactFor,
  cardProblems,
  defaultDescription,
  parseCard,
  sanitizeCard,
  sourcesOf,
  splitTags,
  suggestCard,
  titleTestFromIdeas,
  titlesFollow,
  PRIVACIES,
  PRIVACY_LABELS,
  TITLE_MAX,
  TITLE_TEST_MAX,
  DESCRIPTION_MAX,
  TAGS_MAX_CHARS,
  type Card,
  type Privacy,
} from "./application/card";

/**
 * A/B-тест назви й мініатюри. Сам тест іде в YouTube Studio — API для нього
 * немає, — тож звідси: набір у мить публікації, позначка «запущено» й підсумок
 * через два тижні.
 */
export {
  AbTestError,
  abTestOf,
  createAbTest,
  launchAbTest,
  listAbTests,
  resetAbTest,
  settleAbTest,
  watchAbTests,
  type AbTestInput,
  type AbVariant,
} from "./application/ab-tests";

/** Скільки варіантів бере тест YouTube: головний і ще два. */
export { MAX_VARIANTS as AB_VARIANTS } from "./domain/ab-test";

export { composeDescription, swapContact, timecode, type Chapter } from "./domain/description";
