/**
 * Контекст виробництва — ядро: задача та її шлях від назви до відео на каналі.
 *
 * Сусіди бачать лише модулі й типи. Усе, що вони питають у виробництва, іде
 * через порти, оголошені в них самих і реалізовані в `ProductionCoreModule`.
 */
export { ProductionModule } from "./production.module";
export { ProductionCoreModule } from "./production-core.module";
export type { Job, JobState, JobStep, SessionPhase } from "./domain/job";
export type { Act } from "./domain/parse/timings";
export type { Source } from "./domain/parse/sources";
