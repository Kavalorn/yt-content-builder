/**
 * Контракт мініатюри.
 *
 * Текст малює Remotion, а не модель: кирилицю жодна відкрита модель не пише
 * надійно, а тут вона виходить бренд-шрифтом і з точним кернінгом. Модель дає
 * лише фон, і саме тому все, що видно на мініатюрі, керується цими полями —
 * заміна розкладки не тягне за собою нічого, крім Thumbnail.tsx.
 */
export type ThumbProps = {
  /** Заголовок. Два рядки максимум — далі він перестає читатись у стрічці. */
  title: string;
  subtitle: string | null;
  /** Шлях відносно public/, напр. "thumb/my-slug/bg-1.png". null — суцільний фон. */
  background: string | null;
  accent: string;
  badge: string | null;
  logo: boolean;
  /** Номер кандидата — лише щоб упізнати варіант у теці. */
  variant: number;
};

export const defaultThumbProps: ThumbProps = {
  title: "Заголовок мініатюри",
  subtitle: null,
  background: null,
  accent: "#15F2D6",
  badge: null,
  logo: true,
  variant: 0,
};
