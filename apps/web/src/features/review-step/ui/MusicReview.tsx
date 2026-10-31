import { useState } from "react";
import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  ActionPanel,
  AudioPlayer,
  Button,
  ErrorNote,
  Note,
  RadioGroup,
  RadioGroupItem,
  Stat,
  Stats,
} from "@/shared/ui";
import { useTracks } from "@/entities/catalog";
import { useApproveStep } from "@/entities/job";
import { artifactsOf, type MusicArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Підкладка: або вибір із того, що вже нагенеровано, або нова під довжину, або відео без музики.
 *
 * Це єдиний крок із паузою *до* роботи — без відповіді людини йому нічого
 * робити, тож стан `awaiting_input` тут не помилка, а нормальний хід.
 */
export function MusicReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<MusicArtifacts>(step);
  const needed = a.neededSec ?? job.state.voiceSec ?? 0;

  if (step.status === "awaiting_input") {
    return <TrackChoice jobId={job.id} neededSec={needed} pool={a.pool ?? []} />;
  }

  return (
    <div className="grid gap-3">
      {a.mode === "none" && <Note>без музики</Note>}
      {a.caption && <Note>{a.caption}</Note>}
      {a.durationSec && (
        <Stats>
          <Stat label="довжина">{Math.round(a.durationSec)} с</Stat>
        </Stats>
      )}
      {a.chosen && (
        <AudioPlayer
          src={fileUrl(a.chosen)}
          durationSec={a.durationSec ?? a.track?.durationSec ?? null}
        />
      )}
      <ContinueBar jobId={job.id} step={step} />
    </div>
  );
}

function TrackChoice({
  jobId,
  neededSec,
  pool,
}: {
  jobId: string;
  neededSec: number;
  /** Відібране у формі. Непорожнє тут означає, що ніщо з нього не підійшло. */
  pool: string[];
}) {
  // Вибір, який ще не відправили, нікого поза цим списком не стосується.
  const [picked, setPicked] = useState<string | null>(null);
  const { data: tracks = [] } = useTracks(neededSec);
  const approve = useApproveStep(jobId);

  const seconds = Math.round(neededSec);

  return (
    <ActionPanel>
      <Note>
        Потрібно перекрити <b className="text-foreground">{seconds} с</b> озвучки — підходящі
        підсвічені
      </Note>

      {pool.length > 0 && (
        <Note>Жоден із {pool.length} відібраних не перекриває озвучку — вони позначені</Note>
      )}

      <RadioGroup
        value={picked ?? ""}
        onValueChange={setPicked}
        className="max-h-96 gap-2 overflow-y-auto"
      >
        {tracks.map((track) => (
          <label
            key={track.path}
            className={cn(
              "bg-sunken flex flex-wrap items-center gap-3 rounded-md border p-2.5",
              track.fits ? "border-primary/40" : "opacity-60",
              pool.includes(track.path) && "ring-warning/40 ring-1",
            )}
          >
            <RadioGroupItem value={track.path} />
            <span className="text-muted-foreground w-12 shrink-0 font-mono text-xs tabular-nums">
              {track.durationSec ? `${Math.round(track.durationSec)} с` : "—"}
            </span>
            <span className="min-w-40 flex-1 truncate text-sm" title={track.caption ?? ""}>
              {track.name}
              {track.caption && (
                <span className="text-muted-foreground"> — {track.caption.slice(0, 60)}</span>
              )}
            </span>
            <AudioPlayer
              className="w-full sm:w-64"
              src={fileUrl(track.path)}
              durationSec={track.durationSec}
            />
          </label>
        ))}
      </RadioGroup>

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!picked || approve.isPending}
          onClick={() => approve.mutate({ step: "music", musicTrack: picked! })}
        >
          Взяти цей
        </Button>
        <Button
          variant="outline"
          disabled={approve.isPending}
          onClick={() => approve.mutate({ step: "music", musicMode: "random" })}
        >
          Випадковий підходящий
        </Button>
        <Button
          variant="outline"
          disabled={approve.isPending}
          onClick={() =>
            approve.mutate({ step: "music", musicMode: "generate", musicDurationSec: seconds })
          }
        >
          Згенерувати під {seconds} с
        </Button>
        <Button
          variant="outline"
          disabled={approve.isPending}
          onClick={() => approve.mutate({ step: "music", musicMode: "none" })}
        >
          Без музики
        </Button>
      </div>

      <ErrorNote error={approve.error} />
    </ActionPanel>
  );
}
