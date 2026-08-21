import { useInfiniteQuery } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { SessionPage } from "@/shared/api";

/**
 * Стрічка розмови з диска.
 *
 * Читається з `~/.claude/projects/<...>/<uuid>.jsonl` — того самого файлу, що
 * його відкриває `claude --resume`. Найбільша стрічка на цій машині важить
 * 71 МБ, тож сервер віддає хвіст, а не файл: перша сторінка — остання, старіше
 * добирається за `before`. Через це порядок сторінок зворотний до
 * хронологічного, і розвертає його `entriesOf`.
 */

const PAGE = 200;

export const useSessionTail = (sessionId: string) =>
  useInfiniteQuery({
    queryKey: qk.session(sessionId),
    queryFn: ({ pageParam }) => {
      const q = new URLSearchParams({ limit: String(PAGE) });
      if (pageParam !== undefined) q.set("before", String(pageParam));
      return http.get<SessionPage>(`/api/sessions/${sessionId}?${q}`);
    },
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => (last.from > 0 ? last.from : undefined),
    staleTime: Infinity,
  });

export const sessionRawUrl = (sessionId: string) => `/api/sessions/${sessionId}/raw`;

export const entriesOf = (pages: SessionPage[]) =>
  [...pages].reverse().flatMap((page) => page.entries);
