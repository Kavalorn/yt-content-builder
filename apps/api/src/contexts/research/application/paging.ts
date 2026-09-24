/**
 * Зсув, який точно існує — для дошки трендів і стрічки новин.
 *
 * Сторінку відкривають і за посиланням, і після того, як обхід прибрав частину
 * записів із вікна. Впертись у порожнечу через те, що вчора там щось було, —
 * гірше, ніж показати останню сторінку: людина шукала відео чи новину, а не
 * конкретний зсув.
 */
export function clampOffset(offset: number, limit: number, total: number): number {
  if (limit === 0 || total === 0) return 0;
  const last = Math.floor((total - 1) / limit) * limit;
  return Math.min(Math.max(0, Math.floor(offset)), last);
}
