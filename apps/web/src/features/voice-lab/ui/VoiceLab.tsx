import { useMemo, useState, type ReactNode } from "react";
import { ChevronRightIcon, ExternalLinkIcon, RefreshCwIcon, ScissorsIcon, StarIcon } from "lucide-react";
import { fileUrl, VoiceParts, type VoiceModel, type VoiceSample } from "@/shared/api";
import { cn, fmt, MODEL_ORDERS, modelOrder, sortModels, useNow, useStored, type ModelOrder } from "@/shared/lib";
import {
  AudioPlayer,
  Button,
  CatalogTag,
  Checkbox,
  ErrorNote,
  Field,
  InfoTip,
  Input,
  Label,
  LogBox,
  LogLine,
  Note,
  Progress,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import {
  useCancelVoiceLab,
  useRedoVoicePart,
  useRefreshVoiceModels,
  useStartVoiceLab,
  useToggleVoiceFavorite,
  useVoiceLab,
  useVoiceModels,
  useVoiceSamples,
  useVoiceTakes,
} from "@/entities/speech";
import { mergeOptions, parseOptions, styleOptions, styleSlugs } from "../model/options";
import { estimateLine, priceKey, providerLine, shortPrice, usd } from "../model/pricing";
import { TakeList } from "./TakeList";

const DEFAULT_TEXT =
  "In this video we will look at how a deployment pipeline actually works, step by step, " +
  "without the usual marketing noise.";

/** Стеля сервера: довше — це вже не проба голосу. По частинах — та сама стеля на частину. */
const MAX_CHARS = 10_000;
/** По частинах — до години звуку. */
const MAX_PARTS_CHARS = 60_000;
const MAX_TAKES = 4;
/** Radix не бере порожнє значення пункту — «без клону» має своє. */
const NO_CLONE = "—";

/** Які записи показувати: цієї моделі, усіх моделей на поточному тексті чи всі. */
type Scope = "model" | "text" | "all";
const SCOPES = [
  { value: "model", label: "ця модель" },
  { value: "text", label: "цей текст" },
  { value: "all", label: "усі" },
] as const satisfies readonly { value: Scope; label: string }[];

/** Спільне для всіх моделей: їх порівнюють на одному тексті. */
type Shared = {
  text: string;
  setText: (v: string) => void;
  speed: string;
  setSpeed: (v: string) => void;
  style: string;
  setStyle: (v: string) => void;
  clone: string;
  setClone: (v: string) => void;
  count: number;
  setCount: (v: number) => void;
  scope: Scope;
  setScope: (v: Scope) => void;
  /** По частинах між рядками `<--->`. */
  parts: boolean;
  setParts: (v: boolean) => void;
};

/**
 * Пісочниця моделей мовлення OpenRouter.
 *
 * Зліва — каталог: обрані зірочкою нагорі, решта новіші вище. Справа — вибрана
 * модель: голос, текст, запуск і записи. Текст, швидкість, стиль і еталон
 * спільні для всіх моделей — перемикання моделі їх не скидає, бо так моделі й
 * порівнюють: один текст, «цей текст» у записах, і чутно, як його прочитала
 * кожна. Голос у кожної моделі свій, тож він пам'ятається окремо для кожної.
 * Кожен запис — платний запит, тому сторінка сама нічого не генерує.
 */
export function VoiceLab() {
  const { data: catalog, isLoading, error: catalogError } = useVoiceModels();
  const refresh = useRefreshVoiceModels();
  const toggle = useToggleVoiceFavorite();

  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [storedOrder, setOrder] = useStored("ycb.voiceLab.order", "new");
  const order = modelOrder(storedOrder);
  const [picked, setPicked] = useStored("ycb.voiceLab.model", "");

  const [text, setText] = useStored("ycb.voiceLab.text", DEFAULT_TEXT);
  const [speed, setSpeed] = useStored("ycb.voiceLab.speed", "");
  const [style, setStyle] = useStored("ycb.voiceLab.style", "");
  const [clone, setClone] = useStored("ycb.voiceLab.clone", "");
  const [count, setCount] = useState(1);
  const [scope, setScope] = useState<Scope>("model");
  const [storedParts, setStoredParts] = useStored("ycb.voiceLab.parts", "");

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
    text,
    setText,
    speed,
    setSpeed,
    style,
    setStyle,
    clone,
    setClone,
    count,
    setCount,
    scope,
    setScope,
    parts: storedParts === "1",
    setParts: (on) => setStoredParts(on ? "1" : ""),
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="grid gap-3 lg:sticky lg:top-4">
        <div className="flex items-center gap-2">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="пошук моделі" />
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
            використанням за тиждень; число біля ціни — місце в ньому. За ціною порівнюється знак
            тексту в найдешевшого постачальника. Моделі, що рахують токенами звуку (Gemini, Seed), — окремо після них:
            скільки токенів вийде секунда, наперед не відомо.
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
          key={selected.id}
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
  model: VoiceModel;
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
      <button type="button" onClick={onPick} aria-current={active} className="grid min-w-0 flex-1 text-left">
        <span className="truncate text-sm font-medium">{model.name}</span>
        <span className="text-muted-foreground truncate font-mono text-[11px]">{model.id}</span>
      </button>
      <CatalogTag price={price} rank={rank} />
    </div>
  );
}

/** Вибрана модель: голос, текст, прогін і записи. */
function ModelBench({
  model,
  models,
  hasKey,
  shared,
}: {
  model: VoiceModel;
  models: VoiceModel[];
  hasKey: boolean;
  shared: Shared;
}) {
  const {
    text,
    setText,
    speed,
    setSpeed,
    style,
    setStyle,
    clone,
    setClone,
    count,
    setCount,
    scope,
    setScope,
    parts,
    setParts,
  } = shared;

  const { data: lab } = useVoiceLab();
  const { data: gallery = [] } = useVoiceTakes(scope === "model" ? model.id : null);
  // Записи самої моделі — з них темп для поділу на частини, хоч би що показував перемикач.
  const { data: own = [] } = useVoiceTakes(model.id);
  const { data: samples = [] } = useVoiceSamples();
  const start = useStartVoiceLab();
  const cancel = useCancelVoiceLab();
  const redo = useRedoVoicePart();

  // Голоси в кожної моделі свої: Kore в Gemini нічого не значить для Kokoro.
  const [storedVoice, setVoice] = useStored(`ycb.voiceLab.voice:${model.id}`, "");
  const listed = model.voices.length > 0;
  const voice = listed && !model.voices.includes(storedVoice) ? (model.voices[0] ?? "") : storedVoice;
  const [raw, setRaw] = useState("");

  const running = lab?.running ?? false;
  const mine = lab?.model === model.id;
  const now = useNow(running);

  const cloning = model.providers.some((p) => p.cloning);
  const sample = cloning ? (samples.find((s) => s.name === clone) ?? null) : null;
  const styled = styleSlugs(model);
  const extra = parseOptions(raw);
  const options = mergeOptions(styleOptions(model, style), extra.value);

  const speedValue = speed.trim() ? Number(speed) : null;
  const speedBroken = speedValue !== null && (!Number.isFinite(speedValue) || speedValue < 0.25 || speedValue > 4);
  const blocks = parts ? VoiceParts.blocks(text) : [];
  const chars = parts ? blocks.reduce((sum, b) => sum + b.length, 0) : text.trim().length;
  const longest = blocks.reduce((at, b, i) => (b.length > (blocks[at]?.length ?? 0) ? i : at), 0);
  const pace = VoiceParts.pace(own, {
    model: model.id,
    voice: voice || null,
    clone: sample?.name ?? null,
    speed: speedValue !== null && !speedBroken ? speedValue : null,
  });
  const problem =
    chars > (parts ? MAX_PARTS_CHARS : MAX_CHARS)
      ? `довше за ${parts ? MAX_PARTS_CHARS : MAX_CHARS} знаків`
      : parts && (blocks[longest]?.length ?? 0) > MAX_CHARS
        ? `частина ${longest + 1} довша за ${MAX_CHARS} знаків`
        : speedBroken
          ? "швидкість — від 0.25 до 4"
          : extra.error
            ? `provider.options: ${extra.error}`
            : null;
  const canRun = hasKey && !running && !start.isPending && chars > 0 && !problem;
  const takes = parts ? 1 : count;

  const run = () => {
    if (!canRun) return;
    start.mutate({
      model: model.id,
      text,
      count: takes,
      options,
      ...(voice ? { voice } : {}),
      ...(speedValue !== null ? { speed: speedValue } : {}),
      ...(sample ? { clone: sample.name } : {}),
      ...(parts ? { parts: true } : {}),
    });
  };
  const onRedo =
    running || redo.isPending ? undefined : (path: string, part: number) => redo.mutate({ take: path, part });

  const runTakes = mine ? (lab?.takes ?? []) : [];
  const pending = mine && running && lab ? Math.max(0, lab.count - lab.takes.length) : 0;
  const saved = gallery.filter(
    (t) => !runTakes.some((r) => r.path === t.path) && (scope !== "text" || t.text.trim() === text.trim()),
  );
  const busyWith = running && !mine ? models.find((m) => m.id === lab?.model) : null;

  return (
    <div className="grid gap-5">
      <ModelHeader model={model} />

      <div className="grid gap-4">
        <Field
          label="Текст"
          meta={`${chars} зн.${parts ? ` · частин ${blocks.length}` : ""} · Ctrl+Enter`}
          info="Спільний для всіх моделей — так їх і порівнюють. У «Записах» перемикач «цей текст» показує, як його прочитала кожна модель. Fish Audio розуміє ремарки в дужках: (excited), (whispering)."
        >
          <Textarea
            value={text}
            rows={5}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                run();
              }
            }}
          />
        </Field>

        <PartsBar
          on={parts}
          onToggle={setParts}
          blocks={blocks}
          pace={pace}
          onSplit={text.trim() ? () => setText(VoiceParts.split(text, pace.charsPerSec)) : undefined}
        />

        {/* Під еталоном — його програвач: без `items-start` сусіднє поле розтягнулось би на цю висоту. */}
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {listed ? (
            <Field as="div" label="Голос" meta={String(model.voices.length)}>
              <Select value={voice} onValueChange={setVoice}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  {model.voices.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : (
            <Field
              label="Голос"
              info="Каталог не перелічує голосів цієї моделі: порожнє поле — типовий голос постачальника, або впишіть ідентифікатор голосу з його документації."
            >
              <Input value={voice} placeholder="типовий" onChange={(e) => setVoice(e.target.value)} />
            </Field>
          )}

          {cloning && (
            <CloneField samples={samples} value={sample?.name ?? ""} onChange={setClone} />
          )}

          <Field
            label="Швидкість"
            info="Множник темпу: 1 — звичайний. Беруть його не всі постачальники — решта мовчки ігнорує. Azure — від 0.5 до 2."
          >
            <Input
              type="number"
              min={0.25}
              max={4}
              step={0.05}
              value={speed}
              placeholder="не надсилати"
              onChange={(e) => setSpeed(e.target.value)}
            />
          </Field>

          {styled.length > 0 && (
            <Field
              label="Стиль подачі"
              info={`Опис подачі йде постачальнику окремо від тексту (${styled.join(", ")}): Gemini — speech_metadata.style («calm, confident narrator»), Azure — style (cheerful, sad, excited…), OpenAI — instructions.`}
            >
              <Input value={style} placeholder="не надсилати" onChange={(e) => setStyle(e.target.value)} />
            </Field>
          )}

          {!parts && (
            <Field
              label="Дублів"
              info="Кожен дубль — окремий платний запит того самого тексту: модель щоразу читає трохи інакше. Зупинка обриває поточний запит."
            >
              <Input
                type="number"
                min={1}
                max={MAX_TAKES}
                value={count}
                onChange={(e) => setCount(Math.min(MAX_TAKES, Math.max(1, Number(e.target.value) || 1)))}
              />
            </Field>
          )}
        </div>

        <details className="group rounded-md border px-3 py-2">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-medium">
            <ChevronRightIcon className="size-4 transition-transform group-open:rotate-90" />
            provider.options
            {raw.trim() && !extra.error && <span className="text-muted-foreground text-xs font-normal">· задано</span>}
            <InfoTip>
              Власні параметри постачальника, яких немає в загальному API: об&apos;єкт «постачальник →
              параметри», наприклад {`{"azure": {"styledegree": 1.5}}`}. OpenRouter передає кожному
              лише його частину. Переважує поле «Стиль подачі».
            </InfoTip>
          </summary>
          <Textarea
            className="mt-3 font-mono text-xs"
            rows={3}
            value={raw}
            placeholder={`{"${model.providers[0]?.slug || "provider"}": {}}`}
            onChange={(e) => setRaw(e.target.value)}
          />
        </details>

        <ErrorNote error={start.error ?? cancel.error ?? redo.error} />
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
              Озвучити
            </Button>
            <span className="text-muted-foreground font-mono text-xs tabular-nums">
              {estimateLine(model, chars, takes)}
            </span>
            {sample && <span className="text-muted-foreground text-xs">клон «{sample.name}»</span>}
            {problem && <span className="text-xs text-amber-500">{problem}</span>}
            {!hasKey && (
              <span className="text-muted-foreground flex items-center gap-1 text-xs">
                немає ключа OpenRouter
                <InfoTip>Ключ додається в налаштуваннях, у розділі провайдерів.</InfoTip>
              </span>
            )}
            {mine && lab && lab.spent > 0 && (
              <span className="text-muted-foreground ml-auto text-xs">останній прогін: ${usd(lab.spent)}</span>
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

      {(runTakes.length > 0 || pending > 0) && (
        <Section title="Цей прогін">
          <TakeList takes={runTakes} pending={pending} withText={false} onRedo={onRedo} />
        </Section>
      )}

      <Section
        title="Записи"
        meta={saved.length ? String(saved.length) : undefined}
        info="Усе, що озвучували в цій пісочниці. «Цей текст» — записи всіх моделей на поточному тексті: так їх і порівнюють. Файли — в output/openrouter/ даних озвучки."
        aside={<Segmented<Scope> value={scope} options={SCOPES} onChange={setScope} />}
      >
        {saved.length ? (
          <TakeList takes={saved} withModel={scope !== "model"} text={text} onText={setText} onRedo={onRedo} />
        ) : (
          <Note className="text-xs">
            {scope === "model"
              ? "Ця модель тут ще не звучала"
              : scope === "text"
                ? "Цей текст ще не озвучували"
                : "Порожньо"}
          </Note>
        )}
      </Section>
    </div>
  );
}

/** Еталон каналу для моделей, що клонують голос, — і сам запис поруч, щоб звірити на слух. */
function CloneField({
  samples,
  value,
  onChange,
}: {
  samples: VoiceSample[];
  value: string;
  onChange: (name: string) => void;
}) {
  const sample = samples.find((s) => s.name === value) ?? null;
  return (
    <Field
      as="div"
      label="Голос каналу"
      info="Еталонний запис локальної озвучки (anchor.wav) і його текст ідуть моделі — вона говорить цим голосом замість свого. Беруть лише постачальники з клонуванням."
    >
      <div className="grid gap-2">
        <Select value={value || NO_CLONE} onValueChange={(v) => onChange(v === NO_CLONE ? "" : v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_CLONE}>без клону</SelectItem>
            {samples.map((s) => (
              <SelectItem
                key={s.name}
                value={s.name}
                hint={[s.durationSec ? `${s.durationSec.toFixed(1)} с` : null, s.language].filter(Boolean).join(" · ")}
              >
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {sample && <AudioPlayer src={fileUrl(sample.path)} durationSec={sample.durationSec} />}
      </div>
    </Field>
  );
}

/**
 * Озвучка по частинах і поділ тексту на них. Межі — рядки `<--->`, як у
 * сценарії відео: «Розбити» ставить їх за темпом моделі, руками їх правлять.
 * Поруч — скільки частин і скільки звучатиме кожна.
 */
function PartsBar({
  on,
  onToggle,
  blocks,
  pace,
  onSplit,
}: {
  on: boolean;
  onToggle: (on: boolean) => void;
  blocks: string[];
  pace: { charsPerSec: number; measured: boolean };
  /** Немає — нічого ділити. */
  onSplit?: () => void;
}) {
  const secs = blocks.map((b) => b.length / pace.charsPerSec);
  const shortest = secs.length ? Math.min(...secs) : 0;
  const longest = secs.length ? Math.max(...secs) : 0;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
      <Checkbox id="voice-parts" checked={on} onCheckedChange={(v) => onToggle(v === true)} />
      <Label htmlFor="voice-parts">По частинах</Label>
      <InfoTip>
        <p>
          Текст ділять рядки {"<--->"} — як у сценарії відео. «Розбити» ставить межі так, щоб частина
          звучала півтори-дві хвилини за темпом цієї моделі цим голосом, узятим з її записів. Межі, що
          вже стоять, лишаються; правте їх руками.
        </p>
        <p>
          Кожна частина — окремий запит і перевірка, як у локальній озвучці: тривалість проти
          очікуваної, паузи всередині, кліпінг; частина з браком записується ще раз. Склейка: тиша по
          краях геть, −23 LUFS, краї стику на рівні межі речення, між частинами 0.75 с, тон кожної
          частини — проти решти.
        </p>
        <p>
          Готові частини лежать на диску: зупинка чи збій постачальника не коштують записаного —
          наступний прогін того самого тексту тим самим голосом бере їх звідти. «Новий дубль» у
          частини запису переписує лише її.
        </p>
      </InfoTip>
      {on && (
        <>
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={!onSplit} onClick={onSplit}>
            <ScissorsIcon className="size-3.5" />
            Розбити
          </Button>
          <span
            className="text-muted-foreground ml-auto font-mono text-xs font-normal tabular-nums"
            title={pace.measured ? "темп із записів цієї моделі цим голосом" : "записів ще немає — темп каналу"}
          >
            {blocks.length > 0 &&
              `${blocks.length} × ${fmt.clock(shortest)}${longest - shortest >= 1 ? `–${fmt.clock(longest)}` : ""} · `}
            {pace.measured ? "" : "≈"}
            {pace.charsPerSec.toFixed(1)} зн/с
          </span>
        </>
      )}
    </div>
  );
}

function ModelHeader({ model }: { model: VoiceModel }) {
  const price = shortPrice(model);
  const cloning = model.providers.some((p) => p.cloning);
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
        {price === "$0" ? "безкоштовно" : price === "токени" ? "за токени" : (price ?? "ціну не названо")}
        {model.providers.length > 0 && (
          <InfoTip>
            <div className="grid gap-2">
              {model.providers.map((p) => (
                <div key={`${p.slug}:${p.name}`} className="grid gap-0.5">
                  <b>{p.name}</b>
                  <span className="font-mono text-xs">{providerLine(p)}</span>
                  {p.cloning && <span className="text-xs">клонує голос</span>}
                </div>
              ))}
            </div>
          </InfoTip>
        )}
        {model.voices.length > 0 && ` · голосів ${model.voices.length}`}
        {cloning && " · клонує голос"}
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
  lab: NonNullable<ReturnType<typeof useVoiceLab>["data"]>;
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
          {other ? `озвучує ${other} · ` : ""}
          {p ? `${p.done} із ${p.total} · ${p.message ?? "записую"}` : "записую"}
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
        {meta && <span className="text-muted-foreground text-xs font-normal tabular-nums">· {meta}</span>}
        {info && <InfoTip>{info}</InfoTip>}
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      {children}
    </div>
  );
}
