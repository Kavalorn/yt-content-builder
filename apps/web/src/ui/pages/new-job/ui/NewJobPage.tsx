import { ArrowLeftIcon } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";
import { CreateJobForm, DraftList, draftTargetSec, useDraft } from "@/features/create-job";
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
 * втрат. Закриту вкладку переживає вже не вона, а збережені чернетки: список
 * над формою — вхід до них.
 */
export function NewJobPage() {
  const back = useGoBack();
  const draft = useDraft();

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon />
          назад
        </Button>
        <h2 className="text-lg font-semibold">Нове відео</h2>
      </div>

      <DraftList />

      <Card>
        <CardContent>
          <CreateJobForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Скільки це триватиме</CardTitle>
        </CardHeader>
        <CardContent>
          <TimeReport targetSec={draftTargetSec(draft)} musicMode={draft.musicMode} />
        </CardContent>
      </Card>
    </div>
  );
}
