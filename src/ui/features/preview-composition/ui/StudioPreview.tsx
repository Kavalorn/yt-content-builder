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
 */
export function StudioPreview({
  compositionId,
  slug,
}: {
  compositionId: string;
  slug: string | null;
}) {
  // Розгорнутий iframe — стан рівно цієї панелі; сервер про нього не знає.
  const [open, setOpen] = useState(false);
  const { data: studio } = useStudio();
  const start = useStartStudio();
  const stop = useStopStudio();

  const url = studio?.running ? studio.url : null;
  const target = url ? `${url}/${compositionId}` : null;

  return (
    <div className="preview">
      <div className="row">
        {!open && (
          <Button
            variant="ghost"
            size="sm"
            disabled={start.isPending}
            onClick={() => {
              if (url) return setOpen(true);
              start.mutate(slug ?? undefined, { onSuccess: () => setOpen(true) });
            }}
          >
            {start.isPending ? "запускаю перегляд…" : "Переглянути все відео"}
          </Button>
        )}

        {open && (
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              згорнути
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setOpen(false);
                stop.mutate();
              }}
            >
              зупинити перегляд
            </Button>
            {target && (
              <a className="link" href={target} target="_blank" rel="noreferrer">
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
          <iframe className="studio" src={target} title="Remotion Studio" allow="autoplay; fullscreen" />
          <Note>
            Правки у файлах сцен підхоплюються тут одразу. Перед рендером перегляд
            зупиняється сам — інакше він ділив би ядра з рендером.
          </Note>
        </>
      )}
    </div>
  );
}
