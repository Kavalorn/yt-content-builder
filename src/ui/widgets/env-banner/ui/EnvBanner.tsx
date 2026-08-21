import { Alert } from "@/shared/ui";
import { useHealth } from "@/entities/job";

/** Проєкти, яких немає на диску, або відсутній `claude` — до першого прогону. */
export function EnvBanner() {
  const { data } = useHealth();
  if (!data || data.problems.length === 0) return null;

  return (
    <Alert tone="warn" title="Оточення не готове:">
      <ul>
        {data.problems.map((problem) => (
          <li key={problem}>{problem}</li>
        ))}
      </ul>
    </Alert>
  );
}
