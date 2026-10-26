import { cn } from "@/shared/lib";
import { Segmented } from "@/shared/ui";
import { useDefaults, useSaveFindSources, type FindSources } from "../api/hooks";

const OPTIONS: { value: FindSources; label: string }[] = [
  { value: "auto", label: "авто" },
  { value: "manual", label: "вручну" },
];

/**
 * Добирати першоджерела, коли матеріалу замало на довжину.
 *
 * Перемикач один на всі задачі, а стоїть у двох місцях: у формі, де дають
 * посилання, і на кроці сценарію — там видно, що з добору вийшло, і звідти ж
 * «Переписати» піде вже по-новому.
 */
export function FindSourcesToggle({ className }: { className?: string }) {
  const { data } = useDefaults();
  const save = useSaveFindSources();

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", className)}>
      добирати
      <Segmented
        value={data?.findSources ?? "auto"}
        options={OPTIONS}
        disabled={!data || save.isPending}
        onChange={(mode) => save.mutate(mode)}
      />
    </span>
  );
}
