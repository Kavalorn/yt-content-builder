import { Card } from "@/shared/ui";
import { useWorkspace } from "@/shared/model";
import { ThumbForge } from "@/features/generate-thumb";
import { ThumbCandidates } from "@/widgets/thumb-candidates";

/**
 * Пісочниця мініатюр.
 *
 * Той самий ланцюг, що в кроці 7, тільки без задачі: заголовок, фон від моделі,
 * кадр від Remotion. Потрібна вона рівно для того, щоб підбирати макет і
 * формулювання, не запускаючи багатогодинний конвеєр і не чекаючи, поки дійде
 * черга до сьомого кроку.
 *
 * Композицію пише Клод, малює Remotion — генерації картинок у цьому ланцюзі немає.
 */
export function ThumbnailPage() {
  const show = useWorkspace((s) => s.show);

  return (
    <>
      <div className="page-head">
        <button className="crumb" onClick={() => show("jobs")}>
          ← до задач
        </button>
        <h2>Мініатюри</h2>
        <span className="note">пісочниця: те саме, що крок 7, тільки без задачі</span>
      </div>

      <div className="layout">
        <div className="column">
          <Card title="Прогін">
            <ThumbForge />
          </Card>
        </div>

        <div className="column">
          <Card title="Кандидати">
            <ThumbCandidates />
          </Card>
        </div>
      </div>
    </>
  );
}
