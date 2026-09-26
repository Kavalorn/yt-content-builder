import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronRightIcon, ExternalLinkIcon, RefreshCwIcon, StarIcon } from "lucide-react";
import { fileUrl, type ImageModel, type ImageParamSpec, type ImageShot } from "@/shared/api";
import { cn, fmt, useNow } from "@/shared/lib";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  ErrorNote,
  Field,
  InfoTip,
  Input,
  LogBox,
  LogLine,
  Note,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import {
  useCancelImageLab,
  useImageGallery,
  useImageLab,
  useImageModels,
  useRefreshImageModels,
  useStartImageLab,
  useThumbRefs,
  useToggleImageFavorite,
} from "@/entities/catalog";
import {
  initialParams,
  parseSize,
  passthroughKeys,
  providerOptions,
  refLimits,
  SIZE_OVERRIDES,
  SIZE_PRESETS,
  SKIPPED_PARAMS,
  type ParamValue,
} from "../model/params";
import { estimate, priceLine, shortPrice } from "../model/pricing";

/** Значення «не надсилати» для списків: Radix не приймає порожній рядок. */
const UNSET = "__unset";
const CUSTOM = "__custom";

const DEFAULT_PROMPT =
  "cinematic YouTube thumbnail, a cracked graphics card on a dark workbench, " +
  'teal rim light, bold white text "LOCAL TTS BREAKS" across the top, high contrast';

/** Вибір моделі, промпт і розмір пам'ятає вкладка: це зручність, а не стан пісочниці. */
const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Приватне вікно — просто не пам'ятаємо.
  }
};

function useStored(key: string, fallback: string) {
  const [value, setValue] = useState(() => stored(key) ?? fallback);
  const set = (next: string) => {
    setValue(next);
    store(key, next);
  };
  return [value, set] as const;
}

/** Те, що спільне для всіх моделей: порівнюють на одному промпті й розмірі. */
type Shared = {
  prompt: string;
  setPrompt: (v: string) => void;
  count: number;
  setCount: (v: number) => void;
  size: string;
  setSize: (v: string) => void;
  refs: string[];
  toggleRef: (path: string) => void;
};

/**
 * Пісочниця моделей картинок OpenRouter.
 *
 * Зліва — каталог: обрані зірочкою нагорі, решта новіші вище. Справа — вибрана
 * модель: її ціни, поля, які вона приймає, і кадри, що вона вже малювала тут.
 * Промпт, розмір і референси спільні для всіх моделей — перемикання моделі їх
 * не скидає, бо саме так моделі й порівнюють. Кожен кадр — платний запит,
 * тому сторінка сама нічого не генерує: лише кнопкою.
 */
export function ImageLab() {
  const { data: catalog, isLoading, error: catalogError } = useImageModels();
  const refresh = useRefreshImageModels();
  const toggle = useToggleImageFavorite();

  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [picked, setPicked] = useStored("ycb.imageLab.model", "");

  const [prompt, setPrompt] = useStored("ycb.imageLab.prompt", DEFAULT_PROMPT);
  const [size, setSize] = useStored("ycb.imageLab.size", "");
  const [count, setCount] = useState(1);
  const [refs, setRefs] = useState<string[]>([]);
  const toggleRef = (path: string) =>
    setRefs((list) => (list.includes(path) ? list.filter((p) => p !== path) : [...list, path]));

  const models = catalog?.models ?? [];
  const selected = models.find((m) => m.id === picked) ?? null;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter(
      (m) =>
        (!onlyFavorites || m.favorite) &&
        (!q || m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)),
    );
  }, [models, query, onlyFavorites]);

  const favorites = models.filter((m) => m.favorite).length;
  const shared: Shared = { prompt, setPrompt, count, setCount, size, setSize, refs, toggleRef };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="grid gap-3">
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="пошук моделі"
          />
          <Button
            variant={onlyFavorites ? "default" : "outline"}
            size="icon"
            title="лише обрані"
            onClick={() => setOnlyFavorites((v) => !v)}
          >
            <StarIcon className={cn(onlyFavorites && "fill-current")} />
          </Button>
          <Button
            variant="outline"
            size="icon"
            title="перечитати каталог OpenRouter"
            disabled={refresh.isPending}
            onClick={() => refresh.mutate()}
          >
            <RefreshCwIcon className={cn(refresh.isPending && "animate-spin")} />
          </Button>
        </div>

        <span className="text-muted-foreground text-xs">
          {models.length} моделей · обраних {favorites}
          {catalog?.fetchedAt ? ` · каталог о ${fmt.hhmm(catalog.fetchedAt)}` : ""}
        </span>

        <ErrorNote error={catalogError ?? refresh.error ?? toggle.error} />
        {catalog?.error && <ErrorNote error={new Error(catalog.error)} />}

        <div className="max-h-[560px] overflow-y-auto rounded-md border">
          {isLoading && <Note className="p-3">Тягну каталог OpenRouter</Note>}
          {!isLoading && shown.length === 0 && (
            <Note className="p-3">{onlyFavorites ? "Обраних ще немає" : "Нічого не знайшлось"}</Note>
          )}
          {shown.map((m) => (
            <ModelRow
              key={m.id}
              model={m}
              active={m.id === selected?.id}
              onPick={() => setPicked(m.id)}
              onStar={() => toggle.mutate({ model: m.id, on: !m.favorite })}
            />
          ))}
        </div>
      </div>

      {selected ? (
        <ModelBench
          key={selected.id}
          model={selected}
          hasKey={catalog?.hasKey ?? false}
          shared={shared}
        />
      ) : (
        <Note>Виберіть модель зліва</Note>
      )}
    </div>
  );
}

function ModelRow({
  model,
  active,
  onPick,
  onStar,
}: {
  model: ImageModel;
  active: boolean;
  onPick: () => void;
  onStar: () => void;
}) {
  const price = shortPrice(model);
  return (
    <div
      className={cn(
        "flex items-center gap-2 border-b px-2 py-1.5 last:border-b-0",
        active ? "bg-primary/10" : "hover:bg-muted/50",
      )}
    >
      <button
        type="button"
        onClick={onStar}
        title={model.favorite ? "прибрати з обраних" : "в обрані — нагору списку"}
        className="text-muted-foreground hover:text-foreground shrink-0 p-1"
      >
        <StarIcon className={cn("size-4", model.favorite && "fill-amber-400 text-amber-400")} />
      </button>
      <button type="button" onClick={onPick} className="grid min-w-0 flex-1 text-left">
        <span className="truncate text-sm font-medium">{model.name}</span>
        <span className="text-muted-foreground truncate font-mono text-[11px]">{model.id}</span>
      </button>
      {price && (
        <span className="text-muted-foreground shrink-0 font-mono text-[11px] tabular-nums">
          {price}
        </span>
      )}
    </div>
  );
}

/** Вибрана модель: ціни, поля, референси й прогін. */
function ModelBench({
  model,
  hasKey,
  shared,
}: {
  model: ImageModel;
  hasKey: boolean;
  shared: Shared;
}) {
  const { data: lab } = useImageLab();
  const { data: gallery, refetch } = useImageGallery(model.id);
  const start = useStartImageLab();
  const cancel = useCancelImageLab();

  const { prompt, setPrompt, count, setCount, size, setSize, refs, toggleRef } = shared;
  const [params, setParams] = useState<Record<string, ParamValue>>(() =>
    initialParams(model.params),
  );
  const [extras, setExtras] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<ImageShot | null>(null);

  const running = lab?.running ?? false;
  const mine = lab?.model === model.id;
  const now = useNow(running);

  const target = size ? parseSize(size) : null;
  const sizeBroken = size !== "" && !target;
  const fields = Object.entries(model.params).filter(([name]) => !SKIPPED_PARAMS.has(name));
  const extraKeys = passthroughKeys(model);
  const limits = refLimits(model);
  const sentRefs = limits ? refs : [];

  // Розмір пікселями глушить пропорції й ярус: OpenRouter відбиває незбіг.
  const sent: Record<string, ParamValue> = Object.fromEntries(
    Object.entries({ ...params, ...(target ? { size } : {}) }).filter(
      ([name]) => !(target && SIZE_OVERRIDES.has(name)),
    ),
  );

  const runShots = mine ? (lab?.shots ?? []) : [];
  const saved = (gallery ?? []).filter((s) => !runShots.some((r) => r.path === s.path));
  const cost = estimate(model, sent, count, target, gallery ?? []);

  const refProblem = !limits
    ? null
    : sentRefs.length < limits.min
      ? `потрібен референс: щонайменше ${limits.min}`
      : sentRefs.length > limits.max
        ? `забагато референсів: до ${limits.max}`
        : null;

  const set = (name: string, value: ParamValue | undefined) =>
    setParams(({ [name]: _old, ...rest }) =>
      value === undefined ? rest : { ...rest, [name]: value },
    );

  // Свіжі кадри прогону — у галерею моделі, щойно прогін скінчився.
  useEffect(() => {
    if (mine && !running && lab?.finishedAt) void refetch();
  }, [mine, running, lab?.finishedAt, refetch]);

  const run = () =>
    start.mutate({
      model: model.id,
      prompt,
      count,
      params: sent,
      refs: sentRefs,
      options: providerOptions(model, extras),
    });

  return (
    <div className="grid gap-5">
      <ModelHeader model={model} />

      <div className="grid gap-4">
        <Field label="Промпт" info="Спільний для всіх моделей — так їх і порівнюють.">
          <Textarea value={prompt} rows={4} onChange={(e) => setPrompt(e.target.value)} />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <SizeField size={size} target={target} broken={sizeBroken} onChange={setSize} />
          {fields.map(([name, spec]) => (
            <ParamField
              key={name}
              name={name}
              spec={spec}
              value={params[name]}
              disabled={Boolean(target) && SIZE_OVERRIDES.has(name)}
              onChange={(v) => set(name, v)}
            />
          ))}
          <Field
            label="Скільки кадрів"
            meta={cost}
            info="Кожен кадр — окремий платний запит, по одному. Зупинка обриває поточний запит, а обірваний OpenRouter не рахує."
          >
            <Input
              type="number"
              min={1}
              max={8}
              value={count}
              onChange={(e) => setCount(Math.min(8, Math.max(1, Number(e.target.value) || 1)))}
            />
          </Field>
        </div>

        {limits && (
          <RefPicker limits={limits} refs={refs} problem={refProblem} onToggle={toggleRef} />
        )}

        {extraKeys.length > 0 && (
          <details className="group rounded-md border px-3 py-2">
            <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-medium">
              <ChevronRightIcon className="size-4 transition-transform group-open:rotate-90" />
              Параметри постачальника · {extraKeys.length}
              <InfoTip>
                Власні ключі постачальника, яких немає в загальному API: ідуть у
                provider.options. Каталог не каже їхніх типів: число пишіть числом, true/false —
                прапорцем, об&apos;єкт — JSON. Порожнє поле не надсилається.
              </InfoTip>
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {extraKeys.map((key) => (
                <Field key={key} label={key}>
                  <Input
                    value={extras[key] ?? ""}
                    placeholder="не надсилати"
                    onChange={(e) => setExtras((all) => ({ ...all, [key]: e.target.value }))}
                  />
                </Field>
              ))}
            </div>
          </details>
        )}

        <ErrorNote error={start.error ?? cancel.error} />
        {mine && lab?.error && <ErrorNote error={new Error(lab.error)} />}

        {running ? (
          <RunState lab={lab!} now={now} stopping={cancel.isPending} onCancel={() => cancel.mutate()} />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={
                !hasKey || start.isPending || !prompt.trim() || sizeBroken || refProblem !== null
              }
              onClick={run}
            >
              Згенерувати
            </Button>
            {!hasKey && (
              <span className="text-muted-foreground flex items-center gap-1 text-xs">
                немає ключа OpenRouter
                <InfoTip>Ключ додається в налаштуваннях, у розділі провайдерів.</InfoTip>
              </span>
            )}
            {mine && lab && lab.spent > 0 && (
              <span className="text-muted-foreground text-xs">
                останній прогін: ${lab.spent.toFixed(4)}
              </span>
            )}
          </div>
        )}

        {mine && lab && lab.log.length > 0 && (
          <LogBox className="max-h-40">
            {lab.log.slice(-20).map((line, i) => (
              <LogLine key={i} level={line.level} ts={line.ts}>
                {line.message}
              </LogLine>
            ))}
          </LogBox>
        )}
      </div>

      {runShots.length > 0 && (
        <Section title="Цей прогін">
          <Grid>
            {runShots.map((s) => (
              <Thumb key={s.path} shot={s} onOpen={() => setOpen(s)} />
            ))}
          </Grid>
        </Section>
      )}

      <Section
        title={`Ваші кадри цієї моделі${saved.length ? ` · ${saved.length}` : ""}`}
        info="Усе, що модель малювала в цій пісочниці; промпт, розмір і ціна — в підказці на кадрі. Файли — в out/thumbs/_openrouter/."
      >
        {saved.length ? (
          <Grid>
            {saved.map((s) => (
              <Thumb key={s.path} shot={s} onOpen={() => setOpen(s)} />
            ))}
          </Grid>
        ) : (
          <Note className="text-xs">Ще нічого не малювала</Note>
        )}
      </Section>

      {open && (
        <Dialog open onOpenChange={(v) => !v && setOpen(null)}>
          <DialogContent className="w-auto max-w-[min(96vw,1600px)] p-3 sm:max-w-[min(96vw,1600px)]">
            <DialogTitle className="sr-only">кадр</DialogTitle>
            <img
              src={fileUrl(open.path)}
              alt="кадр"
              className="max-h-[80vh] w-auto rounded-md object-contain"
            />
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-muted-foreground font-mono tabular-nums">{dims(open)}</span>
              {open.cost !== null && (
                <span className="text-muted-foreground font-mono">${usd(open.cost)}</span>
              )}
              {limits && (
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-auto"
                  onClick={() => toggleRef(open.path)}
                >
                  {refs.includes(open.path) ? "Прибрати з референсів" : "У референси"}
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function ModelHeader({ model }: { model: ImageModel }) {
  const price = shortPrice(model);
  const lines = model.providers.filter((p) => p.prices.length);
  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <b className="text-base">{model.name}</b>
        <a
          href={model.link}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
        >
          openrouter.ai <ExternalLinkIcon className="size-3" />
        </a>
        {model.description && (
          <InfoTip>
            <p className="whitespace-pre-line">{model.description}</p>
          </InfoTip>
        )}
      </div>
      <span className="text-muted-foreground flex flex-wrap items-center gap-1 font-mono text-xs">
        {price === "$0" ? "безкоштовно" : (price ?? "ціну не названо")}
        {lines.length > 0 && (
          <InfoTip>
            <div className="grid gap-2">
              {lines.map((p) => (
                <div key={p.slug} className="grid gap-0.5">
                  <b>{p.name}</b>
                  {p.prices.map((l, i) => (
                    <span key={i} className="font-mono text-xs">
                      {priceLine(l)}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </InfoTip>
        )}
        {model.inputModalities.length > 0 && ` · вхід: ${model.inputModalities.join(", ")}`}
      </span>
    </div>
  );
}

/**
 * Розмір кадру пікселями. Готові — під YouTube; «свій» відкриває ширину й
 * висоту. Порожньо — модель вирішує сама за пропорціями та ярусом.
 */
function SizeField({
  size,
  target,
  broken,
  onChange,
}: {
  size: string;
  target: { width: number; height: number } | null;
  broken: boolean;
  onChange: (size: string) => void;
}) {
  const preset = (SIZE_PRESETS as readonly string[]).includes(size);
  const [custom, setCustom] = useState(size !== "" && !preset);
  const [w = "", h = ""] = size.split("x");
  const value = size === "" ? UNSET : custom ? CUSTOM : size;

  return (
    <Field
      as="div"
      label="Розмір"
      meta={broken ? "ширина × висота" : target ? `${((target.width * target.height) / 1e6).toFixed(2)} Мп` : undefined}
      info="Пікселі йдуть в OpenRouter як size, і він підганяє їх під сітку постачальника: 1280×720 зазвичай приходить рівно, 1000×700 — як 1232×864. Кадр не того розміру зрізається до вказаного по центру. Поки розмір задано, пропорції й ярус не надсилаються — OpenRouter відбиває незбіг."
    >
      <div className="grid gap-2">
        <Select
          value={value}
          onValueChange={(v) => {
            setCustom(v === CUSTOM);
            if (v === UNSET) onChange("");
            else if (v === CUSTOM) onChange(size || "1280x720");
            else onChange(v);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UNSET}>як вирішить модель</SelectItem>
            {SIZE_PRESETS.map((s) => (
              <SelectItem key={s} value={s}>
                {s.replace("x", "×")}
              </SelectItem>
            ))}
            <SelectItem value={CUSTOM}>свій</SelectItem>
          </SelectContent>
        </Select>
        {custom && (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={64}
              max={8192}
              value={w}
              aria-label="ширина"
              onChange={(e) => onChange(`${e.target.value}x${h}`)}
            />
            <span className="text-muted-foreground">×</span>
            <Input
              type="number"
              min={64}
              max={8192}
              value={h}
              aria-label="висота"
              onChange={(e) => onChange(`${w}x${e.target.value}`)}
            />
          </div>
        )}
      </div>
    </Field>
  );
}

/** Референси моделі: еталони каналу й кадри пісочниці, додані з перегляду. */
function RefPicker({
  limits,
  refs,
  problem,
  onToggle,
}: {
  limits: { min: number; max: number };
  refs: string[];
  problem: string | null;
  onToggle: (path: string) => void;
}) {
  const { data: thumbRefs = [] } = useThumbRefs();
  const known = new Set(thumbRefs.map((r) => r.path));
  const tiles = [
    ...thumbRefs.map((r) => ({ path: r.path, name: r.name })),
    ...refs.filter((p) => !known.has(p)).map((p) => ({ path: p, name: p.split(/[\\/]/).pop() ?? p })),
  ];
  const full = refs.length >= limits.max;

  return (
    <Section
      title="Референси"
      meta={`${refs.length}/${limits.max}`}
      info="Картинки, від яких модель відштовхується: стиль, композиція, обличчя. Тут еталони мініатюр із розділу нижче; свій кадр додається кнопкою «У референси» в його перегляді. Великі файли їдуть зменшеним JPEG."
    >
      {problem && <Note className="text-destructive text-xs">{problem}</Note>}
      {tiles.length ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
          {tiles.map((t) => {
            const on = refs.includes(t.path);
            return (
              <button
                key={t.path}
                type="button"
                title={t.name}
                disabled={!on && full}
                onClick={() => onToggle(t.path)}
                className={cn(
                  "overflow-hidden rounded-md border-2 transition-opacity disabled:cursor-not-allowed",
                  on ? "border-primary" : "border-transparent opacity-50 hover:opacity-80",
                )}
              >
                <img src={`${fileUrl(t.path)}&w=420`} alt={t.name} className="w-full" loading="lazy" />
              </button>
            );
          })}
        </div>
      ) : (
        <Note className="text-xs">Еталонів немає — додайте нижче або з кадру</Note>
      )}
    </Section>
  );
}

function ParamField({
  name,
  spec,
  value,
  disabled,
  onChange,
}: {
  name: string;
  spec: ImageParamSpec;
  value: ParamValue | undefined;
  disabled: boolean;
  onChange: (value: ParamValue | undefined) => void;
}) {
  const meta = disabled ? "за розміром" : undefined;

  if (spec.kind === "enum" || spec.kind === "boolean") {
    const values = spec.kind === "enum" ? spec.values : ["true", "false"];
    const current = value === undefined || disabled ? UNSET : String(value);
    return (
      <Field as="div" label={name} meta={meta}>
        <Select
          value={current}
          disabled={disabled}
          onValueChange={(v) =>
            onChange(v === UNSET ? undefined : spec.kind === "boolean" ? v === "true" : v)
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UNSET}>як вирішить модель</SelectItem>
            {values.map((v) => (
              <SelectItem key={v} value={v}>
                {spec.kind === "boolean" ? (v === "true" ? "так" : "ні") : v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    );
  }

  if (spec.kind === "range") {
    const bounds = [spec.min, spec.max].some((x) => x !== null)
      ? `${spec.min ?? "…"}–${spec.max ?? "…"}`
      : undefined;
    return (
      <Field label={name} meta={meta ?? bounds}>
        <Input
          type="number"
          min={spec.min ?? undefined}
          max={spec.max ?? undefined}
          step={spec.step ?? "any"}
          disabled={disabled}
          value={typeof value === "number" ? value : ""}
          placeholder="як вирішить модель"
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        />
      </Field>
    );
  }

  return (
    <Field label={name} info={<code className="break-all">{spec.raw}</code>}>
      <Input
        value={typeof value === "string" ? value : ""}
        placeholder="не надсилати"
        onChange={(e) => onChange(e.target.value || undefined)}
      />
    </Field>
  );
}

function RunState({
  lab,
  now,
  stopping,
  onCancel,
}: {
  lab: NonNullable<ReturnType<typeof useImageLab>["data"]>;
  now: number;
  stopping: boolean;
  onCancel: () => void;
}) {
  const p = lab.progress;
  const share = p && p.total > 0 ? Math.min(1, p.done / p.total) : 0;
  const since = lab.startedAt ? now - lab.startedAt : 0;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-sm">
          {p ? `${p.done} із ${p.total} · ${p.message ?? "малюю"}` : "малюю"}
        </b>
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          {lab.spent > 0 ? `$${lab.spent.toFixed(4)} · ` : ""}
          {fmt.stopwatch(since)}
        </span>
      </div>
      <Progress value={Math.round(share * 100)} />
      <Button variant="outline" className="w-full" disabled={stopping} onClick={onCancel}>
        Зупинити
      </Button>
    </div>
  );
}

function Section({
  title,
  meta,
  info,
  children,
}: {
  title: string;
  meta?: string;
  info?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-1 text-sm font-medium">
        {title}
        {info && <InfoTip>{info}</InfoTip>}
        {meta && (
          <span className="text-muted-foreground ml-auto text-xs font-normal tabular-nums">
            {meta}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">{children}</div>;
}

/** Плитка — зменшена копія: кадр OpenRouter важить мегабайти, а сітка їх десятки. */
function Thumb({ shot, onOpen }: { shot: ImageShot; onOpen: () => void }) {
  return (
    <button
      type="button"
      title={describe(shot)}
      onClick={onOpen}
      className="hover:border-primary/60 overflow-hidden rounded-md border transition-colors"
    >
      <img src={`${fileUrl(shot.path)}&w=420`} alt="кадр" className="w-full" loading="lazy" />
    </button>
  );
}

const usd = (value: number) => (value === 0 ? "0" : value.toFixed(4));

const dims = (s: ImageShot) =>
  s.width && s.height
    ? `${s.width}×${s.height}${s.native ? ` (модель дала ${s.native.width}×${s.native.height})` : ""}`
    : "";

const describe = (s: ImageShot) =>
  [
    fmt.stamp(s.createdAt),
    [dims(s), s.cost !== null ? `$${usd(s.cost)}` : null].filter(Boolean).join(" · ") || null,
    Object.entries(s.params)
      .map(([k, v]) => `${k}=${v}`)
      .join(", ") || null,
    s.refs?.length ? `референсів: ${s.refs.length}` : null,
    s.prompt,
  ]
    .filter(Boolean)
    .join("\n");
