import type { ClaudeCatalogSnapshot, ClaudeUpdateRecord } from "../claude-code/claude-catalog-snapshot";

export abstract class ClaudeCatalogRepository {
  abstract snapshot(): ClaudeCatalogSnapshot | null;
  abstract saveSnapshot(snapshot: ClaudeCatalogSnapshot): void;
  abstract lastUpdate(): ClaudeUpdateRecord | null;
  abstract saveLastUpdate(record: ClaudeUpdateRecord): void;
}
