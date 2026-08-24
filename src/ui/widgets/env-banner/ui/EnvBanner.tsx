import { TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui";
import { useHealth } from "@/entities/job";

/** Проєкти, яких немає на диску, або відсутній `claude` — до першого прогону. */
export function EnvBanner() {
  const { data } = useHealth();
  if (!data || data.problems.length === 0) return null;

  return (
    <Alert variant="warning">
      <TriangleAlertIcon />
      <AlertTitle>Оточення не готове</AlertTitle>
      <AlertDescription>
        <ul className="list-inside list-disc">
          {data.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
