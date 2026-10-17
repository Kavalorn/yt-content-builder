import { useMutation } from "@tanstack/react-query";
import { http } from "@/shared/api";
import type { ProviderId, ResearchDoc, TitleIdea, TitleIdeas } from "@/shared/api";

/** Те, що зараз у формі, — і модель «Опису для YouTube» з неї ж. */
export type TitleIdeasRequest = {
  owner: string | null;
  title: string;
  description: string;
  refs: string[];
  /** Лише в ручному режимі: там відео вже написане. */
  script: string;
  /** Звіт дослідження; у ручному режимі — `null`. */
  research: ResearchDoc | null;
  /** Скільки секунд озвучки треба наповнити — поле «Тривалість». */
  targetSec: number;
  /** Референси — моделі цілком, а не уривками. */
  full: boolean;
  provider: ProviderId;
  model: string;
  confirmPaid: boolean;
  /** Уже запропоноване — «ще 10» не має його повторювати. */
  avoid: string[];
  /** Правки до запропонованого, від давніших. */
  notes: string[];
  /** Список, до якого написали останню правку. */
  previous: TitleIdea[];
};

export const useTitleIdeasRequest = () =>
  useMutation({ mutationFn: (body: TitleIdeasRequest) => http.post<TitleIdeas>("/api/titles/ideas", body) });
