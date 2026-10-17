import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk, type ClaudeLoginState } from "@/shared/api";

/**
 * Вхід Claude Code в акаунт підписки — `claude auth login` на сервері.
 *
 * Поки вхід іде, стан питається часто: на машині з сервером він закінчується
 * колбеком браузера, без жодного натискання на цій сторінці.
 */

const LIVE: ClaudeLoginState["phase"][] = ["starting", "waiting", "checking"];

export const isLoginLive = (phase: ClaudeLoginState["phase"] | undefined) => !!phase && LIVE.includes(phase);

export function useClaudeLogin() {
  return useQuery({
    queryKey: qk.claudeLogin,
    queryFn: () => http.get<ClaudeLoginState>("/api/models/claude/login"),
    refetchInterval: (q) => (isLoginLive(q.state.data?.phase) ? 2_000 : 60_000),
  });
}

function useLoginStep<T>(send: (arg: T) => Promise<ClaudeLoginState>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (next) => client.setQueryData(qk.claudeLogin, next),
  });
}

export const useStartLogin = () => useLoginStep<void>(() => http.post<ClaudeLoginState>("/api/models/claude/login"));

export const useSendLoginCode = () =>
  useLoginStep((code: string) => http.post<ClaudeLoginState>("/api/models/claude/login/code", { code }));

export const useCancelLogin = () => useLoginStep<void>(() => http.del<ClaudeLoginState>("/api/models/claude/login"));
