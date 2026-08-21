import { useState } from "react";
import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cx } from "@/shared/lib";
import { AudioPlayer, Button, ErrorNote, Note, Stat, Stats } from "@/shared/ui";
import { useTracks } from "@/entities/catalog";
import { useApproveStep } from "@/entities/job";
import { artifactsOf, type MusicArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Підкладка: або вибір із того, що вже нагенеровано, або нова під довжину.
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
    <>
      {a.caption && <Note>{a.caption}</Note>}
      {a.durationSec && (
        <Stats>
          <Stat label="довжина">{Math.round(a.durationSec)} с</Stat>
        </Stats>
      )}
      {a.chosen && (
        <AudioPlayer
          className="player"
          src={fileUrl(a.chosen)}
          durationSec={a.durationSec ?? a.track?.durationSec ?? null}
        />
      )}
      <ContinueBar jobId={job.id} step={step} />
    </>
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
    <div className="continue">
      <Note>
        Потрібно перекрити <b>{seconds} с</b> озвучки. Підходящі за довжиною підсвічені.
      </Note>

      {pool.length > 0 && (
        <Note>
          Жоден із {pool.length} відібраних наперед треків не перекриває озвучку — вони
          позначені в списку.
        </Note>
      )}

      <div className="tracks">
        {tracks.map((track) => (
          <label
            className={cx("track", track.fits && "fits", pool.includes(track.path) && "picked")}
            key={track.path}
          >
            <input
              type="radio"
              name="track"
              checked={picked === track.path}
              onChange={() => setPicked(track.path)}
            />
            <span className="track-len">
              {track.durationSec ? `${Math.round(track.durationSec)} с` : "—"}
            </span>
            <span className="track-name" title={track.caption ?? ""}>
              {track.name}
              {track.caption && <span className="note"> — {track.caption.slice(0, 60)}</span>}
            </span>
            <AudioPlayer src={fileUrl(track.path)} durationSec={track.durationSec} />
          </label>
        ))}
      </div>

      <div className="row">
        <Button
          disabled={!picked || approve.isPending}
          onClick={() => approve.mutate({ step: "music", musicTrack: picked! })}
        >
          Взяти цей
        </Button>
        <Button
          variant="ghost"
          disabled={approve.isPending}
          onClick={() => approve.mutate({ step: "music", musicMode: "random" })}
        >
          Випадковий підходящий
        </Button>
        <Button
          variant="ghost"
          disabled={approve.isPending}
          onClick={() =>
            approve.mutate({ step: "music", musicMode: "generate", musicDurationSec: seconds })
          }
        >
          Згенерувати під {seconds} с
        </Button>
      </div>

      <ErrorNote error={approve.error} />
    </div>
  );
}
