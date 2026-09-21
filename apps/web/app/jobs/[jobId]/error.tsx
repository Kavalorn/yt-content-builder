"use client";

import { useEffect } from "react";
import { Alert, AlertDescription, AlertTitle, Button } from "@/shared/ui";
import { useGoBack } from "@/shared/lib";

/**
 * Помилка всередині картки задачі.
 *
 * Окремо від загальної навмисно: тут майже завжди винна одна конкретна задача —
 * биті артефакти, зникла тека, обірвана стрічка подій, — і решта застосунку
 * працює. Тому звідси ведуть назад до списку, а не пропонують перезавантажити
 * весь інтерфейс.
 */
export default function JobError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const goBack = useGoBack();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <Alert variant="destructive">
        <AlertTitle>Задача не відкрилась</AlertTitle>
        <AlertDescription className="space-y-3">
          <p className="font-mono text-xs break-all">{error.message || "невідома помилка"}</p>
          <div className="flex gap-2">
            <Button onClick={reset}>Спробувати ще раз</Button>
            <Button variant="outline" onClick={goBack}>
              Назад
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}
