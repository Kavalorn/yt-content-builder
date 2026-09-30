import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronRightIcon, ExternalLinkIcon, RefreshCwIcon, StarIcon } from "lucide-react";
import { ThumbTemplateText, type ImageModel, type ImageShot, type ThumbTemplate } from "@/shared/api";
import {
  cn,
  fmt,
  MODEL_ORDERS,
  modelOrder,
  readStored,
  sortModels,
  useNow,
  useStored,
  writeStored,
  type ModelOrder,
} from "@/shared/lib";
import {
  Button,
  CatalogTag,
  ErrorNote,
  Field,
  InfoTip,
  Input,
  LogBox,
  LogLine,
  Note,
  Progress,
  Segmented,
  Textarea,
} from "@/shared/ui";
import {
  useCancelImageLab,
  useImageGallery,
  useImageLab,
  useImageModels,
  useLabLibrary,
  useRefreshImageModels,
  useStartImageLab,
  useToggleImageFavorite,
} from "@/entities/catalog";
import {
  initialParams,
  parseSize,
  passthroughKeys,
  providerOptions,
  refLimits,
  SIZE_OVERRIDES,
  SKIPPED_PARAMS,
  type ParamValue,
} from "../model/params";
import { estimate, priceKey, priceLine, shortPrice } from "../model/pricing";
import { useJobValues } from "../model/use-job-values";
import { ParamField, SizeField } from "./fields";
import { LibraryRefs } from "./LibraryRefs";
import { RefPicker } from "./RefPicker";
import { ShotGrid, shortModel, usd } from "./ShotGrid";
import { ShotViewer } from "./ShotViewer";
import { TemplateBar } from "./TemplateBar";
import { JobPicker, VariableChips } from "./Variables";

const DEFAULT_PROMPT =
  "cinematic YouTube thumbnail, a cracked graphics card on a dark workbench, " +
  'teal rim light, bold white text "LOCAL TTS BREAKS" across the top, high contrast';

/**
 * Вибрані референси — теж: промпт «перша картинка — фон» переживав
 * перезавантаження, а самі картинки ні, і модель малювала без них мовчки.
 */
function useStoredRefs(key: string) {
  const [refs, setRefs] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(readStored(key) ?? "[]");
      return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const toggle = (path: string) =>
    setRefs((list) => {
      const next = list.includes(path) ? list.filter((p) => p !== path) : [...list, path];
      writeStored(key, JSON.stringify(next));
      return next;
    });
  /** Увесь список разом — коли відкривають шаблон. */
  const replace = (next: string[]) => {
    setRefs(next);
    writeStored(key, JSON.stringify(next));
  };
  return [refs, toggle, replace] as const;
}

/** Параметри й опції з відкритого шаблону — ModelBench бере їх при першому малюванні. */
type Seed = {
  params: Record<string, ParamValue>;
  options: Record<string, Record<string, unknown>>;
  token: number;
};

/** `provider.options` шаблону → текстові поля постачальника: об'єкти — JSON-ом. */
const extrasOf = (options: Record<string, Record<string, unknown>>): Record<string, string> =>
  Object.fromEntries(
    Object.values(options).flatMap((values) =>
      Object.entries(values).map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : String(v)]),
    ),
  );

/** Які кадри показувати: цієї моделі, усіх моделей на поточному промпті чи всі. */
type Scope = "model" | "prompt" | "all";
const SCOPES = [
  { value: "model", label: "ця модель" },
  { value: "prompt", label: "цей промпт" },
  { value: "all", label: "усі" },
] as const satisfies readonly { value: Scope; label: string }[];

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
  scope: Scope;
  setScope: (v: Scope) => void;
  /** Відкритий шаблон кроку мініатюри. */
  templateId: string | null;
  loadTemplate: (template: ThumbTemplate | null) => void;
  seed: Seed | null;
  /** Задача, з якої беруться значення змінних. */
  jobId: string | null;
  setJobId: (id: string | null) => void;
  /** Чи підкладати файли бібліотеки, як це робить крок мініатюри. */
  library: boolean;
  setLibrary: (on: boolean) => void;
};

/** Значення, що встоялось: запит іде, коли промпт перестали правити, а не на кожну літеру. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/**
 * Пісочниця моделей картинок OpenRouter.
 *
 * Зліва — каталог: обрані зірочкою нагорі, решта новіші вище. Справа — вибрана
 * модель: її ціни, поля, які вона приймає, і кадри. Промпт, розмір, референси
 * й вибір кадрів спільні для всіх моделей — перемикання моделі їх не скидає,
 * бо саме так моделі й порівнюють: один промпт, «цей промпт» у кадрах, і
 * видно, що з нього зробила кожна. Кожен кадр — платний запит, тому сторінка
 * сама нічого не генерує: лише кнопкою.
 */
export function ImageLab() {
  const { data: catalog, isLoading, error: catalogError } = useImageModels();
  const refresh = useRefreshImageModels();
  const toggle = useToggleImageFavorite();

  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [storedOrder, setOrder] = useStored("ycb.imageLab.order", "new");
  const order = modelOrder(storedOrder);
  const [picked, setPicked] = useStored("ycb.imageLab.model", "");

  const [prompt, setPrompt] = useStored("ycb.imageLab.prompt", DEFAULT_PROMPT);
  const [size, setSize] = useStored("ycb.imageLab.size", "");
  const [count, setCount] = useState(1);
  const [refs, toggleRef, replaceRefs] = useStoredRefs("ycb.imageLab.refs");
  const [scope, setScope] = useState<Scope>("model");
  const [templateId, setTemplateId] = useStored("ycb.imageLab.template", "");
  const [jobId, setJobId] = useStored("ycb.imageLab.job", "");
  const [library, setLibrary] = useStored("ycb.imageLab.library", "on");
  const [seed, setSeed] = useState<Seed | null>(null);

  /** Шаблон розкладається в поля: модель, промпт, референси, розмір, параметри, кадри, «З бібліотеки». */
  const loadTemplate = (template: ThumbTemplate | null) => {
    setTemplateId(template?.id ?? "");
    if (!template) return;
    const { size: templateSize, ...params } = template.params;
    setPicked(template.model);
    setPrompt(template.prompt);
    setSize(typeof templateSize === "string" ? templateSize : "");
    replaceRefs(template.refs);
    setCount(template.count);
    setLibrary(template.library ? "on" : "off");
    setSeed({ params, options: template.options, token: Date.now() });
  };

  const models = catalog?.models ?? [];
  const selected = models.find((m) => m.id === picked) ?? null;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const found = models.filter(
      (m) =>
        (!onlyFavorites || m.favorite) &&
        (!q || m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)),
    );
    return sortModels(found, order, priceKey);
  }, [models, query, onlyFavorites, order]);

  const favorites = models.filter((m) => m.favorite).length;
  const shared: Shared = {
    prompt,
    setPrompt,
    count,
    setCount,
    size,
    setSize,
    refs,
    toggleRef,
    scope,
    setScope,
    templateId: templateId || null,
    loadTemplate,
    seed,
    jobId: jobId || null,
    setJobId: (id) => setJobId(id ?? ""),
    library: library !== "off",
    setLibrary: (on) => setLibrary(on ? "on" : "off"),
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="grid gap-3 lg:sticky lg:top-4">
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
            aria-pressed={onlyFavorites}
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

        <div className="flex items-center gap-1">
          <Segmented<ModelOrder> value={order} options={MODEL_ORDERS} onChange={setOrder} />
          <InfoTip>
            «Нові» — обрані нагорі, далі новіші. «Популярні» — рейтинг OpenRouter за
            використанням за тиждень; число біля ціни — місце в ньому. За ціною порівнюється кадр
            1280×720: штучна ціна в найдешевшому ярусі чи мегапіксельна. Моделі з ціною за токени —
            окремо після них: скільки токенів вийде кадр, наперед не відомо. Без ціни — у кінці.
          </InfoTip>
        </div>

        <span className="text-muted-foreground text-xs">
          {models.length} моделей · обраних {favorites}
          {catalog?.fetchedAt ? ` · каталог о ${fmt.hhmm(catalog.fetchedAt)}` : ""}
        </span>

        <ErrorNote error={catalogError ?? refresh.error ?? toggle.error} />
        {catalog?.error && <ErrorNote error={new Error(catalog.error)} />}

        <div className="max-h-[70vh] overflow-y-auto rounded-md border">
          {isLoading && <Note className="p-3">Тягну каталог OpenRouter</Note>}
          {!isLoading && shown.length === 0 && (
            <Note className="p-3">{onlyFavorites ? "Обраних ще немає" : "Нічого не знайшлось"}</Note>
          )}
          {shown.map((m) => (
            <ModelRow
              key={m.id}
              model={m}
              rank={order === "popular" ? m.popularity : null}
              active={m.id === selected?.id}
              onPick={() => setPicked(m.id)}
              onStar={() => toggle.mutate({ model: m.id, on: !m.favorite })}
            />
          ))}
        </div>
      </div>

      {selected ? (
        <ModelBench
          // Відкритий шаблон перемальовує поля моделі з його параметрами.
          key={`${selected.id}:${seed?.token ?? 0}`}
          model={selected}
          models={models}
          hasKey={catalog?.hasKey ?? false}
          shared={shared}
        />
      ) : picked ? (
        <Note>Моделі «{picked}» немає в каталозі — виберіть іншу</Note>
      ) : (
        <Note>Виберіть модель зліва</Note>
      )}
    </div>
  );
}

function ModelRow({
  model,
  rank,
  active,
  onPick,
  onStar,
}: {
  model: ImageModel;
  /** Місце в рейтингу популярності — лише коли за ним і сортують. */
  rank: number | null;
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
        aria-pressed={model.favorite}
        className="text-muted-foreground hover:text-foreground shrink-0 p-1"
      >
        <StarIcon className={cn("size-4", model.favorite && "fill-amber-400 text-amber-400")} />
      </button>
      <button
        type="button"
        onClick={onPick}
        aria-current={active}
        className="grid min-w-0 flex-1 text-left"
      >
        <span className="truncate text-sm font-medium">{model.name}</span>
        <span className="text-muted-foreground truncate font-mono text-[11px]">{model.id}</span>
      </button>
      <CatalogTag price={price} rank={rank} />
    </div>
  );
}

/** Вибрана модель: ціни, поля, референси, прогін і кадри. */
function ModelBench({
  model,
  models,
  hasKey,
  shared,
}: {
  model: ImageModel;
  models: ImageModel[];
  hasKey: boolean;
  shared: Shared;
}) {
  const { prompt, setPrompt, count, setCount, size, setSize, refs, toggleRef, scope, setScope } =
    shared;

  const { data: lab } = useImageLab();
  const { data: gallery = [] } = useImageGallery(scope === "model" ? model.id : null);
  const start = useStartImageLab();
  const cancel = useCancelImageLab();

  // Відкритий шаблон переважує типові значення моделі: його й відкривали.
  const [params, setParams] = useState<Record<string, ParamValue>>(() => ({
    ...initialParams(model.params),
    ...(shared.seed?.params ?? {}),
  }));
  const [extras, setExtras] = useState<Record<string, string>>(() =>
    shared.seed ? extrasOf(shared.seed.options) : {},
  );
  const [viewer, setViewer] = useState<{ list: "run" | "saved"; at: number } | null>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  // Змінні шаблону: які вжито, з якої задачі значення й що з них вийде.
  const used = ThumbTemplateText.used(prompt);
  const unknownVars = ThumbTemplateText.unknown(prompt);
  const job = useJobValues(used.length ? shared.jobId : null);
  const rendered = job.values ? ThumbTemplateText.render(prompt, job.values) : null;
  const varsProblem =
    used.length === 0
      ? null
      : unknownVars.length
        ? "невідомі змінні"
        : !job.values || job.loading
          ? "змінні: оберіть задачу"
          : null;

  /** `{{name}}` — туди, де курсор, а не в кінець: змінну ставлять посеред речення. */
  const insertVariable = (name: string) => {
    const el = promptRef.current;
    const token = `{{${name}}}`;
    if (!el) return setPrompt(`${prompt}${token}`);
    const at = el.selectionStart ?? prompt.length;
    const end = el.selectionEnd ?? at;
    setPrompt(`${prompt.slice(0, at)}${token}${prompt.slice(end)}`);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(at + token.length, at + token.length);
    });
  };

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
  const pending = mine && running && lab ? Math.max(0, lab.count - lab.shots.length) : 0;
  const saved = gallery.filter(
    (s) =>
      !runShots.some((r) => r.path === s.path) &&
      (scope !== "prompt" || s.prompt.trim() === prompt.trim()),
  );
  const cost = estimate(
    model,
    sent,
    count,
    target,
    gallery.filter((s) => s.model === model.id),
  );

  // Що з бібліотеки піде разом зі своїми референсами — з тими самими значеннями змінних, що й прогін.
  const runValues = used.length && job.values && job.job ? job.values : undefined;
  const settledPrompt = useSettled(prompt.trim(), 400);
  const libraryAsk =
    shared.library && limits && settledPrompt
      ? { model: model.id, prompt: settledPrompt, refs: sentRefs.length, values: runValues }
      : null;
  const libraryPlan = useLabLibrary(libraryAsk);
  const libraryCount = libraryAsk ? (libraryPlan.data?.files.length ?? 0) : 0;
  const refTotal = sentRefs.length + libraryCount;

  const refProblem = !limits
    ? null
    : sentRefs.length < limits.min
      ? `потрібен референс: щонайменше ${limits.min}`
      : sentRefs.length > limits.max
        ? `забагато: до ${limits.max}`
        : null;
  const canRun =
    hasKey &&
    !running &&
    !start.isPending &&
    !!prompt.trim() &&
    !sizeBroken &&
    !refProblem &&
    !varsProblem;

  const set = (name: string, value: ParamValue | undefined) =>
    setParams(({ [name]: _old, ...rest }) =>
      value === undefined ? rest : { ...rest, [name]: value },
    );

  const run = () => {
    if (!canRun) return;
    start.mutate({
      model: model.id,
      prompt,
      count,
      params: sent,
      refs: sentRefs,
      options: providerOptions(model, extras),
      ...(runValues && job.job ? { values: runValues, from: job.job.title } : {}),
      library: shared.library,
    });
  };

  /** Поточні поля як рецепт шаблону — разом із «З бібліотеки»: крок бере її звідти. */
  const collect = () => ({
    prompt,
    model: model.id,
    refs: sentRefs,
    params: sent,
    options: providerOptions(model, extras),
    count,
    library: shared.library,
  });

  const busyWith = running && !mine ? models.find((m) => m.id === lab?.model) : null;
  const viewed = viewer?.list === "run" ? runShots : saved;

  return (
    <div className="grid gap-5">
      <TemplateBar loadedId={shared.templateId} onLoad={shared.loadTemplate} collect={collect} />

      <ModelHeader model={model} />

      <div className="grid gap-4">
        <div className="grid gap-2">
          <Field
            label="Промпт"
            meta="Ctrl+Enter — згенерувати"
            info="Спільний для всіх моделей — так їх і порівнюють. У «Кадрах» перемикач «цей промпт» показує, що з нього зробила кожна модель."
          >
            <Textarea
              ref={promptRef}
              value={prompt}
              rows={4}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  run();
                }
              }}
            />
          </Field>
          <VariableChips used={used} unknown={unknownVars} onInsert={insertVariable} />
          {used.length > 0 && (
            <JobPicker
              jobs={job.jobs}
              jobId={shared.jobId}
              onChange={shared.setJobId}
              length={rendered && !job.loading ? rendered.text.length : null}
              missing={rendered?.missing ?? []}
              loading={job.loading}
            />
          )}
        </div>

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
        {limits && (
          <LibraryRefs
            on={shared.library}
            onToggle={shared.setLibrary}
            plan={libraryAsk ? libraryPlan.data : undefined}
            first={sentRefs.length}
            error={libraryPlan.error}
          />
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
        {mine && !running && lab?.error && <ErrorNote error={new Error(lab.error)} />}

        {running && lab ? (
          <RunState
            lab={lab}
            now={now}
            other={mine ? null : (busyWith?.name ?? lab.model)}
            stopping={cancel.isPending}
            onCancel={() => cancel.mutate()}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={!canRun} onClick={run}>
              Згенерувати
            </Button>
            <span className="text-muted-foreground font-mono text-xs tabular-nums">{cost}</span>
            {/* Що піде разом із промптом — видно там, де натискають, а не лише в блоці вище. */}
            {limits && (
              <span
                className={cn("text-xs", refTotal ? "text-muted-foreground" : "text-amber-500")}
              >
                {refTotal ? `референсів: ${refTotal}` : "без референсів"}
                {libraryCount > 0 && ` · з бібліотеки ${libraryCount}`}
              </span>
            )}
            {varsProblem && <span className="text-xs text-amber-500">{varsProblem}</span>}
            {!hasKey && (
              <span className="text-muted-foreground flex items-center gap-1 text-xs">
                немає ключа OpenRouter
                <InfoTip>Ключ додається в налаштуваннях, у розділі провайдерів.</InfoTip>
              </span>
            )}
            {mine && lab && lab.spent > 0 && (
              <span className="text-muted-foreground ml-auto text-xs">
                останній прогін: ${usd(lab.spent)}
              </span>
            )}
          </div>
        )}

        {mine && lab && lab.log.length > 0 && (
          <LogBox className="max-h-32">
            {lab.log.slice(-20).map((line, i) => (
              <LogLine key={i} level={line.level} ts={line.ts}>
                {line.message}
              </LogLine>
            ))}
          </LogBox>
        )}
      </div>

      {(runShots.length > 0 || pending > 0) && (
        <Section title="Цей прогін">
          <ShotGrid
            shots={runShots}
            pending={pending}
            onOpen={(at) => setViewer({ list: "run", at })}
          />
        </Section>
      )}

      <Section
        title="Кадри"
        meta={saved.length ? String(saved.length) : undefined}
        info="Усе, що малювали в цій пісочниці. «Цей промпт» — кадри всіх моделей на поточному промпті: так їх і порівнюють. Файли — в out/thumbs/_openrouter/."
        aside={<Segmented<Scope> value={scope} options={SCOPES} onChange={setScope} />}
      >
        {saved.length ? (
          <ShotGrid
            shots={saved}
            withModel={scope !== "model"}
            onOpen={(at) => setViewer({ list: "saved", at })}
          />
        ) : (
          <Note className="text-xs">
            {scope === "model"
              ? "Ця модель тут ще не малювала"
              : scope === "prompt"
                ? "Цим промптом ще не малювали"
                : "Порожньо"}
          </Note>
        )}
      </Section>

      {viewer && viewed.length > 0 && (
        <ShotViewer
          shots={viewed}
          at={Math.min(viewer.at, viewed.length - 1)}
          onMove={(at) => setViewer({ ...viewer, at })}
          onClose={() => setViewer(null)}
          actions={(shot) => (
            <ShotActions
              shot={shot}
              takesRefs={limits !== null}
              isRef={refs.includes(shot.path)}
              samePrompt={shot.prompt.trim() === prompt.trim()}
              onRef={() => toggleRef(shot.path)}
              onPrompt={() => setPrompt(shot.prompt)}
            />
          )}
        />
      )}
    </div>
  );
}

function ShotActions({
  shot,
  takesRefs,
  isRef,
  samePrompt,
  onRef,
  onPrompt,
}: {
  shot: ImageShot;
  takesRefs: boolean;
  isRef: boolean;
  samePrompt: boolean;
  onRef: () => void;
  onPrompt: () => void;
}) {
  return (
    <>
      {takesRefs && (
        <Button variant="outline" size="sm" onClick={onRef}>
          {isRef ? "Прибрати з референсів" : "У референси"}
        </Button>
      )}
      {!samePrompt && (
        <Button
          variant="outline"
          size="sm"
          title={`промпт кадру (${shortModel(shot.model)}) замість поточного`}
          onClick={onPrompt}
        >
          Промпт у поле
        </Button>
      )}
    </>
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

function RunState({
  lab,
  now,
  other,
  stopping,
  onCancel,
}: {
  lab: NonNullable<ReturnType<typeof useImageLab>["data"]>;
  now: number;
  /** Прогін іде на іншій моделі — яка саме. */
  other: string | null;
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
          {other ? `малює ${other} · ` : ""}
          {p ? `${p.done} із ${p.total} · ${p.message ?? "малюю"}` : "малюю"}
        </b>
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          {lab.spent > 0 ? `$${usd(lab.spent)} · ` : ""}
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
  aside,
  children,
}: {
  title: string;
  meta?: string;
  info?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-1 text-sm font-medium">
        {title}
        {meta && (
          <span className="text-muted-foreground text-xs font-normal tabular-nums">· {meta}</span>
        )}
        {info && <InfoTip>{info}</InfoTip>}
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      {children}
    </div>
  );
}
