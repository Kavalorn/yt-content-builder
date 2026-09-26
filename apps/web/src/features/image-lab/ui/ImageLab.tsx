import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ExternalLinkIcon, RefreshCwIcon, StarIcon } from "lucide-react";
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
  useToggleImageFavorite,
} from "@/entities/catalog";
import { initialParams, SKIPPED_PARAMS, type ParamValue } from "../model/params";
import { perImage, priceLabel, shortPrice } from "../model/pricing";

const PICK_KEY = "ycb.imageLab.model";
/** Значення «не надсилати» для списків: Radix не приймає порожній рядок. */
const UNSET = "__unset";

const remembered = () => {
  try {
    return localStorage.getItem(PICK_KEY);
  } catch {
    return null;
  }
};

const remember = (id: string) => {
  try {
    localStorage.setItem(PICK_KEY, id);
  } catch {
    // Приватне вікно — просто не пам'ятаємо вибір.
  }
};

/**
 * Пісочниця моделей картинок OpenRouter.
 *
 * Зліва — каталог: обрані зірочкою нагорі, решта новіші вище. Справа — вибрана
 * модель: її ціни, приклади, поля, які вона приймає, і кадри, що вона вже
 * малювала тут. Кожен кадр — платний запит, тому сторінка сама нічого не
 * генерує: лише кнопкою.
 */
export function ImageLab() {
  const { data: catalog, isLoading, error: catalogError } = useImageModels();
  const refresh = useRefreshImageModels();
  const toggle = useToggleImageFavorite();

  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [picked, setPicked] = useState<string | null>(remembered);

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

  const pick = (id: string) => {
    setPicked(id);
    remember(id);
  };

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
              onPick={() => pick(m.id)}
              onStar={() => toggle.mutate({ model: m.id, on: !m.favorite })}
            />
          ))}
        </div>
      </div>

      {selected ? (
        <ModelBench key={selected.id} model={selected} hasKey={catalog?.hasKey ?? false} />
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

/** Вибрана модель: опис, приклади, поля й прогін. */
function ModelBench({ model, hasKey }: { model: ImageModel; hasKey: boolean }) {
  const { data: lab } = useImageLab();
  const { data: gallery, refetch } = useImageGallery(model.id);
  const start = useStartImageLab();
  const cancel = useCancelImageLab();

  const [prompt, setPrompt] = useState(
    'cinematic YouTube thumbnail, a cracked graphics card on a dark workbench, ' +
      'teal rim light, bold white text "LOCAL TTS BREAKS" across the top, high contrast',
  );
  const [count, setCount] = useState(1);
  const [params, setParams] = useState<Record<string, ParamValue>>(() =>
    initialParams(model.params),
  );
  const [open, setOpen] = useState<string | null>(null);

  const running = lab?.running ?? false;
  const mine = lab?.model === model.id;
  const now = useNow(running);

  const fields = Object.entries(model.params).filter(([name]) => !SKIPPED_PARAMS.has(name));
  const unit = perImage(model);
  const estimate = unit !== null ? `≈ $${(unit * count).toFixed(3)}` : "ціну назве OpenRouter";

  const set = (name: string, value: ParamValue | undefined) =>
    setParams(({ [name]: _old, ...rest }) => (value === undefined ? rest : { ...rest, [name]: value }));

  // Свіжі кадри прогону — у галерею моделі, щойно прогін скінчився.
  useEffect(() => {
    if (mine && !running && lab?.finishedAt) void refetch();
  }, [mine, running, lab?.finishedAt, refetch]);

  const runShots = mine ? (lab?.shots ?? []) : [];
  const saved = (gallery ?? []).filter((s) => !runShots.some((r) => r.path === s.path));

  return (
    <div className="grid gap-5">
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
        <span className="text-muted-foreground font-mono text-xs">
          {Object.entries(model.pricing)
            .map(([key, usd]) => priceLabel(key, usd))
            .join(" · ") || "ціни каталог не назвав"}
          {model.inputModalities.length > 0 && ` · вхід: ${model.inputModalities.join(", ")}`}
        </span>
      </div>

      <Section
        title="Приклади OpenRouter"
        info="Якщо каталог OpenRouter віддає приклади робіт моделі, вони тут. Коли не віддає — приклади є на сторінці моделі на openrouter.ai."
      >
        {model.examples.length ? (
          <Grid>
            {model.examples.map((url) => (
              <Thumb key={url} src={url} onOpen={() => setOpen(url)} />
            ))}
          </Grid>
        ) : (
          <Note className="text-xs">
            Каталог прикладів не віддав —{" "}
            <a href={model.link} target="_blank" rel="noreferrer" className="underline">
              дивіться на сторінці моделі
            </a>
          </Note>
        )}
      </Section>

      <div className="grid gap-4">
        <Field label="Промпт" info="Той самий промпт на кількох моделях — найчесніше порівняння.">
          <Textarea value={prompt} rows={4} onChange={(e) => setPrompt(e.target.value)} />
        </Field>

        {fields.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map(([name, spec]) => (
              <ParamField
                key={name}
                name={name}
                spec={spec}
                value={params[name]}
                onChange={(v) => set(name, v)}
              />
            ))}
          </div>
        )}

        <Field
          label="Скільки кадрів"
          meta={estimate}
          info="Кожен кадр — окремий платний запит, по одному. Зупинка між кадрами не платить за наступні."
        >
          <Input
            type="number"
            min={1}
            max={8}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          />
        </Field>

        <ErrorNote error={start.error ?? cancel.error} />
        {mine && lab?.error && <ErrorNote error={new Error(lab.error)} />}

        {running ? (
          <RunState lab={lab!} now={now} stopping={cancel.isPending} onCancel={() => cancel.mutate()} />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={!hasKey || start.isPending || !prompt.trim()}
              onClick={() => start.mutate({ model: model.id, prompt, count, params })}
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
              <Thumb key={s.path} src={fileUrl(s.path)} onOpen={() => setOpen(fileUrl(s.path))} />
            ))}
          </Grid>
        </Section>
      )}

      <Section
        title={`Ваші кадри цієї моделі${saved.length ? ` · ${saved.length}` : ""}`}
        info="Усе, що модель малювала в цій пісочниці, з промптом і ціною в підказці. Файли — в out/thumbs/_openrouter/."
      >
        {saved.length ? (
          <Grid>
            {saved.map((s) => (
              <Thumb
                key={s.path}
                src={fileUrl(s.path)}
                title={describe(s)}
                onOpen={() => setOpen(fileUrl(s.path))}
              />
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
            <img src={open} alt="кадр" className="max-h-[85vh] w-auto rounded-md object-contain" />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function ParamField({
  name,
  spec,
  value,
  onChange,
}: {
  name: string;
  spec: ImageParamSpec;
  value: ParamValue | undefined;
  onChange: (value: ParamValue | undefined) => void;
}) {
  if (spec.kind === "enum" || spec.kind === "boolean") {
    const values = spec.kind === "enum" ? spec.values : ["true", "false"];
    const current = value === undefined ? UNSET : String(value);
    return (
      <Field as="div" label={name}>
        <Select
          value={current}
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
      <Field label={name} meta={bounds}>
        <Input
          type="number"
          min={spec.min ?? undefined}
          max={spec.max ?? undefined}
          step={spec.step ?? "any"}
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
        Зупинити після поточного кадру
      </Button>
    </div>
  );
}

function Section({
  title,
  info,
  children,
}: {
  title: string;
  info?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-1 text-sm font-medium">
        {title}
        {info && <InfoTip>{info}</InfoTip>}
      </div>
      {children}
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">{children}</div>;
}

function Thumb({ src, title, onOpen }: { src: string; title?: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      title={title ?? "відкрити на весь екран"}
      onClick={onOpen}
      className="hover:border-primary/60 overflow-hidden rounded-md border transition-colors"
    >
      <img src={src} alt="кадр" className="w-full" loading="lazy" />
    </button>
  );
}

const describe = (s: ImageShot) =>
  [
    fmt.stamp(s.createdAt),
    s.cost !== null ? `$${s.cost.toFixed(4)}` : null,
    Object.entries(s.params)
      .map(([k, v]) => `${k}=${v}`)
      .join(", ") || null,
    s.prompt,
  ]
    .filter(Boolean)
    .join("\n");
