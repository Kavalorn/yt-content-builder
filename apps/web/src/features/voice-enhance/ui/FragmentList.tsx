import { useEffect, useMemo, useState } from "react";
import { DownloadIcon, LoaderIcon, PlusIcon, RefreshCwIcon, ScaleIcon, Trash2Icon } from "lucide-react";
import { fileUrl, type EnhanceModel } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { ABPlayer, Button, ErrorNote, Note } from "@/shared/ui";
import {
  useBalanceEnhanceRun,
  useEnhanceLab,
  useEnhanceModels,
  useEnhanceRuns,
  useLevelEnhanceRun,
  useMasterEnhanceRun,
  useMastering,
  useRemoveEnhanceRuns,
  useStartEnhance,
} from "@/entities/enhance";
import {
  fragmentsOf,
  gainsOf,
  ORIGINAL,
  variantKey,
  variantsOf,
  type Fragment,
  type Stage,
  type Variant,
} from "../model/fragments";

/**
 * Результати — по рядку на фрагмент запису. Моделі в рядку — варіанти того
 * самого звуку під одним повзунком: перемикаєш і чуєш різницю на тому ж слові.
 * Варіант, якого ще немає, — пунктиром; клік його й робить.
 */
export function FragmentList() {
  const { data: runs, isLoading } = useEnhanceRuns();
  const { data: models } = useEnhanceModels();
  const { data: mastering } = useMastering();
  const fragments = useMemo(() => fragmentsOf(runs ?? []), [runs]);

  if (isLoading) return <Note>завантажую…</Note>;
  if (!fragments.length) return <Note>прогонів ще немає</Note>;

  // Моделі рядка — усі, що запускаються, і ті, що колись лишили тут прогін.
  const known = (models ?? []).filter((m) => m.code);
  const extra = [...new Set((runs ?? []).map((r) => r.model))].filter((id) => !known.some((m) => m.id === id));
  const columns = [...known.map((m) => ({ id: m.id, label: m.label })), ...extra.map((id) => ({ id, label: id }))];

  return (
    <div className="grid gap-2">
      {fragments.map((f) => (
        <FragmentRow
          key={f.key}
          fragment={f}
          models={columns}
          labels={models ?? []}
          masteringKey={mastering?.key ?? null}
          levelOn={mastering?.settings.level ?? true}
        />
      ))}
    </div>
  );
}

const STAGE_LABEL: Record<Exclude<Stage, "model">, string> = { level: "гучність", studio: "студія" };

function FragmentRow({
  fragment: f,
  models,
  labels,
  masteringKey,
  levelOn,
}: {
  fragment: Fragment;
  models: { id: string; label: string }[];
  labels: EnhanceModel[];
  masteringKey: string | null;
  /** Чи робити «гучність» до нової моделі — як вирішено в мастерингу. */
  levelOn: boolean;
}) {
  const { data: lab } = useEnhanceLab();
  const start = useStartEnhance();
  const level = useLevelEnhanceRun();
  const master = useMasterEnhanceRun();
  const balance = useBalanceEnhanceRun();
  const remove = useRemoveEnhanceRuns();

  const original: Variant = {
    key: ORIGINAL,
    model: null,
    stage: null,
    src: fileUrl(f.original),
    stale: false,
    lufs: f.originalLufs,
    run: null,
  };
  const groups = models.map((m) => ({ ...m, variants: variantsOf(f, m.id, masteringKey) }));
  const all = [original, ...groups.flatMap((g) => g.variants)];
  const ready = all.filter((v) => v.src);

  // Типово звучить найсвіжіше: те, що щойно зробили, і слухають першим.
  const [value, setValue] = useState(() => {
    const newest = f.runs[0];
    if (!newest) return ORIGINAL;
    return variantKey(newest.model, newest.studio ? "studio" : newest.leveled ? "level" : "model");
  });
  /** Замовлений варіант: щойно він зʼявиться, програвач на нього й перемкнеться. */
  const [wanted, setWanted] = useState<string | null>(null);
  const [orderedAt, setOrderedAt] = useState(0);

  const ours = lab?.source === f.source.path && lab.from === f.from && (lab.to ?? null) === f.to;
  const ownRun = lab?.running && ours ? lab.model : null;
  const busy = Boolean(lab?.running) || start.isPending;
  // Прогін цього замовлення впав. Просто «скінчився, а варіанта нема» — ще не відмова:
  // список прогонів перечитується на мить пізніше, ніж гасне прогін.
  const failed =
    start.isError ||
    level.isError ||
    master.isError ||
    Boolean(!lab?.running && ours && lab?.error && (lab.startedAt ?? 0) >= orderedAt);

  const selected = ready.find((v) => v.key === value) ?? ready[0]!;
  const rendering = (v: Variant) => master.isPending && master.variables === v.run?.id;

  useEffect(() => {
    if (!wanted) return;
    const v = all.find((x) => x.key === wanted);
    if (v?.src && !v.stale) {
      setValue(wanted);
      setWanted(null);
    } else if (failed) {
      // Помилку прогону показує форма, решту — рядок.
      setWanted(null);
    } else if (v?.stage === "studio" && v.run && !busy && !master.isPending) {
      // Модель для «студії» вже є (щойно дорахувалась) — тепер мастеринг.
      master.mutate(v.run.id);
    }
  });

  // Покрутили мастеринг — «студія», що зараз звучить, перераховується сама.
  useEffect(() => {
    if (selected?.stage === "studio" && selected.stale && selected.run && !master.isPending && !master.isError) {
      master.mutate(selected.run.id);
    }
  }, [selected?.key, selected?.stale, selected?.run, master]);

  const order = (v: Variant) => {
    setWanted(v.key);
    setOrderedAt(Date.now());
    if (v.stage === "studio" && v.run) {
      master.mutate(v.run.id);
      return;
    }
    if (v.stage === "level" && v.run) {
      level.mutate(v.run.id);
      return;
    }
    // Нової моделі немає — прогін (з «гучністю», якщо так вирішено в мастерингу); «студію» дорахує effect вище.
    start.mutate({ model: v.model!, source: f.source.path, from: f.from, to: f.to, level: levelOn });
  };

  // «Баланс» — під модель варіанта, що звучить; оригінал — під найсвіжішу модель рядка.
  const balanced = selected.run ?? f.runs[0] ?? null;
  const gains = gainsOf(ready);
  const tracks = ready.map((v) => ({ key: v.key, src: v.src!, gain: gains.get(v.key) }));
  const fragment =
    f.from === 0 && f.to === null ? "увесь запис" : `${fmt.clock(f.from)}–${f.to === null ? "кінець" : fmt.clock(f.to)}`;
  const label = (id: string) => labels.find((m) => m.id === id)?.label ?? id;

  return (
    <div className="grid gap-2 rounded-md border px-3 py-2.5">
      <div className="flex items-baseline gap-2">
        <b className="min-w-0 truncate text-sm">{f.source.label}</b>
        <span className="text-muted-foreground shrink-0 text-xs">{fragment}</span>
        <div className="ml-auto flex shrink-0 items-center gap-1 self-center">
          <Button
            variant="ghost"
            size="icon-sm"
            title="підібрати еквалайзер мастерингу під звук цього варіанта — і слухати «студію»"
            disabled={busy || balance.isPending || !balanced}
            onClick={() =>
              balanced &&
              balance.mutate(balanced.id, {
                onSuccess: () => {
                  setWanted(variantKey(balanced.model, "studio"));
                  setOrderedAt(Date.now());
                },
              })
            }
          >
            {balance.isPending ? <LoaderIcon className="size-3.5 animate-spin" /> : <ScaleIcon className="size-3.5" />}
          </Button>
          <Button variant="ghost" size="icon-sm" asChild title="завантажити те, що звучить">
            <a href={selected.src!} download={`${f.source.label}-${Math.round(f.from)}-${selected.key}.wav`}>
              <DownloadIcon className="size-3.5" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="видалити фрагмент з усіма варіантами"
            disabled={remove.isPending || Boolean(ownRun)}
            onClick={() => remove.mutate(f.runs.map((r) => r.id))}
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        </div>
      </div>

      <ABPlayer tracks={tracks} value={selected.key} durationSec={f.durationSec}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <VariantPill variant={original} selected={selected.key === ORIGINAL} onPick={() => setValue(ORIGINAL)}>
            оригінал
          </VariantPill>
          {groups.map((g) => {
            // Модель, якої в цьому фрагменті ще немає, — одна кнопка: «гучність» і
            // «студія» без неї однаково не зробити, а моделей уже сім.
            const shown = f.runs.some((r) => r.model === g.id) ? g.variants : g.variants.slice(0, 1);
            const joined = (i: number) =>
              shown.length === 1 ? undefined : i === 0 ? "left" : i === shown.length - 1 ? "right" : "middle";
            return (
              <div key={g.id} className="flex items-center gap-px">
                {shown.map((v, i) => (
                  <VariantPill
                    key={v.key}
                    variant={v}
                    joined={joined(i)}
                    selected={selected.key === v.key}
                    working={
                      ownRun === g.id ||
                      rendering(v) ||
                      (v.stage === "level" && level.isPending && level.variables === v.run?.id)
                    }
                    disabled={busy || level.isPending}
                    onPick={() => {
                      setValue(v.key);
                      if (v.stale && v.run) master.mutate(v.run.id);
                    }}
                    onOrder={() => order(v)}
                    title={v.stage === "model" ? g.label : `${g.label} + ${STAGE_LABEL[v.stage!]}`}
                  >
                    {v.stage === "model" ? g.label : STAGE_LABEL[v.stage!]}
                  </VariantPill>
                ))}
              </div>
            );
          })}
        </div>
      </ABPlayer>

      <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums">
        <span>{fmt.clock(f.durationSec)}</span>
        {selected.run ? (
          <>
            <span title="частота оригіналу → частота результату">
              {f.srIn / 1000} → {selected.run.srOut / 1000} кГц
            </span>
            <span title="скільки модель рахувала; у дужках — секунд рахунку на секунду звуку">
              {label(selected.run.model)} {selected.run.seconds.toFixed(1)} с (×
              {(selected.run.seconds / Math.max(selected.run.durationSec, 0.01)).toFixed(2)})
            </span>
          </>
        ) : (
          <span>{f.srIn / 1000} кГц</span>
        )}
        {f.originalLufs !== null && selected.lufs !== null && (
          <span title="загальна гучність файлу: оригінал → те, що звучить">
            {f.originalLufs.toFixed(0)} → {selected.lufs.toFixed(0)} LUFS
          </span>
        )}
        <span>{fmt.stamp(f.updatedAt)}</span>
      </div>

      <ErrorNote error={start.error ?? level.error ?? master.error ?? balance.error ?? remove.error} />
    </div>
  );
}

/**
 * Кнопка варіанта. Готовий — суцільна, обраний — залитий; якого ще немає —
 * пунктир і плюс: клік його замовляє. Застарілий (інші налаштування
 * мастерингу) грає, але зі стрілкою: клік його перераховує. Група моделі
 * стоїть впритул.
 */
function VariantPill({
  variant,
  selected,
  joined,
  working = false,
  disabled = false,
  onPick,
  onOrder,
  title,
  children,
}: {
  variant: Variant;
  selected: boolean;
  joined?: "left" | "middle" | "right";
  working?: boolean;
  disabled?: boolean;
  onPick: () => void;
  onOrder?: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  const ready = Boolean(variant.src);

  return (
    <button
      type="button"
      title={ready ? (variant.stale ? `${title ?? ""} — перерахувати`.trim() : title) : `${title ?? ""} — зробити`.trim()}
      aria-pressed={ready ? selected : undefined}
      disabled={!ready && (disabled || working || !onOrder)}
      onClick={ready ? onPick : onOrder}
      className={cn(
        "inline-flex h-7 items-center gap-1 border px-2.5 text-xs transition-colors",
        joined === "left" ? "rounded-l-md" : joined === "right" ? "rounded-r-md" : joined ? "" : "rounded-md",
        ready
          ? selected
            ? "border-primary bg-primary text-primary-foreground"
            : "bg-sunken hover:bg-accent hover:text-accent-foreground"
          : "border-muted-foreground/45 text-muted-foreground hover:text-foreground hover:border-primary/70 border-dashed bg-transparent disabled:opacity-60",
        working && !ready && "border-primary/60 text-foreground",
      )}
    >
      {working ? (
        <LoaderIcon className="size-3 animate-spin" />
      ) : !ready ? (
        <PlusIcon className="size-3" />
      ) : variant.stale ? (
        <RefreshCwIcon className="size-3 opacity-70" />
      ) : null}
      {children}
    </button>
  );
}
