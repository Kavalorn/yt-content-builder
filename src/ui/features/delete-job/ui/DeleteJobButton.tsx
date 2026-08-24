import { useState } from "react";
import type { Job, PurgeResult } from "@/shared/api";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/shared/ui";
import { useDeleteJob } from "@/entities/job";
import { DeleteJobDialog, DeleteReport } from "./DeleteJobDialog";

/**
 * Видалення задачі разом із файлами.
 *
 * Стан тут локальний і таким має лишитись: відкрита плашка й підсумок живуть
 * рівно стільки, скільки триває сама дія, і нікого поза цією кнопкою не
 * стосуються.
 *
 * Підсумок показується не завжди, а лише коли є що сказати: щось не видалилось
 * або лишилось навмисно. Задача на цей момент уже зникла зі списку, тож інакше
 * ці рядки не побачив би ніхто.
 */
export function DeleteJobButton({ job }: { job: Job }) {
  const [asking, setAsking] = useState(false);
  const [report, setReport] = useState<PurgeResult | null>(null);
  // Задачі більше немає — на її адресі показувати нічого, тож ідемо в список.
  const navigate = useNavigate();
  const remove = useDeleteJob();

  const confirm = () => {
    remove.mutate(
      { jobId: job.id, purge: true },
      {
        onSuccess: ({ purge }) => {
          setAsking(false);
          void navigate({ to: "/" });
          if (purge && (purge.failed.length > 0 || purge.notes.length > 0)) setReport(purge);
        },
      },
    );
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setAsking(true)}>
        видалити
      </Button>

      {asking && (
        <DeleteJobDialog
          job={job}
          busy={remove.isPending}
          error={remove.error}
          onConfirm={confirm}
          onClose={() => {
            remove.reset();
            setAsking(false);
          }}
        />
      )}

      {report && <DeleteReport report={report} onClose={() => setReport(null)} />}
    </>
  );
}
