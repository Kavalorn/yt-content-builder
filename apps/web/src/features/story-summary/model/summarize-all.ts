import { useEffect } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { ApiError, type NewsStory } from "@/shared/api";
import { summarizeStory } from "@/entities/news";
import { useActiveChannel } from "@/entities/youtube";
import { fitIncomplete } from "./fit";

/**
 * Зміст і оцінка для всієї сторінки стрічки — однією кнопкою, по одній новині.
 *
 * Разом не можна: у моделі змісту буває ліміт токенів за хвилину (у Groq —
 * 8000, а стаття — до п'яти тисяч), і дві статті одночасно впираються в 429.
 * По одній — а паузу, яку назвав провайдер, сервер перечікує сам, тож черга
 * лише повільна, а не червона.
 *
 * Сорок статей — це хвилин десять, і за цей час «гаряче» встигає пересунутись:
 * знизу сторінки виходять одні новини й заходять інші. Тому, поки на екрані та
 * сама сторінка з тими самими фільтрами, черга добирає й тих, що зайшли; ті, що
 * вийшли, однаково доскладаються. Узята новина вдруге за запуск не береться,
 * навіть якщо не вдалась.
 *
 * Відмова, однакова для кожної новини, чергу зупиняє: ліміт, якого сервер не
 * перечекав (добовий, підписки), немає ключа, платна без підтвердження, сервер
 * не відповідає. Відмова однієї статті (сайт не віддав сторінку) лягає на неї,
 * і черга йде далі.
 *
 * Черга живе поза компонентом: перемкнули вкладку — вона йде далі, повернулись
 * — видно, де вона.
 */

type Batch = {
  running: boolean;
  /** Канал, під який оцінюємо: чужій стрічці черга не показується. */
  owner: string | null;
  /** Сторінка й фільтри, де запустили: лише звідти черга добирає нові. */
  scope: string | null;
  /** Усе, що черга збирається скласти, — по порядку стрічки. */
  todo: string[];
  /** Уже взяті за цей запуск, разом із поточною. */
  tried: string[];
  current: string | null;
  /** Коли взяли поточну — для «скільки вже триває». */
  startedAt: number | null;
  stopping: boolean;
  /** Чому черга стала сама — до наступного запуску. */
  error: string | null;
};

const IDLE: Batch = {
  running: false,
  owner: null,
  scope: null,
  todo: [],
  tried: [],
  current: null,
  startedAt: null,
  stopping: false,
  error: null,
};

const useBatch = create<Batch>(() => IDLE);

/** Ліміт і відмови налаштувань — наступна новина отримала б те саме. */
const STOPS = new Set([409, 429]);

const stops = (error: unknown) => !(error instanceof ApiError) || STOPS.has(error.status);

async function drain(client: QueryClient): Promise<void> {
  for (;;) {
    const { todo, tried, owner, stopping } = useBatch.getState();
    const id = todo.find((t) => !tried.includes(t));
    if (!id || stopping) break;
    useBatch.setState({ current: id, startedAt: Date.now(), tried: [...tried, id] });

    let failed: unknown = null;
    try {
      await summarizeStory(id, { owner });
    } catch (error) {
      failed = error;
    }
    // Рядок відпускаємо, коли стрічка вже знає нове, — інакше він на мить порожніє.
    await client.invalidateQueries({ queryKey: ["news"] });
    useBatch.setState({ current: null });

    if (failed && stops(failed)) {
      useBatch.setState({ error: failed instanceof Error ? failed.message : String(failed) });
      break;
    }
  }
  useBatch.setState({ running: false, current: null, startedAt: null, stopping: false });
}

/**
 * Бракує змісту, а в каналу з нішею — ще й оцінки, її вірусності чи доступності. Прибрані — не потрібні.
 *
 * Невдалі теж ні — як і кнопка в рядку, черга після відмови сама модель не
 * кличе: здебільшого це стаття, якої вже немає (видалений репозиторій), і
 * кожен запуск лише фарбував би її червоним знову. Далі — «ще раз» у картці.
 */
export const lacking = (stories: NewsStory[], rateable: boolean): NewsStory[] =>
  stories.filter(
    (s) => !s.hidden && !s.summaryError && (!s.summary || (rateable && (!s.fit || fitIncomplete(s.fit)))),
  );

/**
 * Черга для сторінки `scope`, де бракує `ids`.
 *
 * Поки черга йде з цієї ж сторінки, нові `ids` дописуються в її кінець.
 * `scope: null` — на екрані ще попередня сторінка: з неї не добираємо.
 */
export function useSummarizeAll(scope: string | null, ids: string[]) {
  const client = useQueryClient();
  const { active: owner } = useActiveChannel();
  const batch = useBatch();
  const key = ids.join("\n");

  useEffect(() => {
    const s = useBatch.getState();
    if (!scope || !s.running || s.stopping || s.owner !== owner || s.scope !== scope) return;
    const fresh = key.split("\n").filter((id) => id && !s.todo.includes(id));
    if (fresh.length > 0) useBatch.setState({ todo: [...s.todo, ...fresh] });
  }, [key, owner, scope]);

  const ours = batch.owner === owner;
  const left = batch.todo.filter((id) => !batch.tried.includes(id)).length;
  const done = batch.tried.length - (batch.current ? 1 : 0);

  return {
    running: batch.running,
    /** Черга йде, але під інший канал — тут її не видно й нову не почати. */
    elsewhere: batch.running && !ours,
    done,
    total: batch.tried.length + left,
    stopping: batch.stopping,
    error: ours ? batch.error : null,
    start: () => {
      // Стан — зі сховища, а не з рендеру: подвійний клік інакше пустив би дві черги разом.
      if (useBatch.getState().running || ids.length === 0) return;
      useBatch.setState({ ...IDLE, running: true, owner, scope, todo: ids });
      void drain(client);
    },
    /** Поточна доскладеться — її не обірвати, сервер однаково доведе її до кінця. */
    stop: () => useBatch.setState({ stopping: true }),
  };
}

/** Чому черга стала сама — для каналу, під який вона йшла. */
export function useSummarizeAllError(): string | null {
  const { active: owner } = useActiveChannel();
  return useBatch((s) => (s.owner === owner ? s.error : null));
}

/** Де ця новина в черзі: складається, чекає, чи її там немає. */
export function useBatchMark(id: string): "current" | "queued" | null {
  const { active: owner } = useActiveChannel();
  return useBatch((s) =>
    !s.running || s.owner !== owner
      ? null
      : s.current === id
        ? "current"
        : !s.stopping && s.todo.includes(id) && !s.tried.includes(id)
          ? "queued"
          : null,
  );
}

/** Коли черга взяла поточну новину. */
export const useBatchStartedAt = () => useBatch((s) => s.startedAt);
