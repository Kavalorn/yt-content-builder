import { useSyncExternalStore } from "react";

/**
 * Чи екран широкий — від `lg`, де стрічка стоїть поруч із бічною колонкою.
 *
 * На широкому картка змісту виїжджає вбік від новини й не закриває сусідніх;
 * на вузькому вбік їй нікуди, і вона стає під новиною.
 */
const QUERY = "(min-width: 1024px)";

const subscribe = (notify: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

export const useWide = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
