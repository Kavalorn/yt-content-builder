import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { ProfilesPayload, ProviderId, ProviderState, StepKey, StepMode } from "@/shared/api";

/**
 * Значення за замовчуванням із config.json.
 *
 * Форма створення нічого не вигадує сама: моделі, рівні міркування, режими
 * кроків і голос приходять із того самого конфігу, з якого їх бере пайплайн.
 * Поки ці числа були зашиті в компонент, вони розходились із сервером мовчки.
 */

/** Матеріалу замало на довжину: «авто» — модель добирає першоджерела сама, «вручну» — пише з того, що дали. */
export type FindSources = "auto" | "manual";

export type Defaults = ProfilesPayload & {
  stepModes: Record<StepKey, StepMode>;
  voice: string;
  /** Одне на всі задачі; діє з наступного прогону кроку сценарію. */
  findSources: FindSources;
};

/**
 * Типові значення й каталог моделей.
 *
 * Читались один раз на вкладку: конфіг за час роботи не міняється. Тепер у тій
 * самій відповіді їде готовність провайдерів, а вона міняється рівно тоді, коли
 * людина дописала ключ у `.secrets/providers.json`, — і вимагати за це
 * перезавантаження сторінки було б неввічливо. Хвилина — компроміс між цим і
 * тим, що каталог важить чотири сотні моделей.
 */
export const useDefaults = ({ enabled = true }: { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: qk.defaults,
    queryFn: () => http.get<Defaults>("/api/defaults"),
    staleTime: 60_000,
    // Там, де каталог потрібен лише в розгорнутому виборі, його не тягнуть заздалегідь.
    enabled,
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
  /** Готовність провайдерів: маска ключа, звідки він і чи потрібен узагалі. */
  providers: ProviderState[];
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

/**
 * Ключ провайдера.
 *
 * Сам ключ їде тільки в один бік. Назад приходить маска й те, що сказав
 * провайдер, — його ж і показуємо людині: «безкоштовний тариф, сьогодні
 * лишилось 43 з 50 запитів» відповідає на питання краще, ніж «збережено».
 */
export function useSaveProviderKey() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { provider: ProviderId; key?: string; remove?: boolean }) =>
      http.patch<AppSettings & { note: string }>("/api/settings/providers", input),
    onSuccess: (next) => {
      client.setQueryData(qk.settings, next);
      // Каталог моделей теж залежить від ключа: без нього рядки недоступні.
      void client.invalidateQueries({ queryKey: qk.defaults });
    },
  });
}

/** Типовий вибір моделі — той, з яким створюються нові задачі. */
export function useSaveDefaults() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      http.patch<Defaults>("/api/defaults/profiles", input),
    onSuccess: (next) => client.setQueryData(qk.defaults, next),
  });
}

export function useSaveFindSources() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (mode: FindSources) => http.patch<Defaults>("/api/defaults/sources", { mode }),
    onSuccess: (next) => client.setQueryData(qk.defaults, next),
  });
}

export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Pick<AppSettings, "autoResumeOnLimit" | "logTalk">>) =>
      http.patch<AppSettings>("/api/settings", patch),
    onSuccess: (next) => client.setQueryData(qk.settings, next),
  });
}

/** Типовий вибір для одного виду виклику — поки форма його не перекрила. */
export function defaultChoice(defaults: Defaults | undefined, key: string) {
  const row = defaults?.profiles[key];
  return {
    provider: row?.provider ?? ("anthropic" as const),
    model: row?.model ?? "sonnet",
    effort: row?.effort ?? "medium",
  };
}
