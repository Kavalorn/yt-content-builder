import { useEffect, useState } from "react";
import { api, type Job, type Step, type Track } from "./api";
import { Preview } from "./Preview";

/**
 * Панель під кроком: артефакти, а на паузі — те, чим її знімають.
 *
 * Пауз дві за змістом. `waiting` — крок відпрацював і показує результат перед тим,
 * як пустити пайплайн далі. `awaiting_input` — крок ще нічого не робив, бо без
 * відповіді людини не має що робити; зараз це тільки вибір музичного треку.
 */

type Props = {
  job: Job;
  step: Step;
  onAction: (body: Record<string, unknown>) => void;
  onRetry: () => void;
};

export function StepGate({ job, step, onAction, onRetry }: Props) {
  if (step.status === "pending" || step.status === "running") {
    return step.key === "voice" && step.status === "running" ? (
      <div className="muted small" style={{ marginTop: 6 }}>
        Це найдовший крок: близько чотирьох секунд генерації на кожну секунду звуку.
      </div>
    ) : null;
  }

  const a = step.artifacts;

  switch (step.key) {
    case "script":
      return <ScriptGate step={step} onAction={onAction} onRetry={onRetry} />;
    case "voice":
      return <VoiceGate step={step} onAction={onAction} />;
    case "music":
      return <MusicGate job={job} step={step} onAction={onAction} />;
    case "assets":
      return step.status === "waiting" ? (
        <Confirm onAction={onAction} step={step} note={`${String(a.voiceStatic ?? "")} · ${String(a.bedStatic ?? "")}`} />
      ) : null;
    case "scenes":
      return <ScenesGate job={job} step={step} onAction={onAction} />;
    case "render":
      return <RenderGate step={step} onAction={onAction} />;
    default:
      return null;
  }
}

function Confirm({
  step,
  onAction,
  note,
}: {
  step: Step;
  onAction: Props["onAction"];
  note?: string;
}) {
  if (step.status !== "waiting") return null;
  return (
    <div className="gate">
      {note && <div className="muted small" style={{ marginBottom: 8 }}>{note}</div>}
      <button onClick={() => onAction({ step: step.key })}>Продовжити</button>
    </div>
  );
}

function ScriptGate({
  step,
  onAction,
  onRetry,
}: {
  step: Step;
  onAction: Props["onAction"];
  onRetry: () => void;
}) {
  const a = step.artifacts as {
    scriptPath?: string;
    chars?: number;
    blocks?: number;
    chunks?: number;
    estimatedSec?: number;
    targetSec?: number;
    blockChars?: number[];
  };
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    if (!a.scriptPath) return;
    void api.fileText(a.scriptPath).then(setText).catch(() => setText(null));
  }, [a.scriptPath]);

  if (step.status !== "waiting" && step.status !== "done") return null;

  const off =
    a.estimatedSec && a.targetSec
      ? Math.round(((a.estimatedSec - a.targetSec) / a.targetSec) * 100)
      : 0;

  return (
    <div className={step.status === "waiting" ? "gate" : ""} style={{ marginTop: 10 }}>
      <div>
        <span className="stat">
          символів <b>{a.chars}</b>
        </span>
        <span className="stat">
          блоків <b>{a.blocks}</b>
        </span>
        <span className="stat">
          чанків <b>{a.chunks}</b>
        </span>
        <span className="stat">
          вийде <b>{Math.round((a.estimatedSec ?? 0) / 60)} хв</b>
          {off !== 0 && ` (${off > 0 ? "+" : ""}${off}%)`}
        </span>
      </div>

      {text && <pre className="script">{text}</pre>}

      {step.status === "waiting" && (
        <div className="row" style={{ marginTop: 10 }}>
          <button onClick={() => onAction({ step: "script" })}>
            Годиться, далі
          </button>
          <button className="ghost" onClick={onRetry}>
            Переписати
          </button>
          <span className="muted small">
            Файл можна правити руками — далі береться те, що на диску.
          </span>
        </div>
      )}
    </div>
  );
}

function VoiceGate({ step, onAction }: { step: Step; onAction: Props["onAction"] }) {
  const a = step.artifacts as {
    mp3?: string | null;
    wav?: string;
    durationSec?: number;
    sentences?: number;
    words?: number;
    problems?: number[];
    chunks?: { id: number; duration: number; similarity: number; problems: string[] }[];
  };
  if (step.status !== "waiting" && step.status !== "done") return null;

  return (
    <div className={step.status === "waiting" ? "gate" : ""} style={{ marginTop: 10 }}>
      <div>
        <span className="stat">
          тривалість <b>{Math.round((a.durationSec ?? 0) / 60)} хв</b>
        </span>
        <span className="stat">
          речень <b>{a.sentences}</b>
        </span>
        <span className="stat">
          слів <b>{a.words}</b>
        </span>
        {(a.problems?.length ?? 0) > 0 && (
          <span className="stat">
            зауваження QC <b>{a.problems!.join(", ")}</b>
          </span>
        )}
      </div>

      {(a.mp3 ?? a.wav) && (
        <audio
          controls
          preload="none"
          style={{ width: "100%", marginTop: 8 }}
          src={api.fileUrl((a.mp3 ?? a.wav)!)}
        />
      )}

      <Confirm step={step} onAction={onAction} />
    </div>
  );
}

function MusicGate({
  job,
  step,
  onAction,
}: {
  job: Job;
  step: Step;
  onAction: Props["onAction"];
}) {
  const a = step.artifacts as {
    mode?: string;
    neededSec?: number;
    chosen?: string;
    tracks?: Track[];
    caption?: string;
    durationSec?: number;
  };
  const [tracks, setTracks] = useState<Track[]>(a.tracks ?? []);
  const [chosen, setChosen] = useState<string | null>(null);
  const needed = a.neededSec ?? job.state.voiceSec ?? 0;

  useEffect(() => {
    if (step.status !== "awaiting_input") return;
    void api.tracks(needed).then(setTracks);
  }, [step.status, needed]);

  if (step.status === "awaiting_input") {
    return (
      <div className="gate">
        <div className="small">
          Потрібно перекрити <b>{Math.round(needed)} с</b> озвучки. Підходящі за
          довжиною підсвічені.
        </div>

        <div className="tracks">
          {tracks.map((track) => (
            <label className={`track${track.fits ? " fits" : ""}`} key={track.path}>
              <input
                type="radio"
                name="track"
                style={{ width: "auto" }}
                checked={chosen === track.path}
                onChange={() => setChosen(track.path)}
              />
              <span className="len">
                {track.durationSec ? `${Math.round(track.durationSec)} с` : "—"}
              </span>
              <span className="name" title={track.caption ?? ""}>
                {track.name}
                {track.caption && <span className="muted"> — {track.caption.slice(0, 60)}</span>}
              </span>
              <audio controls preload="none" src={api.fileUrl(track.path)} style={{ height: 28 }} />
            </label>
          ))}
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          <button
            disabled={!chosen}
            onClick={() => onAction({ step: "music", musicTrack: chosen })}
          >
            Взяти цей
          </button>
          <button
            className="ghost"
            onClick={() => onAction({ step: "music", musicMode: "random" })}
          >
            Випадковий підходящий
          </button>
          <button
            className="ghost"
            onClick={() =>
              onAction({
                step: "music",
                musicMode: "generate",
                musicDurationSec: Math.round(needed),
              })
            }
          >
            Згенерувати під {Math.round(needed)} с
          </button>
        </div>
      </div>
    );
  }

  if (step.status !== "waiting" && step.status !== "done") return null;

  return (
    <div className={step.status === "waiting" ? "gate" : ""} style={{ marginTop: 10 }}>
      {a.caption && <div className="muted small">{a.caption}</div>}
      {a.durationSec && (
        <span className="stat">
          довжина <b>{Math.round(a.durationSec)} с</b>
        </span>
      )}
      {a.chosen && (
        <audio
          controls
          preload="none"
          style={{ width: "100%", marginTop: 8 }}
          src={api.fileUrl(a.chosen)}
        />
      )}
      <Confirm step={step} onAction={onAction} />
    </div>
  );
}

function ScenesGate({
  job,
  step,
  onAction,
}: {
  job: Job;
  step: Step;
  onAction: Props["onAction"];
}) {
  const a = step.artifacts as {
    stills?: string[];
    acts?: { act: number; start: number; end: number }[];
    compositionId?: string;
  };
  if (step.status !== "waiting" && step.status !== "done") return null;

  const compositionId = a.compositionId ?? job.composition_id;

  return (
    <div className={step.status === "waiting" ? "gate" : ""} style={{ marginTop: 10 }}>
      <div>
        <span className="stat">
          актів <b>{a.acts?.length ?? 0}</b>
        </span>
      </div>

      {(a.stills?.length ?? 0) > 0 && (
        <div className="stills">
          {a.stills!.map((src) => (
            <img key={src} src={api.fileUrl(src)} alt="" loading="lazy" />
          ))}
        </div>
      )}

      {compositionId && <Preview compositionId={compositionId} slug={job.slug} />}

      <Confirm
        step={step}
        onAction={onAction}
        note="Кадри — по одному на акт, а перегляд вище показує все відео зі звуком. Рендер займе близько години, тож дивитись краще зараз."
      />
    </div>
  );
}

function RenderGate({ step, onAction }: { step: Step; onAction: Props["onAction"] }) {
  const a = step.artifacts as {
    path?: string;
    bytes?: number;
    frames?: number | null;
    elapsedSec?: number;
    fps?: number | null;
  };
  if (step.status !== "waiting" && step.status !== "done") return null;

  return (
    <div className={step.status === "waiting" ? "gate" : ""} style={{ marginTop: 10 }}>
      {a.path && (
        <>
          <div>
            <span className="stat">
              розмір <b>{Math.round((a.bytes ?? 0) / 1e6)} МБ</b>
            </span>
            {a.frames && (
              <span className="stat">
                кадрів <b>{a.frames}</b>
              </span>
            )}
            {a.fps && (
              <span className="stat">
                швидкість <b>{a.fps} к/с</b>
              </span>
            )}
            {a.elapsedSec && (
              <span className="stat">
                за <b>{Math.round(a.elapsedSec / 60)} хв</b>
              </span>
            )}
          </div>
          <video
            controls
            preload="none"
            style={{ width: "100%", marginTop: 8, borderRadius: 6 }}
            src={api.fileUrl(a.path)}
          />
          <div className="small muted" style={{ marginTop: 6 }}>
            {a.path}
          </div>
        </>
      )}
      <Confirm step={step} onAction={onAction} />
    </div>
  );
}
