import { useView } from "@/shared/model";
import { DashboardPage } from "@/pages/dashboard";
import { MusicPage } from "@/pages/music";
import { ThumbnailPage } from "@/pages/thumbnail";
import { QueryProvider } from "./providers/QueryProvider";

export function App() {
  const view = useView();

  return (
    <QueryProvider>
      <div className="shell">
        <header className="masthead">
          <h1>
            yt<span>·</span>content<span>·</span>builder
          </h1>
          <span className="note">сценарій → озвучка → музика → сцени → рендер</span>
        </header>

        {view === "music" && <MusicPage />}
        {view === "thumbs" && <ThumbnailPage />}
        {view === "jobs" && <DashboardPage />}
      </div>
    </QueryProvider>
  );
}
