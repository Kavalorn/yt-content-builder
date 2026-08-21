import { useEffect, useState } from "react";

/**
 * Годинник, що йде, поки на екрані є що рахувати.
 *
 * Один виклик на кроці «сцени» триває годину; лічильник має тікати, але
 * будити React раз на секунду без потреби — ні. Тому інтервал живе тільки
 * поки `active`.
 */
export function useNow(active: boolean, everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [active, everyMs]);

  return now;
}
