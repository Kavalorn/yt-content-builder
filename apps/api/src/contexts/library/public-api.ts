export { LibraryModule } from "./library.module";

export { TrackCatalog } from "./infrastructure/tracks/track-catalog";
export { MusicPoolService } from "./application/music-pool.service";
export { TrackName, TrackSelection, type Track } from "./domain/track";
export { ThumbRefName, type ThumbRef } from "./domain/thumb-ref";
/** Шаблони мініатюри й кадри за ними — для кроку 7. */
export { ThumbTemplateService } from "./application/thumb-template.service";
export { ImageRecipeRunner, type ImageRecipe, type RecipeFrame } from "./application/image-recipe.runner";
/** Набори бібліотеки — файли, які кроки сцен і мініатюри беруть за згадкою у відео. */
export {
  AssetLibraryService,
  type AssetSources,
  type PickedFile,
  type PickedSet,
  type ThumbLibraryRefs,
  type ThumbPlan,
} from "./application/asset-library.service";
/** Знаки брендів, яких у бібліотеці ще немає, — крок «Розкладка ассетів» шукає їх сам. */
export { BrandLogoService, type BrandVideo } from "./application/brand-logo.service";
export type { BrandLogo, BrandLogoStatus, LogoSource } from "./domain/brand-logo";
/** Інші знаки замість відкинутих людиною — шукає Claude, вибирає людина. */
export { LogoHuntService, type HuntOwner } from "./application/logo-hunt.service";
export type { HuntTarget } from "./domain/logo-hunt";

/** Порти, якими бібліотека питає виробництво; реалізує їх виробництво. */
export { TrackUsage, type TrackUse } from "./application/ports/track-usage.port";
export { VoiceUsage, type VoiceUse } from "./application/ports/voice-usage.port";
