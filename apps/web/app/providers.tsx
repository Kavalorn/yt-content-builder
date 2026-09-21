"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/shared/ui";

/**
 * Кеш запитів.
 *
 * Повтори вимкнено свідомо: сервер тут локальний, а помилки з нього — не збої
 * мережі, а змістовні відмови на кшталт «крок у стані waiting». Повторювати
 * такий запит тричі означає лише втричі пізніше показати текст помилки.
 *
 * Фонового оновлення при поверненні у вкладку теж немає: усе, що змінюється,
 * приходить потоком подій, а вкладку тримають відкритою годинами.
 *
 * Клієнт створюється в `useState`, а не модульною змінною: так він живе рівно
 * стільки, скільки дерево над ним, і не тягнеться між перезавантаженнями
 * сторінки в розробці.
 */
export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
            staleTime: 5000,
          },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <TooltipProvider>{children}</TooltipProvider>
    </QueryClientProvider>
  );
}
