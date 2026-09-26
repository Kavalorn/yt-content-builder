import { channelOrActive } from "../../../publishing/public-api";

/**
 * Чия це розвідка: канал із запиту або обраний. Порожній рядок — каналів
 * немає зовсім, і список забере перший підключений.
 */
export const researchOwner = (raw: unknown): string =>
  channelOrActive(typeof raw === "string" && raw ? raw : null) ?? "";

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));
