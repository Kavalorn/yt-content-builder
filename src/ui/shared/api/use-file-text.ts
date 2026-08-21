import { useQuery } from "@tanstack/react-query";
import { fetchText } from "./http";

/**
 * Текстовий артефакт із диска — сценарій, план, лог.
 *
 * Файл незмінний доти, доки крок не перезапустили, тож кешується назавжди:
 * перемикання між задачами не має перечитувати мегабайт сценарію.
 */
export const useFileText = (path: string | undefined) =>
  useQuery({
    queryKey: ["file", path ?? ""],
    queryFn: () => fetchText(path!),
    enabled: Boolean(path),
    staleTime: Infinity,
    retry: false,
  });
