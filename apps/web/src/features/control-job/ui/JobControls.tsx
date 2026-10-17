import type { Job } from "@/shared/api";
import { Button, ErrorNote } from "@/shared/ui";
import { isLive, useCancelJob, useResumeJob } from "@/entities/job";
import { DeleteJobButton } from "@/features/delete-job";

/**
 * Зупинити прогін, продовжити його й прибрати задачу.
 *
 * «Продовжити» стоїть тут, а не тільки в рядку кроку, бо зупиняли теж тут — і
 * дві половини однієї дії мають бути в одному місці. У рядку кроку кнопка
 * з'являється лише для кроку з поміткою `failed`, а зупинена задача лишає свій
 * крок у черзі без помітки: спиняли ж не його, а весь прогін.
 *
 * Продовження нічого не скидає. Задача стає в чергу з того самого місця, а що
 * робити далі, вирішують самі кроки за файлами на диску.
 */
export function JobControls({ job }: { job: Job }) {
  const cancel = useCancelJob(job.id);
  const resume = useResumeJob(job.id);

  // Стоїть і сама не піде: зупинили руками або впало. `waiting` сюди не
  // належить — там задача чекає натискання у своїй панелі, і саме воно її й рушить.
  const stopped = job.status === "cancelled" || job.status === "failed";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isLive(job.status) && (
        <Button
          variant="outline"
          size="sm"
          disabled={cancel.isPending}
          onClick={() => cancel.mutate()}
        >
          зупинити
        </Button>
      )}

      {/* Той самий «продовжити» на сервері: запланованій він знімає години й ставить у чергу. */}
      {job.status === "scheduled" && (
        <Button
          variant="outline"
          size="sm"
          disabled={resume.isPending}
          onClick={() => resume.mutate()}
        >
          {resume.isPending ? "запускаю…" : "почати зараз"}
        </Button>
      )}

      {stopped && (
        <Button
          variant="outline"
          size="sm"
          disabled={resume.isPending}
          title="стати в чергу з того ж місця — зроблене лишається на диску"
          onClick={() => resume.mutate()}
        >
          {resume.isPending ? "продовжую…" : "продовжити"}
        </Button>
      )}

      <DeleteJobButton job={job} />

      <ErrorNote error={cancel.error ?? resume.error} />
    </div>
  );
}
