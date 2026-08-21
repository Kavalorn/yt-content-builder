import { Card, ErrorNote, Note } from "@/shared/ui";
import { useWorkspace } from "@/shared/model";
import { JobCard, useJobs } from "@/entities/job";

export function JobQueue() {
  const { data: jobs, error } = useJobs();
  const selected = useWorkspace((s) => s.selectedJobId);
  const select = useWorkspace((s) => s.select);

  return (
    <Card title="Задачі">
      <ErrorNote error={error} />
      <div className="jobs">
        {jobs?.length === 0 && <Note>поки порожньо</Note>}
        {jobs?.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            active={selected === job.id}
            onSelect={() => select(job.id)}
          />
        ))}
      </div>
    </Card>
  );
}
