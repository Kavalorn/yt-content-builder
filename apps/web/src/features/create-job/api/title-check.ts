import { useMutation } from "@tanstack/react-query";
import { http } from "@/shared/api";
import type { ProviderId, ResearchDoc, TitleCheck } from "@/shared/api";

/** Назва з кутом і матеріал форми — той самий, що йде в «10 назв». */
export type TitleCheckRequest = {
  title: string;
  description: string;
  refs: string[];
  /** Лише в ручному режимі: там відео вже написане. */
  script: string;
  research: ResearchDoc | null;
  /** Скільки секунд тексту треба наповнити. */
  targetSec: number;
  /** Референси — моделі цілком, а не уривками. */
  full: boolean;
  provider: ProviderId;
  model: string;
  confirmPaid: boolean;
};

export const useTitleCheckRequest = () =>
  useMutation({ mutationFn: (body: TitleCheckRequest) => http.post<TitleCheck>("/api/titles/check", body) });
