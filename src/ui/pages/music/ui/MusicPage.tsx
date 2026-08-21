import { Card } from "@/shared/ui";
import { useWorkspace } from "@/shared/model";
import { TrackForge } from "@/features/generate-track";
import { TrackLibrary } from "@/widgets/track-library";

/**
 * Другий і останній екран: бібліотека підкладок.
 *
 * Її винесено з бічної колонки, бо там вона займала півформи заради дії, яку
 * роблять раз на кілька відео: треки живуть довше за задачі, і поратись із
 * ними логічніше окремо від створення нової.
 */
export function MusicPage() {
  const show = useWorkspace((s) => s.show);

  return (
    <>
      <div className="page-head">
        <button className="crumb" onClick={() => show("jobs")}>
          ← до задач
        </button>
        <h2>Музична бібліотека</h2>
        <span className="note">Ace-Step · outputs</span>
      </div>

      <div className="layout">
        <div className="column">
          <Card title="Новий трек">
            <TrackForge />
          </Card>
        </div>

        <div className="column">
          <Card title="Каталог">
            <TrackLibrary />
          </Card>
        </div>
      </div>
    </>
  );
}
