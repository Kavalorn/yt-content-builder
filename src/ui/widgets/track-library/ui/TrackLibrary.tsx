import { useEffect, useRef, useState } from "react";
import { fileUrl } from "@/shared/api";
import type { Track } from "@/shared/api";
import { cx, fmt } from "@/shared/lib";
import { AudioPlayer, Button, ErrorNote, Note, TextInput } from "@/shared/ui";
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
      ? t.durationSec ?? 0
      : childrenOf(t).reduce((max, kid) => Math.max(max, longest(kid, deep + 1)), t.durationSec ?? 0);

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
    <>
      <div className="pool-summary">
        <Note>
          {pool.length === 0
            ? "Жодного треку не відібрано — крок «музика» щоразу спинятиметься й питатиме."
            : pool.length === 1
              ? "Відібрано один трек: нові задачі підуть із ним без запитань."
              : `Відібрано ${pool.length} — крок сам візьме той, що перекриє озвучку.`}
        </Note>
        {pool.length > 0 && (
          <Button variant="quiet" size="sm" onClick={() => save.mutate([])}>
            Зняти всі
          </Button>
        )}
      </div>

      <ErrorNote error={save.error} />

      <div className="library">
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
    </>
  );
}

/** `…\outputs\bed-4m.wav` → «bed-4m»: затравки, якої вже немає в каталозі. */
const nameOf = (file: string) =>
  file.split(/[\\/]/).pop()?.replace(/\.wav$/i, "") ?? file;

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
      className={cx("lib-row", picked && "picked", fresh && "fresh", depth > 0 && "derived")}
      style={depth > 0 ? { marginLeft: depth * 14 } : undefined}
    >
      <label className="lib-pick" title={picked ? "у автовиборі" : "додати в автовибір"}>
        <input type="checkbox" checked={picked} onChange={onToggle} />
      </label>

      <span className="track-len">
        {track.durationSec ? fmt.clock(track.durationSec) : "—"}
      </span>

      {editing === null ? (
        <button className="lib-name" onClick={() => setEditing(track.name)} title="перейменувати">
          {track.name}
        </button>
      ) : (
        <span className="lib-rename">
          <TextInput
            autoFocus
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
          <Button variant="quiet" size="sm" disabled={busy} onClick={() => setEditing(null)}>
            ні
          </Button>
        </span>
      )}

      <span className="lib-actions">
        {fresh && <span className="lib-fresh">щойно</span>}
        {(track.usedBy ?? 0) > 0 && (
          <span className="lib-used" title="задач із цим треком">
            {track.usedBy}×
          </span>
        )}
        <Button
          variant="quiet"
          size="sm"
          disabled={busy}
          title="зробити таку саму, але потрібної довжини"
          onClick={() => setExtending(!extending)}
        >
          {extending ? "не подовжувати" : "подовжити"}
        </Button>
      </span>

      <span className={cx("lib-kill", confirming && "confirming")}>
        {confirming ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => remove.mutate(track.path, { onSuccess: () => setConfirming(false) })}
            >
              стерти
            </Button>
            <Button variant="quiet" size="sm" onClick={() => setConfirming(false)}>
              ні
            </Button>
          </>
        ) : (
          <Button
            variant="quiet"
            size="sm"
            disabled={busy || locked}
            title={locked ? "трек зайнятий задачею, що в роботі" : "видалити з диска"}
            onClick={() => setConfirming(true)}
          >
            <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden>
              <path
                d="M3 3 9 9 M9 3 3 9"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </Button>
        )}
      </span>

      {track.extendedFrom && (
        <span className="lib-origin" title={track.extendedFrom}>
          довша версія <b>{parent?.name ?? nameOf(track.extendedFrom)}</b>
          {parent?.durationSec && track.durationSec
            ? ` · ${fmt.clock(parent.durationSec)} → ${fmt.clock(track.durationSec)}`
            : ""}
          {!parent && " — того треку вже немає в каталозі"}
        </span>
      )}

      <AudioPlayer
        className="lib-audio"
        src={fileUrl(track.path)}
        durationSec={track.durationSec}
      />

      {track.caption && <Caption text={track.caption} />}

      {extending && <TrackLonger track={track} onClose={() => setExtending(false)} />}

      {confirming && (
        <Note className="lib-warn">
          Файл зникне з диска.
          {(track.usedBy ?? 0) > 0 &&
            ` На нього посилаються ${track.usedBy} задач — у них лишиться битий шлях.`}
        </Note>
      )}

      <ErrorNote error={rename.error ?? remove.error} />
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
    <div className="lib-caption">
      <span ref={ref} className={cx("lib-caption-text", open && "open")}>
        {text}
      </span>
      {(clipped || open) && (
        <button
          className={cx("lib-caption-toggle", open && "open")}
          onClick={() => setOpen(!open)}
          title={open ? "згорнути" : "розгорнути"}
        >
          <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden>
            <path
              d="M3.5 5.5 7 9 10.5 5.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
