import type { ModelInfo } from "@ycb/contracts";

/** Моделі поза підпискою Claude — ті, до яких ходить pi. */
export abstract class ForeignModelCatalog {
  abstract list(): Promise<ModelInfo[]>;
}
