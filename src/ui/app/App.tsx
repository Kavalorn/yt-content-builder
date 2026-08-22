import { cx } from "@/shared/lib";
import { useView, useWorkspace, type View } from "@/shared/model";
import { JobPage } from "@/pages/job";
import { JobsPage } from "@/pages/jobs";
import { MusicPage } from "@/pages/music";
import { NewJobPage } from "@/pages/new-job";
import { ThumbnailPage } from "@/pages/thumbnail";
import { EnvBanner } from "@/widgets/env-banner";
import { QueryProvider } from "./providers/QueryProvider";

/**
 * Чотири розділи, які людина відкриває сама. Сторінки задачі й створення в
 * навігації немає навмисно: у першу заходять із списку, у другу — кнопкою
 * звідти ж, і обидві мають зрозумілий шлях назад.
 */
const NAV: { view: View; label: string }[] = [
  { view: "queue", label: "Задачі" },
  { view: "thumbs", label: "Мініатюри" },
  { view: "music", label: "Музика" },
];

export function App() {
  const view = useView();
  const show = useWorkspace((s) => s.show);

  // Сторінка задачі — продовження списку, а не окремий розділ: підсвічувати в
  // навігації треба те, звідки людина прийшла.
  const current = view === "job" || view === "new" ? "queue" : view;

  return (
    <QueryProvider>
      <div className="shell">
        <header className="masthead">
          <h1>
            yt<span>·</span>content<span>·</span>builder
          </h1>

          <nav className="nav">
            {NAV.map((item) => (
              <button
                key={item.view}
                className={cx(current === item.view && "on")}
                onClick={() => show(item.view)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </header>

        <EnvBanner />

        {view === "queue" && <JobsPage />}
        {view === "job" && <JobPage />}
        {view === "new" && <NewJobPage />}
        {view === "music" && <MusicPage />}
        {view === "thumbs" && <ThumbnailPage />}
      </div>
    </QueryProvider>
  );
}
