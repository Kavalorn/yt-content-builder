/**
 * Пошук підрядком — без регістру й без різнобою апострофів.
 *
 * Українське «п'ять» у назвах трапляється трьома різними знаками, і людина,
 * що набрала звичайний, має знайти всі три. Пробіли теж рівняються: подвійний
 * пробіл у назві не має ховати її від запиту з одинарним.
 */
export class TextSearch {
  static normalize(text: string): string {
    return text.toLocaleLowerCase("uk").replace(/[’ʼ`]/g, "'").replace(/\s+/g, " ").trim();
  }

  /** Чи є запит у тексті. Порожній запит пропускає все. */
  static matcher(query: string | undefined): (text: string) => boolean {
    const needle = TextSearch.normalize(query ?? "");
    if (!needle) return () => true;
    return (text) => TextSearch.normalize(text).includes(needle);
  }
}
