import path from "node:path";
import { Bench, type BenchCore } from "../bench";
import { singleton } from "../singleton";
import { config, myVideo } from "../config";
import {
  designThumb,
  renderVariants,
  thumbCompositionId,
  type ThumbRunCtx,
} from "../pipeline/thumb";

/**
 * Пісочниця мініатюр.
 *
 * Робить те саме, що крок 7, тільки без задачі: Клод пише композицію, Remotion
 * її рендерить. Функції спільні з кроком — не «схожі», а ті самі, — тож усе,
 * що тут вийшло, у справжньому прогоні вийде так само.
 *
 * Заради цього тут і два різні запуски, як у панелі кроку: перерендерити кадри
 * з новим заголовком коштує секунди, а перемалювати макет — виклик Клода на
 * кілька хвилин. Саме це співвідношення й треба намацати, підбираючи вигляд.
 */

/** Чернетка живе під власним слагом: у пайплайні такого відео немає. */
export const TEST_SLUG = "_thumbtest";
export const TEST_COMPOSITION = "Test";

export const testComponent = path.join(myVideo.src, TEST_SLUG, "Thumb.tsx");
export const testOutDir = path.join(myVideo.out, "thumbs", TEST_SLUG);

export type ThumbBenchStatus = BenchCore & {
  title: string | null;
  subtitle: string | null;
  badge: string | null;
  notes: string | null;
  candidates: string[];
  /** Чи є вже написана композиція — від цього залежить, що можна натиснути. */
  drawn: boolean;
};

// Прогін мініатюри триває хвилини й переживає перезавантаження модуля — тож
// верстак і його підписи мусять бути одні на процес, а не на примірник.
const bench = singleton("thumb.bench", () => new Bench());

type Meta = Pick<
  ThumbBenchStatus,
  "title" | "subtitle" | "badge" | "notes" | "candidates" | "drawn"
>;

const meta = singleton<Meta>("thumb.meta", () => ({
  title: null,
  subtitle: null,
  badge: null,
  notes: null,
  candidates: [],
  drawn: false,
}));

export function thumbBenchStatus(): ThumbBenchStatus {
  return { ...bench.core(), ...meta };
}

/**
 * Те саме, але з добором із диска.
 *
 * Стан верстака живе в пам'яті й після перезапуску сервера порожній — а кадри
 * минулого прогону лежать на місці. Сторінка, яка каже «порожньо», дивлячись на
 * теку з картинками, бреше; тому перед першою відповіддю ми туди зазираємо.
 */
export async function thumbBenchSnapshot(): Promise<ThumbBenchStatus> {
  if (!bench.running) {
    meta.drawn = await Bun.file(testComponent).exists();

    if (meta.candidates.length === 0) {
      const found: string[] = [];
      for (let i = 1; i <= 8; i++) {
        const cand = path.join(testOutDir, `cand-${i}.png`);
        if (!(await Bun.file(cand).exists())) break;
        found.push(cand);
      }
      if (found.length) meta.candidates = found;
    }
  }
  return thumbBenchStatus();
}

export type ThumbTestInput = {
  title?: string;
  subtitle?: string | null;
  badge?: string | null;
  /** Побажання до макета — з ними Клод перемальовує композицію. */
  notes?: string;
  variants?: number;
  /** `render` бере вже написану композицію й лише перерендерює кадри. */
  stage?: "design" | "render";
};

export async function startThumbTest(input: ThumbTestInput): Promise<ThumbBenchStatus> {
  if (bench.running) throw new Error("прогін уже триває");

  const title = (input.title ?? "").trim() || "Заголовок мініатюри";
  const variants = Math.min(Math.max(Math.round(input.variants ?? config.thumb.variants), 1), 6);
  const drawn = await Bun.file(testComponent).exists();
  const render = input.stage === "render";

  if (render && !drawn) throw new Error("композиції ще немає — спершу намалюйте її");

  const signal = bench.begin({
    done: 0,
    total: render ? variants : variants + 1,
    message: render ? "рендер" : "Клод малює",
  });

  // Не заміна об'єкта, а правка на місці: посилання на нього роздане.
  Object.assign(meta, {
    title,
    subtitle: input.subtitle?.trim() || null,
    badge: input.badge?.trim() || null,
    notes: input.notes?.trim() || null,
    candidates: [],
    drawn,
  });

  void run({ title, variants, render, signal });

  return thumbBenchStatus();
}

async function run(input: {
  title: string;
  variants: number;
  render: boolean;
  signal: AbortSignal;
}) {
  // Верстак підмінює контекст кроку: ті самі поля, лише пишуться в стрічку
  // сторінки, а витрати — на службову задачу пісочниці.
  const ctx = {
    // Задачі під пісочницею немає — і це чесно сказано виклику: інакше облік
    // токенів піде в таблицю з зовнішнім ключем на `jobs` і впаде.
    jobId: null,
    key: "thumb" as const,
    log: (message: string, level?: string) => bench.log(message, (level as "info") ?? "info"),
    progress: (p: Parameters<ThumbRunCtx["progress"]>[0]) => bench.progress(p),
    signal: input.signal,
    // Витрати пісочниці нікуди не пишуться: задачі, до якої їх додати, немає.
    cost: () => {},
  };

  try {
    if (!input.render) {
      await designThumb(ctx, {
        title: input.title,
        description: "Тестова мініатюра з пісочниці — справжнього відео під нею немає.",
        slug: TEST_SLUG,
        compositionId: TEST_COMPOSITION,
        srcDir: myVideo.src,
        stills: [],
        logos: [],
        variants: input.variants,
        notes: meta.notes ?? undefined,
      });

      if (!(await Bun.file(testComponent).exists())) {
        throw new Error(`Клод не створив ${testComponent}`);
      }
      meta.drawn = true;
    } else {
      bench.log("композиція на місці — перерендерюю лише кадри");
    }

    const candidates = await renderVariants(ctx, {
      outDir: testOutDir,
      compositionId: thumbCompositionId(TEST_COMPOSITION),
      text: { title: input.title, subtitle: meta.subtitle, badge: meta.badge },
      variants: input.variants,
    });

    meta.candidates = candidates;
    bench.progress({ done: 1, total: 1, message: "готово" });
    bench.log(`${candidates.length} варіантів готово`);
  } catch (error) {
    bench.fail(error);
  } finally {
    bench.end();
  }
}

export function cancelThumbTest() {
  bench.cancel();
}

export const thumbBenchBusy = () => bench.running;
