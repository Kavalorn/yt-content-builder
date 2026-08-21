import { useState } from "react";
import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cx } from "@/shared/lib";
import { Button, ErrorNote, Note, Stat, Stats } from "@/shared/ui";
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
    return <TrackChoice jobId={job.id} neededSec={needed} />;
  }

  return (
    <>
      {a.caption && <Note>{a.caption}</Note>}
      {a.durationSec && (
        <Stats>
          <Stat label="довжина">{Math.round(a.durationSec)} с</Stat>
        </Stats>
      )}
      {a.chosen && <audio controls preload="none" className="player" src={fileUrl(a.chosen)} />}
      <ContinueBar jobId={job.id} step={step} />
    </>
  );
}

function TrackChoice({ jobId, neededSec }: { jobId: string; neededSec: number }) {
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

      <div className="tracks">
        {tracks.map((track) => (
          <label className={cx("track", track.fits && "fits")} key={track.path}>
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
            <audio controls preload="none" src={fileUrl(track.path)} />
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
