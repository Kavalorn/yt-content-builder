"use client";

import { useEffect } from "react";
import { Alert, AlertDescription, AlertTitle, Button, InfoTip } from "@/shared/ui";

/**
 * Що видно, коли екран не намалювався.
 *
 * Доти на цьому місці була порожня сторінка: у продакшн-збірці Next не показує
 * ні тексту помилки, ні того, що вона взагалі сталась. Людина бачила білий
 * прямокутник і не знала, що робити далі — а робити майже завжди треба одне й
 * те саме: спробувати ще раз, бо сервер даних міг просто перезапускатись.
 *
 * Текст помилки лишається на екрані навмисно: це один комп'ютер і одна людина,
 * ховати від неї подробиці нема від кого, а з ними видно, чи це мережа, чи
 * зламаний розбір відповіді.
 */
export default function ErrorScreen({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <Alert variant="destructive">
        <AlertTitle>Екран не намалювався</AlertTitle>
        <AlertDescription className="space-y-3">
          <p className="font-mono text-xs break-all">{error.message || "невідома помилка"}</p>
          <p className="flex items-center gap-1">
            Найчастіше сервер саме перезапускається
            <InfoTip>
              Спробуйте ще раз. Якщо повторюється, подробиці — в журналі сервера (
              <code>logs/</code>).
            </InfoTip>
          </p>
          <div className="flex gap-2">
            <Button onClick={reset}>Спробувати ще раз</Button>
            <Button variant="outline" onClick={() => window.location.assign("/")}>
              До списку задач
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}
