import { useState } from "react";
import { Button, ErrorNote, Note } from "@/shared/ui";
import { useStartStudio, useStopStudio, useStudio } from "../api/hooks";

/**
 * Перегляд усього відео до рендеру.
 *
 * Всередині — Remotion Studio у iframe: той самий рушій, що потім рендерить,
 * тільки живий. Можна проскрабити всю тривалість зі звуком і побачити, як
 * сцена лягає на фразу, замість того щоб судити про це по чотирьох кадрах.
 *
 * Перший запуск довгий — Studio збирає бандл, секунд тридцять. Тому кнопка
 * одразу переходить у стан очікування, а не мовчить.
 *
 * Studio показує композиції лише тієї відео-аппи, з якої його підняли. Тож
 * кнопка щоразу питає сервер: той відповідає одразу, коли Studio вже в аппі
 * цього відео, і перепідіймає його, коли там відкрита аппа іншого каналу.
 */
export function StudioPreview({
  compositionId,
  jobId,
}: {
  compositionId: string;
  jobId: string;
}) {
  // Розгорнутий iframe — стан рівно цієї панелі; сервер про нього не знає.
  const [open, setOpen] = useState(false);
  const { data: studio } = useStudio();
  const start = useStartStudio();
  const stop = useStopStudio();

  const url = studio?.running ? studio.url : null;
  const target = url ? `${url}/${compositionId}` : null;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {!open && (
          <Button
            variant="outline"
            size="sm"
            disabled={start.isPending}
            onClick={() => start.mutate(jobId, { onSuccess: () => setOpen(true) })}
          >
            {start.isPending ? "запускаю перегляд…" : "Переглянути все відео"}
          </Button>
        )}

        {open && (
          <>
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
              згорнути
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setOpen(false);
                stop.mutate();
              }}
            >
              зупинити перегляд
            </Button>
            {target && (
              <a
                className="text-primary text-xs hover:underline"
                href={target}
                target="_blank"
                rel="noreferrer"
              >
                відкрити в окремій вкладці
              </a>
            )}
          </>
        )}

        {start.isPending && <Note>Studio збирає бандл — секунд тридцять.</Note>}
      </div>

      <ErrorNote error={start.error} />

      {open && target && (
        <>
          <iframe
            className="bg-sunken h-[70vh] w-full rounded-lg border"
            src={target}
            title="Remotion Studio"
            allow="autoplay; fullscreen"
          />
          <Note>
            Правки у файлах сцен підхоплюються тут одразу. Перед рендером перегляд зупиняється сам —
            інакше він ділив би ядра з рендером.
          </Note>
        </>
      )}
    </div>
  );
}
