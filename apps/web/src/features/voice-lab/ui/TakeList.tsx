import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, DownloadIcon, RefreshCwIcon } from "lucide-react";
import { fileUrl, type VoicePart, type VoiceTake } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { AudioPlayer, Badge, Button, Label } from "@/shared/ui";
import { takePrice } from "../model/pricing";

/** `fish-audio/s2.1-pro` → `s2.1-pro`: автор у підписі запису — зайве. */
export const shortModel = (id: string) => id.split("/").pop() ?? id;

/** Новий дубль частини запису: шлях запису й номер частини. */
type Redo = (take: string, part: number) => void;

/**
 * Записи пісочниці. Звучить рівно один — програвач сам зупиняє сусіда, — тож
 * порівнюють, клацаючи рядок за рядком. Під кожним — чим і за скільки
 * записано: моделі порівнюють і за ціною секунди, а не лише на слух.
 */
export function TakeList({
  takes,
  pending = 0,
  withModel = false,
  withText = true,
  text,
  onText,
  onRedo,
}: {
  takes: VoiceTake[];
  /** Дублі прогону, яких ще немає: видно, скількох чекати. */
  pending?: number;
  /** Підписувати модель — у списку із записами різних моделей. */
  withModel?: boolean;
  withText?: boolean;
  /** Поточний текст у полі — кнопка «Текст у поле» лише там, де він інший. */
  text?: string;
  onText?: (text: string) => void;
  /** Немає — новий дубль частини зараз не замовити: прогін іде. */
  onRedo?: Redo;
}) {
  return (
    <div className="grid gap-2">
      {takes.map((t) => (
        <TakeRow
          key={t.path}
          take={t}
          withModel={withModel}
          withText={withText}
          onText={onText && t.text.trim() !== text?.trim() ? () => onText(t.text) : undefined}
          onRedo={onRedo}
        />
      ))}
      {Array.from({ length: pending }, (_, i) => (
        <div
          key={`pending-${i}`}
          className="text-muted-foreground rounded-md border border-dashed px-3 py-2.5 text-xs"
        >
          записується
        </div>
      ))}
    </div>
  );
}

function TakeRow({
  take,
  withModel,
  withText,
  onText,
  onRedo,
}: {
  take: VoiceTake;
  withModel: boolean;
  withText: boolean;
  onText?: () => void;
  onRedo?: Redo;
}) {
  const src = fileUrl(take.path);
  const ext = take.path.split(".").pop() ?? "mp3";
  const price = takePrice(take);

  return (
    <div className="grid gap-1.5 rounded-md border px-3 py-2">
      <AudioPlayer src={src} durationSec={take.durationSec} />
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums">
        {withModel && <span className="text-foreground">{shortModel(take.model)}</span>}
        <span title={take.clone ? "клон еталонного голосу каналу" : undefined}>
          {take.clone ? `клон ${take.clone}` : (take.voice ?? "типовий голос")}
        </span>
        {take.speed !== undefined && <span>×{take.speed}</span>}
        {take.durationSec !== null && <span>{take.durationSec.toFixed(1)} с</span>}
        {price && (
          <span title={take.cost === null ? "оцінка за каталогом" : take.provider}>{price}</span>
        )}
        {take.problems?.length ? (
          <Badge variant="warning" title={take.problems.join("\n")}>
            QC {take.problems.length}
          </Badge>
        ) : null}
        <span>{fmt.stamp(take.createdAt)}</span>
        <div className="ml-auto flex items-center gap-1">
          {onText && (
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={onText}>
              Текст у поле
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" asChild title="завантажити">
            <a href={src} download={`${shortModel(take.model)}-${take.createdAt}.${ext}`}>
              <DownloadIcon className="size-3.5" />
            </a>
          </Button>
        </div>
      </div>
      {withText && (
        <p className="text-muted-foreground line-clamp-2 text-xs" title={take.text}>
          {take.text}
        </p>
      )}
      {take.parts?.length ? (
        <PartList parts={take.parts} onRedo={onRedo ? (part) => onRedo(take.path, part) : undefined} />
      ) : null}
    </div>
  );
}

/**
 * Частини запису — згорнуті: їх розгортають, коли щось чути не так. Частину
 * з зауваженнями видно одразу — лічильник у заголовку.
 */
function PartList({ parts, onRedo }: { parts: VoicePart[]; onRedo?: (part: number) => void }) {
  const [open, setOpen] = useState(false);
  const flagged = parts.filter((p) => p.problems.length).length;

  return (
    <div className="grid gap-1.5">
      <button
        type="button"
        className="hover:text-foreground flex w-fit items-center gap-1"
        onClick={() => setOpen((was) => !was)}
      >
        {open ? <ChevronDownIcon className="size-3.5" /> : <ChevronRightIcon className="size-3.5" />}
        <Label asChild>
          <span>Частини</span>
        </Label>
        <span className="text-muted-foreground text-xs tabular-nums">{parts.length}</span>
        {flagged > 0 && <Badge variant="warning">із зауваженнями {flagged}</Badge>}
      </button>
      {open && (
        <div className="grid gap-2">
          {parts.map((p) => (
            <PartRow key={p.index} part={p} onRedo={onRedo ? () => onRedo(p.index) : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}

function PartRow({ part: p, onRedo }: { part: VoicePart; onRedo?: () => void }) {
  const [full, setFull] = useState(false);

  return (
    <div className={cn("grid gap-1.5 rounded-md border px-3 py-2", p.problems.length > 0 && "border-l-warning border-l-2")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums">
          <span className="text-foreground">#{p.index}</span>
          <span>
            {fmt.clock(p.start)}–{fmt.clock(p.end)}
          </span>
          <span title="тривалість проти очікуваної за темпом">×{p.ratio.toFixed(2)}</span>
          {p.attempts > 1 && <span title="скільки разів частину записували через брак">спроб {p.attempts}</span>}
          {(p.pieces ?? 1) > 1 && (
            <span title="модель не встигала озвучити частину одним запитом — склеєна з коротших">
              запитів {p.pieces}
            </span>
          )}
          {p.problems.map((problem) => (
            <Badge key={problem} variant="warning">
              {problem}
            </Badge>
          ))}
        </div>
        {/* Новий дубль пише той самий файл — версія в адресі, щоб не грав старий звук із кешу. */}
        <AudioPlayer
          key={p.createdAt}
          className="min-w-48 flex-1"
          src={`${fileUrl(p.path)}&v=${p.createdAt}`}
          durationSec={p.end - p.start}
        />
        {onRedo && (
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={onRedo}>
            <RefreshCwIcon className="size-3.5" />
            Новий дубль
          </Button>
        )}
      </div>
      <button
        type="button"
        className={cn("text-muted-foreground text-left text-xs", !full && "line-clamp-2")}
        onClick={() => setFull((was) => !was)}
      >
        {p.text}
      </button>
    </div>
  );
}
