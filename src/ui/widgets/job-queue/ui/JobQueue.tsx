import { ErrorNote, Note } from "@/shared/ui";
import { useWorkspace } from "@/shared/model";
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
  const selected = useWorkspace((s) => s.selectedJobId);
  const open = useWorkspace((s) => s.open);

  return (
    <>
      <ErrorNote error={error} />
      {jobs?.length === 0 && <Note>поки порожньо — почніть з «Нове відео»</Note>}
      <div className="job-grid">
        {jobs?.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            active={selected === job.id}
            onSelect={() => open(job.id)}
          />
        ))}
      </div>
    </>
  );
}
