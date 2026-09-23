import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { ClaudeCatalogState } from "@/shared/api";

/**
 * Моделі підписки Claude: стан звірки з Claude Code, звірка, оновлення.
 *
 * Список моделей їде в тих самих відповідях, що й вибір моделі, — у картці
 * задачі, у формі й у типовому виборі. Тож щойно звірка скінчилась, ці
 * відповіді перепитуються: інакше Opus 5.5 з'явилась би тут, а в панелі вибору
 * її довелося б чекати до перезавантаження сторінки.
 */

export type ClaudeReply = ClaudeCatalogState & { note?: string };

const refreshModels = (client: QueryClient) => {
  void client.invalidateQueries({ queryKey: qk.defaults });
  void client.invalidateQueries({
    predicate: (q) => q.queryKey[0] === "job" && q.queryKey[2] === "profiles",
  });
};

export function useClaudeCatalog() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: qk.claudeCatalog,
    queryFn: () => http.get<ClaudeCatalogState>("/api/models/claude"),
    // Поки йде звірка чи оновлення — дивимось часто: кінець видно одразу.
    refetchInterval: (q) => (q.state.data?.updating || q.state.data?.checking ? 2_000 : 60_000),
  });

  // Нова мітка звірки — список моделей міг змінитись, панелям пора його перечитати.
  const seen = useRef<number | null | undefined>(undefined);
  const checkedAt = query.data?.checkedAt;
  useEffect(() => {
    if (checkedAt === undefined) return;
    if (seen.current !== undefined && seen.current !== checkedAt) refreshModels(client);
    seen.current = checkedAt;
  }, [checkedAt, client]);

  return query;
}

export function useCheckClaude() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.post<ClaudeReply>("/api/models/claude/check"),
    onSuccess: (next) => client.setQueryData(qk.claudeCatalog, next),
  });
}

export function useUpdateClaude() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.post<ClaudeReply>("/api/models/claude/update"),
    onSuccess: (next) => client.setQueryData(qk.claudeCatalog, next),
  });
}

export function useClaudeAutoUpdate() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (autoUpdate: boolean) => http.patch<ClaudeReply>("/api/models/claude", { autoUpdate }),
    onSuccess: (next) => client.setQueryData(qk.claudeCatalog, next),
  });
}
