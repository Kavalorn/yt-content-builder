import { useEffect, useState } from "react";
import { CheckIcon, LoaderIcon, RefreshCwIcon, SearchIcon, XIcon } from "lucide-react";
import { fileUrl, type LogoCandidate, type LogoHunt, type LogoHuntItem, type LogoHuntPicks } from "@/shared/api";
import { cn, fmt, useNow } from "@/shared/lib";
import { Badge, Button, ErrorNote, InfoTip, Input, Note } from "@/shared/ui";
import {
  useApplyLogoHunt,
  useDismissLogoHunt,
  useLogoHunts,
  useStartLogoHunt,
  type HuntStart,
} from "@/entities/asset-set";

/** Тло каналу — на ньому знак і стоятиме в кадрі. */
const CHANNEL_BG = "#1a1e23";

/** Знак на тлі каналу; растр — зменшеною копією. */
function Face({ path, alt, className }: { path: string; alt: string; className?: string }) {
  const raster = !path.toLowerCase().endsWith(".svg");
  return (
    <div
      className={cn("grid aspect-square place-items-center overflow-hidden rounded-md border p-2", className)}
      style={{ background: CHANNEL_BG }}
    >
      <img
        src={raster ? `${fileUrl(path)}&w=240` : fileUrl(path)}
        alt={alt}
        className="max-h-full max-w-full object-contain"
        loading="lazy"
      />
    </div>
  );
}

/**
 * Рядок над вибраними знаками: що з ними не так і «шукати інші». Причина
 * необов'язкова, але Claude з нею шукає влучніше («темний», «лише напис»).
 */
export function HuntBar({
  jobId,
  count,
  input,
  onStarted,
  onClear,
}: {
  jobId: string | null;
  count: number;
  input: (note: string) => HuntStart;
  onStarted: () => void;
  onClear: () => void;
}) {
  const [note, setNote] = useState("");
  const start = useStartLogoHunt(jobId);
  if (count === 0) return null;

  const go = () =>
    start.mutate(input(note.trim()), {
      onSuccess: () => {
        setNote("");
        onStarted();
      },
    });

  // Липка: у наборі на сотню знаків вибирають угорі, а рядок стоїть під сіткою.
  return (
    <div className="sticky bottom-2 z-10 grid gap-1">
      <div className="bg-card flex flex-wrap items-center gap-2 rounded-md border p-2 shadow-lg">
        <span className="text-xs font-medium tabular-nums">вибрано {count}</span>
        <Input
          value={note}
          placeholder="що не так (необов'язково)"
          aria-label="що не так зі знаками"
          className="h-7 min-w-48 flex-1 text-xs"
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !start.isPending && go()}
        />
        <span className="flex items-center gap-1">
          <Button size="sm" disabled={start.isPending} onClick={go}>
            {start.isPending ? <LoaderIcon className="animate-spin" /> : <SearchIcon />}
            шукати інші
          </Button>
          <InfoTip>
            <p>
              Claude шукає в мережі інші варіанти знаків вибраних брендів: сайт бренду, Wikimedia Commons, svgl,
              Simple Icons. Сервер завантажує знайдене й показує тут — у бібліотеку нічого не йде, поки не виберете.
            </p>
            <p>Що показано й не взято, наступний пошук того самого бренду вже не принесе.</p>
          </InfoTip>
        </span>
        <Button variant="ghost" size="sm" title="зняти вибір" onClick={onClear}>
          <XIcon className="size-4" />
        </Button>
      </div>
      <ErrorNote error={start.error} />
    </div>
  );
}

/** Пошуки цієї задачі (чи сторінки бібліотеки — з файлами набору `set`) — від найдавнішого. */
export function LogoHunts({ jobId, set }: { jobId: string | null; set?: string }) {
  const { data } = useLogoHunts(jobId);
  const hunts = (data ?? []).filter((h) => set === undefined || h.items.some((i) => i.set === set));
  if (hunts.length === 0) return null;
  return (
    <div className="grid gap-2">
      {hunts.map((hunt) => (
        <HuntCard key={hunt.id} jobId={jobId} hunt={hunt} />
      ))}
    </div>
  );
}

/** Що зараз шукається — такі знаки не вибираються вдруге. */
export function useHuntingItems(jobId: string | null): LogoHuntItem[] {
  const { data } = useLogoHunts(jobId);
  return (data ?? []).filter((h) => h.status === "running").flatMap((h) => h.items);
}

/** Набір знаків брендів — те саме правило, що й на сервері (`AssetSetRules.isLogoSet`). */
export const isLogoSet = (set: { id: string; name: string; trigger: string }) =>
  set.id === "logos" || (set.trigger !== "always" && /лого|logo/i.test(set.name));

function HuntCard({ jobId, hunt }: { jobId: string | null; hunt: LogoHunt }) {
  const dismiss = useDismissLogoHunt(jobId);
  const brands = hunt.items.map((i) => i.brand).join(", ");

  if (hunt.status === "running") return <Running hunt={hunt} brands={brands} dismiss={dismiss} />;

  if (hunt.status === "failed") {
    return (
      <div className="bg-sunken grid gap-1 rounded-md border-l-2 border-l-warning p-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate font-medium">{brands}</span>
          <Badge variant="warning">пошук не вдався</Badge>
          <Button variant="ghost" size="sm" title="закрити" disabled={dismiss.isPending} onClick={() => dismiss.mutate(hunt.id)}>
            <XIcon className="size-3.5" />
          </Button>
        </div>
        {hunt.error && <span className="text-muted-foreground">{hunt.error}</span>}
      </div>
    );
  }

  return <Ready jobId={jobId} hunt={hunt} dismiss={dismiss} />;
}

function Running({
  hunt,
  brands,
  dismiss,
}: {
  hunt: LogoHunt;
  brands: string;
  dismiss: ReturnType<typeof useDismissLogoHunt>;
}) {
  const now = useNow(true);
  return (
    <div className="bg-sunken flex flex-wrap items-center gap-2 rounded-md border p-2 text-xs">
      <LoaderIcon className="text-primary size-4 animate-spin" />
      <span className="min-w-0 flex-1 truncate">
        Claude шукає: <span className="font-medium">{brands}</span>
      </span>
      {hunt.note && (
        <span className="text-muted-foreground max-w-60 truncate" title={hunt.note}>
          «{hunt.note}»
        </span>
      )}
      <span className="text-muted-foreground tabular-nums">{fmt.stopwatch(now - hunt.startedAt)}</span>
      <Button variant="ghost" size="sm" disabled={dismiss.isPending} onClick={() => dismiss.mutate(hunt.id)}>
        зупинити
      </Button>
    </div>
  );
}

/**
 * Знайдене: на кожен бренд — відкинутий знак і кандидати. Один клік вибирає
 * кандидата, другий знімає вибір; бренд без вибору лишається як був.
 */
function Ready({
  jobId,
  hunt,
  dismiss,
}: {
  jobId: string | null;
  hunt: LogoHunt;
  dismiss: ReturnType<typeof useDismissLogoHunt>;
}) {
  const [picks, setPicks] = useState<LogoHuntPicks>({});
  const [note, setNote] = useState(hunt.note);
  const apply = useApplyLogoHunt(jobId);
  useEffect(() => setPicks({}), [hunt.id]);

  const picked = Object.keys(picks).length;
  const searchable = hunt.items.some((item, i) => item.candidates.length === 0 || !picks[String(i)]);
  const busy = apply.isPending || dismiss.isPending;

  const toggle = (i: number, id: string) =>
    setPicks((p) => {
      const key = String(i);
      if (p[key] === id) {
        const { [key]: _gone, ...rest } = p;
        return rest;
      }
      return { ...p, [key]: id };
    });

  return (
    <div className="grid gap-3 rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium">Інші знаки</span>
        {hunt.note && (
          <span className="text-muted-foreground min-w-0 truncate" title={hunt.note}>
            «{hunt.note}»
          </span>
        )}
        <span className="text-muted-foreground ml-auto tabular-nums">вибрано {picked}</span>
      </div>

      {hunt.items.map((item, i) => (
        <ItemRow key={`${item.brand}-${i}`} item={item} pick={picks[String(i)]} onPick={(id) => toggle(i, id)} />
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={note}
          placeholder="що не так (для «шукати ще»)"
          aria-label="що не так зі знайденими"
          className="h-7 min-w-48 flex-1 text-xs"
          onChange={(e) => setNote(e.target.value)}
        />
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          title="жоден не підійшов — закрити, бібліотека лишається як була"
          onClick={() => dismiss.mutate(hunt.id)}
        >
          жоден не підійшов
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={busy || !searchable}
          title="вибране — замінити, решту — шукати знову"
          onClick={() => apply.mutate({ id: hunt.id, picks, again: true, note: note.trim() })}
        >
          <RefreshCwIcon />
          шукати ще
        </Button>
        <Button
          size="sm"
          disabled={busy || picked === 0}
          onClick={() => apply.mutate({ id: hunt.id, picks, again: false, note: note.trim() })}
        >
          {apply.isPending ? "замінюю…" : `замінити${picked ? ` (${picked})` : ""}`}
        </Button>
      </div>
      <ErrorNote error={apply.error ?? dismiss.error} />
    </div>
  );
}

function ItemRow({ item, pick, onPick }: { item: LogoHuntItem; pick: string | undefined; onPick: (id: string) => void }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-2 text-xs">
        <span className="font-medium">{item.brand}</span>
        {!item.file && <Badge variant="outline">не було</Badge>}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
        {item.path && (
          <div className="grid content-start gap-1" title={`${item.file} — зараз у бібліотеці`}>
            <Face path={item.path} alt={`${item.brand} — зараз`} className="opacity-40" />
            <span className="text-muted-foreground truncate text-xs">зараз</span>
          </div>
        )}
        {item.candidates.map((c) => (
          <CandidateTile key={c.id} brand={item.brand} candidate={c} chosen={pick === c.id} onPick={() => onPick(c.id)} />
        ))}
      </div>
      {item.candidates.length === 0 && (
        <Note className="text-xs">
          нічого нового{item.why && <span className="text-muted-foreground"> — {item.why}</span>}
        </Note>
      )}
    </div>
  );
}

function CandidateTile({
  brand,
  candidate,
  chosen,
  onPick,
}: {
  brand: string;
  candidate: LogoCandidate;
  chosen: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      className="group grid content-start gap-1 text-left"
      title={`${candidate.url}\n${fmt.size(candidate.bytes)}`}
      aria-pressed={chosen}
      onClick={onPick}
    >
      <div className="relative">
        <Face
          path={candidate.path}
          alt={`${brand} — ${candidate.note || candidate.name}`}
          className={cn("group-hover:border-primary/60 transition-colors", chosen && "border-primary ring-primary ring-2")}
        />
        {chosen && (
          <span className="bg-primary text-primary-foreground absolute top-1 right-1 grid size-5 place-items-center rounded-full">
            <CheckIcon className="size-3.5" />
          </span>
        )}
      </div>
      <span className={cn("truncate text-xs", chosen ? "font-medium" : "text-muted-foreground")}>
        {candidate.note || candidate.name}
      </span>
    </button>
  );
}
