import { useEffect, useState } from "react";
import { api } from "./api";

/**
 * Перегляд усього відео до рендеру.
 *
 * Всередині — Remotion Studio у iframe: той самий рушій, що потім рендерить,
 * тільки живий. Можна проскрабити всю тривалість зі звуком і побачити, як сцена
 * лягає на фразу, замість того щоб судити про це по чотирьох статичних кадрах.
 *
 * Перший запуск довгий — Studio збирає бандл проєкту, це секунд двадцять-сорок.
 * Тому кнопка одразу переходить у стан очікування, а не мовчить.
 */

export function Preview({
  compositionId,
  slug,
}: {
  compositionId: string;
  slug: string | null;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api.studioStatus().then((s) => {
      if (s.running) setUrl(s.url);
    });
  }, []);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const s = await api.studioStart(slug ?? undefined);
      setUrl(s.url);
      setOpen(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setStarting(false);
    }
  }

  async function stop() {
    setOpen(false);
    setUrl(null);
    try {
      await api.studioStop();
    } catch {
      /* уже мертвий — не привід показувати помилку */
    }
  }

  const target = url ? `${url}/${compositionId}` : null;

  return (
    <div style={{ marginTop: 12 }}>
      <div className="row">
        {!open && (
          <button
            className="ghost small"
            disabled={starting}
            onClick={() => (url ? setOpen(true) : start())}
          >
            {starting ? "запускаю перегляд…" : "Переглянути все відео"}
          </button>
        )}
        {open && (
          <>
            <button className="ghost small" onClick={() => setOpen(false)}>
              згорнути
            </button>
            <button className="ghost small" onClick={stop}>
              зупинити перегляд
            </button>
            {target && (
              <a className="small" href={target} target="_blank" rel="noreferrer">
                відкрити в окремій вкладці
              </a>
            )}
          </>
        )}
        {starting && (
          <span className="muted small">Studio збирає бандл — секунд тридцять.</span>
        )}
      </div>

      {error && <div className="err">{error}</div>}

      {open && target && (
        <>
          <iframe
            className="studio"
            src={target}
            title="Remotion Studio"
            allow="autoplay; fullscreen"
          />
          <div className="muted small" style={{ marginTop: 6 }}>
            Правки у файлах сцен підхоплюються тут одразу. Перед рендером перегляд
            зупиняється сам — інакше він ділив би ядра з рендером.
          </div>
        </>
      )}
    </div>
  );
}
