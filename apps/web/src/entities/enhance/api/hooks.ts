import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type {
  EnhanceLab,
  EnhanceMastering,
  EnhanceModel,
  EnhanceRun,
  EnhanceSource,
  EnhanceStartInput,
  MasteringSettings,
} from "@/shared/api";

/**
 * Пісочниця «Покращення голосу».
 *
 * Той самий устрій, що на інших верстаках: прогін один на сервері й
 * опитується, джерела й готові прогони читаються з диска.
 */

/** Чи модель уже можна запускати — міняється, лише коли докачались ваги. */
export function useEnhanceModels() {
  return useQuery({
    queryKey: qk.enhanceModels,
    queryFn: () => http.get<EnhanceModel[]>("/api/enhance/models"),
  });
}

export function useEnhanceSources() {
  return useQuery({
    queryKey: qk.enhanceSources,
    queryFn: () => http.get<EnhanceSource[]>("/api/enhance/sources"),
  });
}

export function useAddEnhanceSource() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.set("file", file);
      // Ім'я окремим полем: у самому файлі сервер прочитав би кирилицю як latin1.
      body.set("name", file.name);
      return http.form<EnhanceSource[]>("/api/enhance/sources", body);
    },
    onSuccess: (sources) => client.setQueryData(qk.enhanceSources, sources),
  });
}

export function useRemoveEnhanceSource() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (path: string) => http.del<EnhanceSource[]>(`/api/enhance/sources?path=${encodeURIComponent(path)}`),
    onSuccess: (sources) => client.setQueryData(qk.enhanceSources, sources),
  });
}

/**
 * Поки прогін іде — щосекунди; коли стоїть — раз на пів хвилини, щоб побачити
 * прогін із сусідньої вкладки. Щойно скінчився, перечитуються прогони (там
 * новий) і моделі (перший прогін докачує ваги).
 */
export function useEnhanceLab() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: qk.enhanceLab,
    queryFn: () => http.get<EnhanceLab>("/api/enhance/lab"),
    refetchInterval: (query) => (query.state.data?.running ? 1000 : 30_000),
  });
  const finishedAt = query.data?.running ? null : (query.data?.finishedAt ?? null);
  useEffect(() => {
    if (!finishedAt) return;
    void client.invalidateQueries({ queryKey: qk.enhanceRuns });
    void client.invalidateQueries({ queryKey: qk.enhanceModels });
  }, [finishedAt, client]);
  return query;
}

export function useStartEnhance() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: EnhanceStartInput) => http.post<EnhanceLab>("/api/enhance/lab", input),
    onSuccess: (state) => client.setQueryData(qk.enhanceLab, state),
  });
}

export function useCancelEnhance() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.del<EnhanceLab>("/api/enhance/lab"),
    onSuccess: (state) => client.setQueryData(qk.enhanceLab, state),
  });
}

export function useEnhanceRuns() {
  return useQuery({
    queryKey: qk.enhanceRuns,
    queryFn: () => http.get<EnhanceRun[]>("/api/enhance/runs"),
  });
}

/** Прогони одного фрагмента — усі разом: рядок результатів і є фрагмент. */
export function useRemoveEnhanceRuns() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      let runs: EnhanceRun[] = [];
      for (const id of ids) runs = await http.del<EnhanceRun[]>(`/api/enhance/runs/${encodeURIComponent(id)}`);
      return runs;
    },
    onSuccess: (runs) => client.setQueryData(qk.enhanceRuns, runs),
  });
}

/** Вирівняна гучність для прогону, що йшов без неї: лише ffmpeg, модель удруге не рахує. */
export function useLevelEnhanceRun() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.post<EnhanceRun[]>(`/api/enhance/runs/${encodeURIComponent(id)}/level`),
    onSuccess: (runs) => client.setQueryData(qk.enhanceRuns, runs),
  });
}

/** «Студія» — мастеринг вирівняного звуку з чинними налаштуваннями: лише ffmpeg, секунди. */
export function useMasterEnhanceRun() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.post<EnhanceRun[]>(`/api/enhance/runs/${encodeURIComponent(id)}/master`),
    onSuccess: (runs) => client.setQueryData(qk.enhanceRuns, runs),
  });
}

export function useMastering() {
  return useQuery({
    queryKey: qk.enhanceMastering,
    queryFn: () => http.get<EnhanceMastering>("/api/enhance/mastering"),
    staleTime: Infinity,
  });
}

/** Налаштування мастерингу: сторінка шле їх, коли повзунок відпустили. */
export function useSetMastering() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (settings: MasteringSettings) => http.put<EnhanceMastering>("/api/enhance/mastering", settings),
    onSuccess: (state) => client.setQueryData(qk.enhanceMastering, state),
  });
}

/** Еквалайзер під звук цього прогону — сервер міряє спектр і кладе його в налаштування мастерингу. */
export function useBalanceEnhanceRun() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.post<EnhanceMastering>(`/api/enhance/runs/${encodeURIComponent(id)}/balance`),
    onSuccess: (state) => client.setQueryData(qk.enhanceMastering, state),
  });
}
