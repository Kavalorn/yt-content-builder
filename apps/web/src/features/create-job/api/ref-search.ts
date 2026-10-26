import { useMutation } from "@tanstack/react-query";
import { http } from "@/shared/api";
import type { FoundRefs, ProviderId, ResearchDoc } from "@/shared/api";

/** Те, що зараз у формі, — і модель «Сценарію» з неї ж. */
export type RefSearchRequest = {
  owner: string | null;
  title: string;
  description: string;
  refs: string[];
  research: ResearchDoc | null;
  targetSec: number;
  provider: ProviderId;
  model: string;
  confirmPaid: boolean;
};

export const useRefSearchRequest = () =>
  useMutation({ mutationFn: (body: RefSearchRequest) => http.post<FoundRefs>("/api/references/find", body) });
