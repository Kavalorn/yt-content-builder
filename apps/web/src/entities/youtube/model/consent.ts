import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { http } from "@/shared/api";
import type { YouTubeStatus } from "@/shared/api";
import { useYouTube } from "../api/hooks";

/**
 * Згода Google — від кнопки до повернення.
 *
 * Згода проходить у сусідній вкладці, звідки нам ніхто не постукає, тож поки
 * вона відкрита — опитуємо стан. Чекаємо не «підключення» (канал міг бути
 * підключений і до того), а ЗМІНИ: нового каналу, свіжої згоди відомого. Щойно
 * список каналів став іншим, ніж був на момент кліку, опитування гасне.
 *
 * Покинуту вкладку ніхто не закриває, тож чекаємо не вічно — десять хвилин
 * вистачає навіть на вхід у забутий акаунт.
 */

const PATIENCE_MS = 10 * 60_000;

/** Відбиток списку каналів: змінюється від нового каналу й від свіжої згоди старого. */
const printOf = (status: YouTubeStatus | undefined): string =>
  (status?.channels ?? []).map((c) => `${c.id}:${c.connectedAt}:${c.state}`).join("|");

/** Кого чекаємо: id каналу, що перепідключається, або `null` — новий. */
type Waiting = { print: string; target: string | null };

export function useConsent() {
  const [wait, setWait] = useState<Waiting | null>(null);
  const { data: status } = useYouTube(wait !== null);
  const print = printOf(status);

  useEffect(() => {
    if (wait && print !== wait.print) setWait(null);
  }, [print, wait]);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(null), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [wait]);

  // Посилання відкриває компонент, а не редирект: згода — у своїй вкладці, а
  // ця лишається на місці й підхоплює результат сама.
  const ask = useMutation({
    mutationFn: ({ channel, client }: { channel: string | null; client?: string | null }) =>
      http.post<{ url: string }>("/api/youtube/auth", client === undefined ? { channel } : { channel, client }),
  });

  /**
   * Почати згоду: без каналу — додати новий, з id — перепідключити відомий.
   *
   * `client` — через який проєкт Google Cloud: не передано — через той, яким
   * канал уже підключено; `null` — через спільний; id — через власний.
   */
  const open = (channel: string | null = null, client?: string | null) =>
    ask.mutate(
      { channel, client },
      {
        onSuccess: ({ url }) => {
          window.open(url, "_blank", "noopener");
          setWait({ print, target: channel });
        },
      },
    );

  /**
   * Посилання на згоду вже є — його дав сервер разом із новим клієнтом. Лишається
   * відкрити й чекати так само.
   */
  const follow = (url: string, channel: string | null) => {
    window.open(url, "_blank", "noopener");
    setWait({ print, target: channel });
  };

  /** Чи чекаємо саме цю згоду: `null` — новий канал, id — перепідключення. */
  const waitingFor = (channel: string | null) => wait !== null && wait.target === channel;

  return { open, follow, waitingFor, waiting: wait !== null, busy: ask.isPending, error: ask.error };
}
