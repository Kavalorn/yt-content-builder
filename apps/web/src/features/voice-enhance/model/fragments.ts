import { fileUrl, type EnhanceRun } from "@/shared/api";

/**
 * Прогони, складені у фрагменти: той самий запис і ті самі межі — один рядок
 * результатів, у якому кожна модель лише ще один варіант того самого звуку.
 *
 * Прогін на диску — одна модель на один фрагмент (і своя копія оригіналу).
 * Складати їх тут, а не на сервері, простіше: старі прогони тоді теж лягають
 * у рядки самі, без жодного переїзду тек.
 */
export type Fragment = {
  key: string;
  source: EnhanceRun["source"];
  from: number;
  to: number | null;
  durationSec: number;
  srIn: number;
  original: string;
  originalLufs: number | null;
  /** Найсвіжіший прогін фрагмента — за ним і порядок рядків. */
  updatedAt: number;
  runs: EnhanceRun[];
};

export type Stage = "model" | "level" | "studio";

/** Варіант звуку в рядку: оригінал, результат моделі, з вирівняною гучністю чи після мастерингу. */
export type Variant = {
  key: string;
  model: string | null;
  stage: Stage | null;
  /** Адреса готового файлу (з версією, якщо файл переписується); `null` — варіанта ще немає. */
  src: string | null;
  /** Зроблено іншими налаштуваннями мастерингу: грає, але його вже перераховують. */
  stale: boolean;
  lufs: number | null;
  /** Прогін, з якого варіант; для ще не зробленого — прогін моделі, від якого його робити. */
  run: EnhanceRun | null;
};

export const ORIGINAL = "original";
export const variantKey = (model: string, stage: Stage) => (stage === "model" ? model : `${model}+${stage}`);

export function fragmentsOf(runs: EnhanceRun[]): Fragment[] {
  const groups = new Map<string, EnhanceRun[]>();
  for (const run of runs) {
    const key = `${run.source.path}|${run.from}|${run.to ?? ""}`;
    groups.set(key, [...(groups.get(key) ?? []), run]);
  }
  return [...groups.entries()]
    .map(([key, list]) => {
      const sorted = [...list].sort((a, b) => b.createdAt - a.createdAt);
      const first = sorted[sorted.length - 1]!;
      return {
        key,
        source: first.source,
        from: first.from,
        to: first.to,
        durationSec: first.durationSec,
        srIn: first.srIn,
        original: first.original,
        originalLufs: sorted.find((r) => r.lufs?.original != null)?.lufs?.original ?? null,
        updatedAt: sorted[0]!.createdAt,
        runs: sorted,
      };
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * Три варіанти моделі: як вона віддала, з вирівняною гучністю й «студія».
 * Свіжіший прогін переважає. `masteringKey` — чинні налаштування мастерингу.
 */
export function variantsOf(fragment: Fragment, model: string, masteringKey: string | null): Variant[] {
  const runs = fragment.runs.filter((r) => r.model === model);
  const plain = runs[0] ?? null;
  const leveled = runs.find((r) => r.leveled) ?? null;
  const studio = runs.find((r) => r.studio) ?? null;
  return [
    {
      key: variantKey(model, "model"),
      model,
      stage: "model",
      src: plain ? fileUrl(plain.enhanced) : null,
      stale: false,
      lufs: plain?.lufs?.enhanced ?? null,
      run: plain,
    },
    {
      key: variantKey(model, "level"),
      model,
      stage: "level",
      // Файл переписують, коли міняється версія вирівнювання, — версія в адресі, щоб не грав старий із кешу.
      src: leveled ? `${fileUrl(leveled.leveled!)}&v=l${leveled.levelV ?? 0}` : null,
      stale: false,
      lufs: leveled?.lufs?.leveled ?? null,
      run: leveled ?? plain,
    },
    {
      key: variantKey(model, "studio"),
      model,
      stage: "studio",
      src: studio ? `${fileUrl(studio.studio!)}&v=${studio.studioKey}` : null,
      stale: Boolean(studio && masteringKey && studio.studioKey !== masteringKey),
      lufs: studio?.lufs?.studio ?? null,
      run: studio ?? leveled ?? plain,
    },
  ];
}

/**
 * Множники гучності готових варіантів: усі приглушені до найтихішого за LUFS,
 * щоб голосніший не здавався кращим лише тому, що голосніший. Не виміряно хоч
 * один — грають як є: підганяти нема під що.
 */
export function gainsOf(ready: { key: string; lufs: number | null }[]): Map<string, number> {
  const measured = ready.every((v) => typeof v.lufs === "number");
  const quietest = Math.min(...ready.map((v) => v.lufs ?? 0));
  return new Map(ready.map((v) => [v.key, measured ? 10 ** ((quietest - v.lufs!) / 20) : 1]));
}
