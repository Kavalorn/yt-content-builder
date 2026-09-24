import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon, XIcon } from "lucide-react";
import { fileUrl } from "@/shared/api";
import type { Track } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { AudioPlayer, Badge, Button, Checkbox, ErrorNote, InfoTip, Input, Note } from "@/shared/ui";
import { TrackLonger } from "@/features/generate-track";
import {
  useBench,
  useDeleteTrack,
  useRenameTrack,
  useSaveTrackPool,
  useTrackPool,
  useTracks,
} from "@/entities/catalog";

/**
 * Каталог підкладок: що є, що з цього беруть автоматично, що зайве.
 *
 * Позначені треки — це пул автовибору. Він спільний на все господарство й
 * лежить на сервері, а не в чернетці форми: бібліотека одна, і відповідь на
 * питання «що ставити під відео» не має залежати від того, з якої вкладки
 * задачу створили. Кожна нова задача знімає з пулу копію на старті — уже
 * створеній зміна тут нічого не переставляє.
 *
 * Придатність за довжиною тут не показується навмисно: вона відома лише під
 * конкретну озвучку, а крок і так перевіряє її вдруге, коли голос уже склеєно.
 */

/** Трек із його місцем у сім'ї: відступ і те, з чого його добудовано. */
type Placed = { track: Track; depth: number; parent: Track | null };

/**
 * Порядок списку — сім'ями, а не суцільним рядом за довжиною.
 *
 * Добудований трек інакше губиться: за довжиною він опиняється вгорі списку, а
 * хвилинний оригінал — у самому хвості, і що з чого зроблено, пам'ятає лише
 * той, хто натискав кнопку. Тут продовження стоїть одразу під своєю затравкою,
 * з відступом, а сім'ї між собою впорядковані за найдовшим у кожній: шукають у
 * бібліотеці все одно довгий трек.
 */
function arrange(tracks: Track[]): Placed[] {
  const key = (t: Track) => t.path.toLowerCase();
  const byPath = new Map(tracks.map((t) => [key(t), t]));

  const kids = new Map<string, Track[]>();
  const roots: Track[] = [];

  for (const track of tracks) {
    // Затравки може вже не бути в каталозі — тоді трек сам собі корінь, але
    // звідки він узявся, рядок усе одно скаже.
    const parent = track.extendedFrom ? byPath.get(track.extendedFrom.toLowerCase()) : undefined;
    if (!parent || parent === track) roots.push(track);
    else kids.set(key(parent), [...(kids.get(key(parent)) ?? []), track]);
  }

  // Усередині сім'ї — за зростанням: 1:00 → 1:45 → 20:00, як воно й росло.
  const childrenOf = (t: Track) =>
    [...(kids.get(key(t)) ?? [])].sort((a, b) => (a.durationSec ?? 0) - (b.durationSec ?? 0));

  const longest = (t: Track, deep = 0): number =>
    deep > 8
      ? (t.durationSec ?? 0)
      : childrenOf(t).reduce(
          (max, kid) => Math.max(max, longest(kid, deep + 1)),
          t.durationSec ?? 0,
        );

  const out: Placed[] = [];
  const seen = new Set<string>();

  const walk = (track: Track, depth: number, parent: Track | null) => {
    if (seen.has(key(track))) return;
    seen.add(key(track));
    out.push({ track, depth, parent });
    // Глибше другого рівня не відступаємо: ланцюг із чотирьох добудов інакше
    // з'їхав би за край колонки, а показати він має спорідненість, не глибину.
    for (const kid of childrenOf(track)) walk(kid, Math.min(depth + 1, 2), track);
  };

  for (const root of [...roots].sort((a, b) => longest(b) - longest(a))) walk(root, 0, null);
  // Кільце в сайдкарах лишило б треки поза списком — краще без сім'ї, ніж ніде.
  for (const track of tracks) walk(track, 0, null);

  return out;
}

export function TrackLibrary() {
  const { data: tracks = [], isLoading } = useTracks(0);
  const { data: pool = [] } = useTrackPool();
  const { data: bench } = useBench();
  const save = useSaveTrackPool();

  const picked = new Set(pool);
  const toggle = (path: string) =>
    save.mutate(picked.has(path) ? pool.filter((p) => p !== path) : [...pool, path]);

  if (isLoading) return <Note>читаю каталог…</Note>;
  if (tracks.length === 0) {
    return <Note>у каталозі порожньо — згенеруйте перший трек ліворуч.</Note>;
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Note className="flex items-center gap-1">
          {pool.length === 0 ? "Нічого не відібрано" : `Відібрано для автовибору: ${pool.length}`}
          <InfoTip>
            {pool.length === 0
              ? "Без відібраних крок «Музика» щоразу спинятиметься й питатиме."
              : pool.length === 1
                ? "Нові задачі підуть із цим треком без запитань."
                : "Крок сам візьме той, що перекриє озвучку."}
          </InfoTip>
        </Note>
        {pool.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => save.mutate([])}>
            Зняти всі
          </Button>
        )}
      </div>

      <ErrorNote error={save.error} />

      <div className="grid gap-2">
        {arrange(tracks).map(({ track, depth, parent }) => (
          <TrackRow
            key={track.path}
            track={track}
            depth={depth}
            parent={parent}
            // Щойно зроблений трек — той, який зараз шукають очима.
            fresh={bench?.result?.path === track.path}
            picked={picked.has(track.path)}
            onToggle={() => toggle(track.path)}
          />
        ))}
      </div>
    </div>
  );
}

/** `…\outputs\bed-4m.wav` → «bed-4m»: затравки, якої вже немає в каталозі. */
const nameOf = (file: string) => file.split(/[\\/]/).pop()?.replace(/\.wav$/i, "") ?? file;

function TrackRow({
  track,
  depth,
  parent,
  fresh,
  picked,
  onToggle,
}: {
  track: Track;
  depth: number;
  parent: Track | null;
  fresh: boolean;
  picked: boolean;
  onToggle: () => void;
}) {
  // Усі три режими рядка — перейменування, добудова й підтвердження видалення —
  // стосуються рівно цього треку, тож і стан їхній місцевий.
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [extending, setExtending] = useState(false);

  const rename = useRenameTrack();
  const remove = useDeleteTrack();

  const busy = rename.isPending || remove.isPending;
  const locked = (track.activeUse ?? 0) > 0;

  const commit = () => {
    const name = (editing ?? "").trim();
    if (!name || name === track.name) return setEditing(null);
    rename.mutate({ path: track.path, name }, { onSuccess: () => setEditing(null) });
  };

  return (
    <div
      className={cn(
        // Сітка, а не перенос рядків: інакше кнопки праворуч зістрибують під
        // назву на кожній другій ширині колонки, і список перестає бути списком.
        "bg-sunken grid grid-cols-[auto_3.25rem_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 rounded-lg border p-2.5",
        picked && "border-primary/50 bg-primary/5",
        fresh && "ring-primary/40 ring-2",
        depth > 0 && "border-l-success border-l-2",
      )}
      style={depth > 0 ? { marginLeft: depth * 14 } : undefined}
    >
      <Checkbox
        checked={picked}
        onCheckedChange={onToggle}
        title={picked ? "у автовиборі" : "додати в автовибір"}
        aria-label="у автовиборі"
      />

      <span className="text-muted-foreground font-mono text-xs tabular-nums">
        {track.durationSec ? fmt.clock(track.durationSec) : "—"}
      </span>

      {editing === null ? (
        <button
          className="hover:text-primary min-w-0 truncate text-left text-sm"
          onClick={() => setEditing(track.name)}
          title="перейменувати"
        >
          {track.name}
        </button>
      ) : (
        <span className="flex min-w-0 items-center gap-1.5">
          <Input
            autoFocus
            className="h-8"
            value={editing}
            disabled={busy}
            onChange={(e) => setEditing(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setEditing(null);
            }}
          />
          <Button size="sm" disabled={busy} onClick={commit}>
            ок
          </Button>
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => setEditing(null)}>
            ні
          </Button>
        </span>
      )}

      <span className="flex items-center gap-1.5">
        {fresh && <Badge>щойно</Badge>}
        {(track.usedBy ?? 0) > 0 && (
          <Badge variant="outline" title="задач із цим треком">
            {track.usedBy}×
          </Badge>
        )}
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          title="зробити таку саму, але потрібної довжини"
          onClick={() => setExtending(!extending)}
        >
          {extending ? "не подовжувати" : "подовжити"}
        </Button>

        {confirming ? (
          <>
            <Button
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => remove.mutate(track.path, { onSuccess: () => setConfirming(false) })}
            >
              стерти
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              ні
            </Button>
          </>
        ) : (
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={busy || locked}
            title={locked ? "трек зайнятий задачею, що в роботі" : "видалити з диска"}
            onClick={() => setConfirming(true)}
          >
            <XIcon />
          </Button>
        )}
      </span>

      {track.extendedFrom && (
        <span className="text-muted-foreground col-span-full text-xs" title={track.extendedFrom}>
          довша версія{" "}
          <b className="text-foreground">{parent?.name ?? nameOf(track.extendedFrom)}</b>
          {parent?.durationSec && track.durationSec
            ? ` · ${fmt.clock(parent.durationSec)} → ${fmt.clock(track.durationSec)}`
            : ""}
          {!parent && " — того треку вже немає в каталозі"}
        </span>
      )}

      <AudioPlayer
        className="col-span-full"
        src={fileUrl(track.path)}
        durationSec={track.durationSec}
      />

      {track.caption && <Caption text={track.caption} />}

      {extending && (
        <div className="col-span-full">
          <TrackLonger track={track} onClose={() => setExtending(false)} />
        </div>
      )}

      {confirming && (
        <Note className="text-destructive col-span-full">
          Файл зникне з диска
          {(track.usedBy ?? 0) > 0 && ` · у задачах (${track.usedBy}) лишиться битий шлях`}
        </Note>
      )}

      {(rename.error || remove.error) && (
        <div className="col-span-full">
          <ErrorNote error={rename.error ?? remove.error} />
        </div>
      )}
    </div>
  );
}

/**
 * Опис треку — рядком під плеєром.
 *
 * ACE-Step пише в сайдкар усе, чим його просили: інструменти, темп, настрій,
 * інколи на три речення. У рядку списку це витісняло назву, тож типово видно
 * рівно один рядок, а розгортається він лише коли є що розгортати — чи
 * поміщається текст, питаємо в самої верстки, а не вгадуємо за довжиною.
 */
function Caption({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [clipped, setClipped] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;

    const measure = () => setClipped(el.scrollWidth > el.clientWidth + 1);
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, open]);

  return (
    <div className="col-span-full flex items-start gap-1">
      <span
        ref={ref}
        className={cn(
          "text-muted-foreground min-w-0 flex-1 text-xs",
          open ? "whitespace-pre-wrap" : "truncate",
        )}
      >
        {text}
      </span>
      {(clipped || open) && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setOpen(!open)}
          title={open ? "згорнути" : "розгорнути"}
        >
          <ChevronDownIcon className={cn("transition-transform", open && "rotate-180")} />
        </Button>
      )}
    </div>
  );
}
