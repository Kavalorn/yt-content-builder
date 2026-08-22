import { useQuery } from "@tanstack/react-query";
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

/** Модель і глибина однакові для всіх видів викликів — беремо перше значення. */
export function defaultChoice(defaults: Defaults | undefined) {
  const first = Object.values(defaults?.profiles ?? {})[0];
  return { model: first?.model ?? "sonnet", effort: first?.effort ?? "medium" };
}
