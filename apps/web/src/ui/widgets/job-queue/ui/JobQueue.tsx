import { ErrorNote, Note } from "@/shared/ui";
import { JobCard, useJobs } from "@/entities/job";

/**
 * Усі задачі як сітка карток.
 *
 * Раніше цей список жив у бічній колонці завширшки 360 пікселів, де назва
 * відео обрізалась на третьому слові, а шість крапок пайплайну — єдине, за чим
 * задачу впізнають, — тулились у рядок під нею. Тепер це окремий екран: на
 * повній ширині в ряд стає три-чотири картки, і стан прогону видно з першого
 * погляду, без прокрутки.
 */
export function JobQueue() {
  const { data: jobs, error } = useJobs();

  return (
    <>
      <ErrorNote error={error} />
      {jobs?.length === 0 && <Note>поки порожньо — почніть з «Нове відео»</Note>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {jobs?.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </>
  );
}
