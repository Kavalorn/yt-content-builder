import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/shared/ui";
import { ChannelBar } from "@/entities/youtube";
import { isOnChannel, useJobs } from "@/entities/job";
import { JobQueue } from "@/widgets/job-queue";

/**
 * Список задач — головний екран.
 *
 * Він і є входом у все інше: звідси відкривають задачу, звідси ж заводять нову.
 * Раніше цей список тулився в бічній колонці поруч із формою створення, і два
 * різні за темпом заняття — «завести відео раз на день» і «стежити за тим, що
 * йде годинами» — ділили одну вузьку смугу.
 *
 * Смужка каналу внизу — статус, а не дія: підключають його раз, а бачити, на
 * який канал налаштований оркестратор, корисно постійно.
 */
export function JobsPage() {
  const { data: jobs } = useJobs();

  const active = jobs?.filter((j) => j.status === "running" || j.status === "waiting").length ?? 0;
  const onAir = jobs?.filter(isOnChannel).length ?? 0;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Задачі</h2>
        {jobs && (
          <span className="text-muted-foreground text-xs">
            {jobs.length}
            {active > 0 && ` · ${active} в роботі`}
            {onAir > 0 && ` · ${onAir} на каналі`}
          </span>
        )}
        <Link className={`${buttonVariants()} ml-auto`} to="/new">
          Нове відео
        </Link>
      </div>

      <JobQueue />

      <div className="mt-auto pt-2">
        <ChannelBar />
      </div>
    </>
  );
}
