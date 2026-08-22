import { Card } from "@/shared/ui";
import { useWorkspace } from "@/shared/model";
import { CreateJobForm, useDraft } from "@/features/create-job";
import { TimeReport } from "@/widgets/time-report";

/**
 * Форма створення на власному екрані.
 *
 * У ній півтора десятка полів — назва, опис, тривалість, голос, музика, модель
 * і режим кожного з восьми кроків. У бічній колонці вона займала всю висоту й
 * була відкрита завжди, хоч заповнюють її раз на відео.
 *
 * Чернетка переживає перехід сюди й назад: вона в zustand, а не в полях
 * компонента, — тож піти по трек у бібліотеку посеред заповнення можна без
 * втрат.
 */
export function NewJobPage() {
  const back = useWorkspace((s) => s.back);
  const draft = useDraft();

  return (
    <div className="page-narrow">
      <div className="page-head">
        <button className="crumb" onClick={back}>
          ← назад
        </button>
        <h2>Нове відео</h2>
      </div>
      <div className="page-body">
        <Card>
          <CreateJobForm />
        </Card>

        <Card title="Скільки це триватиме">
          <TimeReport
            targetSec={Math.round(draft.minutes * 60)}
            musicMode={draft.musicMode}
          />
        </Card>
      </div>
    </div>
  );
}
