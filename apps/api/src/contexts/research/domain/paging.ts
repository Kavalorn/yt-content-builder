/**
 * Зсув, який точно існує: сторінку відкривають і за старим посиланням, і після
 * того, як обхід прибрав частину записів. Остання сторінка краща за порожнечу.
 */
export class Paging {
  static clampOffset(offset: number, limit: number, total: number): number {
    if (limit === 0 || total === 0) return 0;
    const last = Math.floor((total - 1) / limit) * limit;
    return Math.min(Math.max(0, Math.floor(offset)), last);
  }
}
