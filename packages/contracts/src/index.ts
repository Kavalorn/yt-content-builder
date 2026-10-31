/**
 * Спільний словник сервера й інтерфейсу.
 *
 * Сюди переїхало те, що досі жило у двох місцях одночасно: ключі кроків, смуги
 * черги, стани задачі й типи відповідей `/api/*`. Обидві сторони тепер читають
 * один файл, а розходження стає помилкою збірки, а не дивною поведінкою
 * сторінки.
 */

export * from "./steps";
export * from "./job";
export * from "./models";
export * from "./channel";
export * from "./wire";
export * from "./analytics";
export * from "./thumb-templates";
export * from "./voice-pricing";
export * from "./voice-parts";
export * from "./local-voice";
export * from "./asset-sets";
export * from "./enhance";
export * from "./mastering";
export * from "./script";
