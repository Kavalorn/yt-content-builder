import Link from "next/link";
import {
  AbThumbs,
  AbTitles,
  phaseLine,
  phaseOf,
  shortDay,
  useAbTests,
} from "@/entities/ab-test";
import { cn } from "@/shared/lib";
import { ErrorNote, Note } from "@/shared/ui";

/**
 * A/B-тести всіх відео — що з чого вибирали й що лишилось на відео.
 *
 * Це історія, на якій потім вирішують, яка мініатюра працює на каналі. Тому
 * набір показаний цілком, а не лише переможець: без програлих не видно, з
 * чим він змагався, і висновок «жирний текст перемагає» не було б з чого
 * зробити.
 */
export function AbHistory() {
  const { data: tests, isLoading, error } = useAbTests();

  if (isLoading) return <Note>завантажую…</Note>;
  if (error) return <ErrorNote error={error} />;
  if (!tests?.length) return <Note>Тестів ще не було — набір з'являється після публікації</Note>;

  return (
    <ul className="grid gap-4">
      {tests.map((test) => {
        const phase = phaseOf(test);
        const decided = phase === "decided";
        // Назва — та, під якою відео живе зараз, якщо це відомо.
        const title = test.titles[decided && test.keptTitle !== null ? test.keptTitle : 0];

        return (
          <li key={test.videoId} className="grid gap-2 border-b pb-4 last:border-0 last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <Link href={`/jobs/${test.jobId}`} className="text-primary min-w-0 text-sm hover:underline">
                {title ?? test.videoId}
              </Link>
              <span
                className={cn(
                  "text-xs",
                  decided ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {shortDay(test.createdAt)} · {phaseLine(test)}
              </span>
            </div>

            {test.thumbs.length > 1 && (
              <AbThumbs
                className="max-w-xl"
                files={test.thumbs}
                kept={test.keptThumb}
                decided={decided}
              />
            )}
            {test.titles.length > 1 && (
              <AbTitles titles={test.titles} kept={test.keptTitle} decided={decided} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
