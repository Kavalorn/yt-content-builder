import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { VoiceAnchor, VoiceLab, VoiceModels, VoiceSample, VoiceTake } from "@/shared/api";

/**
 * Пісочниця моделей мовлення OpenRouter — сторінка «Голос».
 *
 * Той самий устрій, що в пісочниці картинок: каталог тримає сервер, прогін
 * один на сервері й опитується, записи читаються з диска.
 */

export function useVoiceModels() {
  return useQuery({
    queryKey: qk.voiceModels,
    queryFn: () => http.get<VoiceModels>("/api/voice/models"),
    staleTime: 10 * 60_000,
  });
}

/** «Оновити» — сервер перечитує каталог, не чекаючи своєї години. */
export function useRefreshVoiceModels() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.get<VoiceModels>("/api/voice/models?refresh=1"),
    onSuccess: (data) => client.setQueryData(qk.voiceModels, data),
  });
}

/** Зірочка ставиться одразу, не чекаючи сервера. */
export function useToggleVoiceFavorite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { model: string; on: boolean }) => http.put<string[]>("/api/voice/favorites", input),
    onMutate: async ({ model, on }) => {
      await client.cancelQueries({ queryKey: qk.voiceModels });
      const before = client.getQueryData<VoiceModels>(qk.voiceModels);
      if (before) {
        client.setQueryData<VoiceModels>(qk.voiceModels, {
          ...before,
          models: before.models.map((m) => (m.id === model ? { ...m, favorite: on } : m)),
        });
      }
      return { before };
    },
    onError: (_error, _input, ctx) => {
      if (ctx?.before) client.setQueryData(qk.voiceModels, ctx.before);
    },
    onSettled: () => client.invalidateQueries({ queryKey: qk.voiceModels }),
  });
}

/** Еталонні голоси каналу — лежать на диску й міняються хіба між сесіями. */
export function useVoiceSamples() {
  return useQuery({
    queryKey: qk.voiceSamples,
    queryFn: () => http.get<VoiceSample[]>("/api/voice/samples"),
    staleTime: 10 * 60_000,
  });
}

// ── голоси локальної озвучки ────────────────────────────────────────────────

export function useVoiceAnchors() {
  return useQuery({
    queryKey: qk.voiceAnchors,
    queryFn: () => http.get<VoiceAnchor[]>("/api/voice/anchors"),
  });
}

/**
 * Новий чи прибраний голос видно ще в трьох списках: вибір голосу задачі,
 * еталони пісочниці OpenRouter і сирі записи в «Покращенні голосу».
 */
const voicesChanged = (client: ReturnType<typeof useQueryClient>, anchors: VoiceAnchor[]) => {
  client.setQueryData(qk.voiceAnchors, anchors);
  for (const queryKey of [qk.voices, qk.voiceSamples, qk.enhanceSources]) {
    void client.invalidateQueries({ queryKey });
  }
};

export type NewVoiceInput = { name: string; text: string; file: File };

export function useAddVoice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ name, text, file }: NewVoiceInput) => {
      const body = new FormData();
      body.set("file", file);
      body.set("fileName", file.name);
      body.set("name", name);
      body.set("text", text);
      return http.form<VoiceAnchor[]>("/api/voice/anchors", body);
    },
    onSuccess: (anchors) => voicesChanged(client, anchors),
  });
}

/** Відсутнє поле лишається як є. Невдача теж перечитує список: текст міг уже змінитись, а ім'я — ні. */
export function useEditVoice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ voice, ...change }: { voice: string; name?: string; text?: string }) =>
      http.patch<VoiceAnchor[]>(`/api/voice/anchors/${encodeURIComponent(voice)}`, change),
    onSuccess: (anchors) => voicesChanged(client, anchors),
    onError: () => void client.invalidateQueries({ queryKey: qk.voiceAnchors }),
  });
}

export function useRemoveVoice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => http.del<VoiceAnchor[]>(`/api/voice/anchors/${encodeURIComponent(name)}`),
    onSuccess: (anchors) => voicesChanged(client, anchors),
  });
}

/** Справжня ціна запису доходить секунд за десять-п'ятнадцять після нього. */
const COST_WINDOW_MS = 45_000;

const awaitingCost = (lab: VoiceLab | undefined) =>
  lab?.takes.some((t) => t.cost === null && t.generationId && Date.now() - t.createdAt < COST_WINDOW_MS) ?? false;

/**
 * Поки прогін іде — щосекунди. Поки записи чекають справжньої ціни — раз на
 * три секунди, щоб «≈» змінилось на число саме. Щойно прогін скінчився,
 * записи перечитуються — свіжі лягають у «Записи» самі.
 */
export function useVoiceLab() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: qk.voiceLab,
    queryFn: () => http.get<VoiceLab>("/api/voice/lab"),
    refetchInterval: (query) =>
      query.state.data?.running ? 1000 : awaitingCost(query.state.data) ? 3000 : 30_000,
  });
  const finishedAt = query.data?.running ? null : (query.data?.finishedAt ?? null);
  useEffect(() => {
    if (finishedAt) void client.invalidateQueries({ queryKey: qk.voiceTakes });
  }, [finishedAt, client]);
  return query;
}

export type VoiceLabInput = {
  model: string;
  text: string;
  voice?: string;
  speed?: number;
  count: number;
  /** Еталонний голос каналу — для моделей, що клонують голос. */
  clone?: string;
  /** `provider.options`: постачальник → його власні параметри. */
  options: Record<string, Record<string, unknown>>;
  /** По частинах між рядками `<--->`: кожна — окремий запит, запис — їхня склейка. */
  parts?: boolean;
};

export function useStartVoiceLab() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: VoiceLabInput) => http.post<VoiceLab>("/api/voice/lab", input),
    onSuccess: (state) => client.setQueryData(qk.voiceLab, state),
  });
}

/** Новий дубль однієї частини запису по частинах — прогін іде так само, як «Озвучити». */
export function useRedoVoicePart() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { take: string; part: number }) => http.post<VoiceLab>("/api/voice/lab/part", input),
    onSuccess: (state) => client.setQueryData(qk.voiceLab, state),
  });
}

export function useCancelVoiceLab() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.del<VoiceLab>("/api/voice/lab"),
    onSuccess: (state) => client.setQueryData(qk.voiceLab, state),
  });
}

/** Збережені записи моделі; `null` — усіх моделей. */
export function useVoiceTakes(model: string | null) {
  return useQuery({
    queryKey: qk.voiceTakesOf(model),
    queryFn: () =>
      http.get<VoiceTake[]>(`/api/voice/lab/takes${model ? `?model=${encodeURIComponent(model)}` : ""}`),
  });
}
