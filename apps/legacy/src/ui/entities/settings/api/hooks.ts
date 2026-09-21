import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { ModelInfo, Profile, StepKey, StepMode } from "@/shared/api";

/**
 * Значення за замовчуванням із config.json.
 *
 * Форма створення нічого не вигадує сама: моделі, рівні міркування, режими
 * кроків і голос приходять із того самого конфігу, з якого їх бере пайплайн.
 * Поки ці числа були зашиті в компонент, вони розходились із сервером мовчки.
 */

export type Defaults = {
  profiles: Record<string, Profile>;
  titles: Record<string, string>;
  efforts: string[];
  models: ModelInfo[];
  pricedAt: string;
  stepModes: Record<StepKey, StepMode>;
  voice: string;
};

export const useDefaults = () =>
  useQuery({
    queryKey: qk.defaults,
    queryFn: () => http.get<Defaults>("/api/defaults"),
    staleTime: Infinity,
  });

/** Задача, що стоїть через вичерпаний ліміт моделі. */
export type Limited = {
  id: string;
  title: string;
  /** Коли завели. Список іде в тому порядку, у якому задачі й підуть у роботу. */
  createdAt: number;
  retryAt: number;
  tries: number;
  exhausted: boolean;
  message: string | null;
};

export type AppSettings = {
  autoResumeOnLimit: boolean;
  /** Чи писати в журнал те, що модель проговорює по ходу кроку. */
  logTalk: boolean;
  limited: Limited[];
};

/**
 * Наскрізні налаштування.
 *
 * Оновлюються самі: список тих, хто чекає на ліміт, живий — година настає без
 * участі людини, і сторінка має це показати, а не залишитись зі знімком.
 */
export const useSettings = () =>
  useQuery({
    queryKey: qk.settings,
    queryFn: () => http.get<AppSettings>("/api/settings"),
    refetchInterval: 15_000,
  });

export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Pick<AppSettings, "autoResumeOnLimit" | "logTalk">>) =>
      http.patch<AppSettings>("/api/settings", patch),
    onSuccess: (next) => client.setQueryData(qk.settings, next),
  });
}

/** Модель і глибина однакові для всіх видів викликів — беремо перше значення. */
export function defaultChoice(defaults: Defaults | undefined) {
  const first = Object.values(defaults?.profiles ?? {})[0];
  return { model: first?.model ?? "sonnet", effort: first?.effort ?? "medium" };
}
