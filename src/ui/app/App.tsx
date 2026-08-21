import { DashboardPage } from "@/pages/dashboard";
import { QueryProvider } from "./providers/QueryProvider";

export function App() {
  return (
    <QueryProvider>
      <div className="shell">
        <header className="masthead">
          <h1>
            yt<span>·</span>content<span>·</span>builder
          </h1>
          <span className="note">сценарій → озвучка → музика → сцени → рендер</span>
        </header>

        <DashboardPage />
      </div>
    </QueryProvider>
  );
}
