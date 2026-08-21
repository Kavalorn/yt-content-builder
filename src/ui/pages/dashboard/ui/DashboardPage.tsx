import { Card, Note } from "@/shared/ui";
import { useSelectedJobId } from "@/shared/model";
import { CreateJobForm } from "@/features/create-job";
import { EnvBanner } from "@/widgets/env-banner";
import { JobBoard } from "@/widgets/job-board";
import { JobQueue } from "@/widgets/job-queue";

/**
 * Єдиний екран: ліворуч — що запустити й що вже запущено, праворуч — обрана
 * задача. Маршрутизації немає навмисно, бо станів екрана рівно два.
 */
export function DashboardPage() {
  const selected = useSelectedJobId();

  return (
    <>
      <EnvBanner />

      <div className="layout">
        <div className="column">
          <Card title="Нове відео">
            <CreateJobForm />
          </Card>
          <JobQueue />
        </div>

        <div className="column">
          {selected ? (
            <JobBoard key={selected} jobId={selected} />
          ) : (
            <Card title="Нічого не вибрано">
              <Note>
                Створіть задачу ліворуч або оберіть наявну. Повний прогін
                двадцятихвилинного відео триває кілька годин — вкладку можна закрити,
                робота йде на сервері.
              </Note>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
