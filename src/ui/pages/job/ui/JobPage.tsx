import { Card, Note } from "@/shared/ui";
import { useSelectedJobId, useWorkspace } from "@/shared/model";
import { JobBoard } from "@/widgets/job-board";

/**
 * Одна задача на весь екран.
 *
 * Панелі кроків показують кадри, плеєр і мініатюру — усе це раніше жило в
 * колонці, від якої третину забирав список задач. Тепер ширина вся: відео в
 * панелі публікації видно як відео, а не як смужку.
 */
export function JobPage() {
  const selected = useSelectedJobId();
  const show = useWorkspace((s) => s.show);

  return (
    <>
      <div className="page-head">
        <button className="crumb" onClick={() => show("queue")}>
          ← до задач
        </button>
      </div>

      {selected ? (
        <JobBoard key={selected} jobId={selected} />
      ) : (
        <Card title="Нічого не вибрано">
          <Note>Оберіть задачу в списку — або заведіть нову.</Note>
        </Card>
      )}
    </>
  );
}
