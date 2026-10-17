import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, RefreshCwIcon } from "lucide-react";
import type { Step, VoiceChunk } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { AudioPlayer, Badge, Button, ErrorNote, InfoTip, Label, Stat, Stats } from "@/shared/ui";
import { useRegenChunk, useVoiceChunks } from "@/entities/job";
import { artifactsOf, type VoiceArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Озвучка перед «далі»: склейка цілком і кожен чанк окремо.
 *
 * Шляхи до файлів сталі, а вміст переписує кожен прогін кроку — тож версія в
 * адресі береться з початку прогону. Інакше після нового дубля програвач грав
 * би старий звук із кешу браузера.
 */
export function VoiceReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<VoiceArtifacts>(step);
  const audio = a.mp3 ?? a.wav;
  const version = step.started_at ?? 0;

  return (
    <div className="grid gap-3">
      <Stats>
        <Stat label="тривалість">{fmt.clock(a.durationSec ?? 0)}</Stat>
        <Stat label="речень">{a.sentences}</Stat>
        <Stat label="слів">{a.words}</Stat>
        {(a.problems?.length ?? 0) > 0 && (
          <Stat label="зауваження QC">{a.problems!.join(", ")}</Stat>
        )}
      </Stats>

      {audio && (
        <AudioPlayer
          key={version}
          src={`${fileUrl(audio)}&v=${version}`}
          durationSec={a.durationSec ?? null}
        />
      )}

      <ChunkList jobId={jobId} step={step} version={version} />

      <ContinueBar jobId={jobId} step={step} />
    </div>
  );
}

/**
 * Чанки — розгорнуті, поки озвучка чекає «далі»: саме тоді їх слухають і
 * переробляють. Після «далі» новий дубль розійшовся б із музикою й сценами,
 * тож кнопки зникають, а список згортається.
 */
function ChunkList({ jobId, step, version }: { jobId: string; step: Step; version: number }) {
  const waiting = step.status === "waiting";
  const [open, setOpen] = useState(waiting);
  const chunks = useVoiceChunks(jobId, step.started_at);
  const regen = useRegenChunk(jobId);
  const list = chunks.data ?? [];

  if (chunks.isSuccess && list.length === 0) return null;

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="hover:text-foreground flex items-center gap-1"
          onClick={() => setOpen((was) => !was)}
        >
          {open ? <ChevronDownIcon className="size-3.5" /> : <ChevronRightIcon className="size-3.5" />}
          <Label asChild>
            <span>Чанки</span>
          </Label>
        </button>
        <InfoTip>
          <p>Кожен чанк — окремий прохід моделі; межі — місце чанка у склейці.</p>
          <p>
            «Новий дубль» генерує чанк наново з іншим seed і замінює старий. Решта лишається як є,
            склейка й таймінги слів перераховуються. Це кілька хвилин відеокарти, після чого озвучка
            знову чекає «далі».
          </p>
        </InfoTip>
        {list.length > 0 && (
          <span className="text-muted-foreground ml-auto text-xs tabular-nums">{list.length}</span>
        )}
      </div>

      {open && (
        <div className="grid gap-2">
          {list.map((c) => (
            <ChunkRow
              key={c.id}
              chunk={c}
              version={version}
              onRegen={waiting ? () => regen.mutate(c.id) : undefined}
              busy={regen.isPending}
            />
          ))}
          <ErrorNote error={chunks.error ?? regen.error} />
        </div>
      )}
    </div>
  );
}

function ChunkRow({
  chunk: c,
  version,
  onRegen,
  busy,
}: {
  chunk: VoiceChunk;
  version: number;
  /** Немає — дубль зараз не замовити. */
  onRegen?: () => void;
  busy: boolean;
}) {
  const [full, setFull] = useState(false);

  return (
    <div
      className={cn(
        "grid gap-1.5 rounded-md border px-3 py-2",
        c.problems.length > 0 && "border-l-warning border-l-2",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums">
          <span className="text-foreground">#{c.id}</span>
          <span>
            {fmt.clock(c.start)}–{fmt.clock(c.end)}
          </span>
          {c.similarity !== null && (
            <span title="схожість із еталоном голосу">sim {c.similarity.toFixed(3)}</span>
          )}
          {c.problems.map((p) => (
            <Badge key={p} variant="warning">
              {p}
            </Badge>
          ))}
        </div>
        <AudioPlayer
          key={version}
          className="min-w-48 flex-1"
          src={`${fileUrl(c.wav)}&v=${version}`}
          durationSec={c.end - c.start}
        />
        {onRegen && (
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" disabled={busy} onClick={onRegen}>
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
        {c.text}
      </button>
    </div>
  );
}
