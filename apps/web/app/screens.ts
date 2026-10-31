/**
 * Ліниві екрани — по одному імпорту на кожен, і саме по одному.
 *
 * Кожна сторінка тягне свій екран через `next/dynamic`, бо все тут живе на
 * даних із браузера. Через це перший захід у розділ довго виглядав зламаним:
 * обгортка зʼявлялась порожня, програвала на порожнечі весь перехід, і вже
 * потім приїжджав вміст. Ліки прості — погріти код наперед, поки на пункт
 * наводять.
 *
 * А ось чому імпорти переїхали сюди, а не лишились на сторінках. Гріти треба
 * рівно той шматок, який потім завантажить сторінка, — і складальник ділить
 * код за місцем виклику `import()`, а не за іменем модуля. Два однакові
 * `import("@/views/jobs")` у різних файлах дають два окремі шматки: перевірено
 * складанням, один і той самий екран лежав у двох файлах по девʼять кілобайт.
 * Гріли б ми тоді один, а вантажився б інший.
 *
 * Тому виклик тут один на екран, а сторінка й смуга розділів беруть його
 * звідси. Тоді «погріти» і «відкрити» — це буквально та сама стрілка.
 */

export const jobsScreen = () => import("@/views/jobs");
export const jobScreen = () => import("@/views/job");
export const newJobScreen = () => import("@/views/new-job");
export const calendarScreen = () => import("@/views/calendar");
export const analyticsScreen = () => import("@/views/analytics");
export const analyticsVideoScreen = () => import("@/views/analytics-video");
export const trendsScreen = () => import("@/views/trends");
export const trendSourcesScreen = () => import("@/views/trend-sources");
export const thumbsScreen = () => import("@/views/thumbnail");
export const libraryScreen = () => import("@/views/library");
export const musicScreen = () => import("@/views/music");
export const voiceScreen = () => import("@/views/voice");
export const enhanceScreen = () => import("@/views/enhance");
export const settingsScreen = () => import("@/views/settings");
