import { Injectable } from "@nestjs/common";
import { ChannelCatalog } from "../../../publishing/public-api";

/**
 * Чия це розвідка: канал із запиту або обраний. Порожній рядок — каналів
 * немає зовсім, і список забере перший підключений.
 */
@Injectable()
export class ResearchOwner {
  constructor(private readonly channels: ChannelCatalog) {}

  of(raw: unknown): string {
    return this.channels.orActive(typeof raw === "string" && raw ? raw : null) ?? "";
  }
}

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));
