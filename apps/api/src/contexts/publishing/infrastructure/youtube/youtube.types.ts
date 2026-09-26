export type Credentials = { clientId: string; clientSecret: string; redirectUri: string };

export type Tokens = {
  refreshToken: string;
  accessToken: string | null;
  expiresAt: number;
  /** На що згода була в мить підключення: старий токен про новий скоуп не знає. */
  scope: string;
};

/** Власник токена очима `channels.list`. */
export type OwnChannel = { id: string; title: string; handle: string | null; thumb: string | null };

/**
 * Кому приписати витрату квоти й від чийого імені йти. `channel` порожній —
 * годиться будь-який живий канал (розвідка по публічних даних).
 */
export type Spend = {
  jobId?: string | null;
  note?: string | null;
  channel?: string | null;
  /** Чий проєкт платить — знає лише той, хто взяв токен. */
  project?: string | null;
};

export type VideoMeta = {
  title: string;
  description: string;
  tags: string[];
  categoryId: string;
  privacyStatus: "private" | "unlisted" | "public";
  /** ISO-час відкладеної публікації; разом із ним приватність мусить бути `private`. */
  publishAt?: string | null;
  madeForKids: boolean;
  language?: string | null;
};

export type UploadedVideo = {
  id: string;
  url: string;
  privacyStatus: string;
  publishAt: string | null;
  uploadStatus: string | null;
};

export type VideoStatus = {
  id: string;
  privacyStatus: string;
  /** `null` — або вже вийшло, або дати не було. */
  publishAt: string | null;
  uploadStatus: string | null;
  madeForKids: boolean;
  embeddable: boolean;
  license: string;
  publicStatsViewable: boolean;
};

/** Назва й мініатюра, які глядач бачить зараз. */
export type VideoLook = { id: string; title: string; thumbUrl: string };

export type ChannelBrief = {
  id: string;
  title: string;
  /** Плейлист завантажень `UU…`. */
  uploads: string;
  handle: string | null;
  thumb: string | null;
  /** `null` — канал їх ховає. */
  subs: number | null;
  views: number | null;
  videoCount: number | null;
  description: string | null;
};

export type VideoFacts = {
  id: string;
  channelId: string;
  title: string;
  publishedAt: number;
  durationSec: number;
  views: number;
  likes: number | null;
  comments: number | null;
  thumb: string | null;
  description: string | null;
  /** Приховане бачить лише власник. */
  privacy: string | null;
  /** `null` — уже вийшло або не планувалось. */
  scheduledAt: number | null;
};
