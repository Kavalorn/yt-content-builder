import { useEffect, useState } from "react";
import {
  api,
  STEP_ORDER,
  STEP_TITLES,
  type MusicMode,
  type ProfilesPayload,
  type StepKey,
  type StepMode,
} from "./api";
import { currentEffort, currentModel, ModelChoice } from "./ModelChoice";

const DEFAULT_MODES: Record<StepKey, StepMode> = {
  script: "confirm",
  voice: "auto",
  music: "confirm",
  assets: "auto",
  scenes: "confirm",
  render: "auto",
};

export function NewJobForm({ onCreated }: { onCreated: (id: string) => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [minutes, setMinutes] = useState(20);
  const [voice, setVoice] = useState("daniil");
  const [voices, setVoices] = useState<string[]>([]);
  const [musicMode, setMusicMode] = useState<MusicMode>("pick");
  const [modes, setModes] = useState(DEFAULT_MODES);
  const [profiles, setProfiles] = useState<ProfilesPayload | null>(null);
  const [model, setModel] = useState("sonnet");
  const [effort, setEffort] = useState("medium");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api.voices().then((list) => {
      setVoices(list);
      if (list.length && !list.includes(voice)) setVoice(list[0]!);
    });
    void api
      .defaultProfiles()
      .then((p) => {
        setProfiles(p);
        setModel(currentModel(p));
        setEffort(currentEffort(p));
      })
      .catch(() => setProfiles(null));
  }, []);

  function overrides() {
    if (!profiles) return undefined;
    const out: Record<string, { model: string; effort: string }> = {};
    for (const key of Object.keys(profiles.profiles)) out[key] = { model, effort };
    return out;
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const detail = await api.create({
        title,
        description,
        targetSec: Math.round(minutes * 60),
        voice,
        musicMode,
        modes,
        profiles: overrides(),
      });
      setTitle("");
      setDescription("");
      onCreated(detail.job.id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>Нове відео</h2>

      <label>Назва</label>
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Best local TTS for storytelling"
      />

      <label>Опис — про що воно і який кут</label>
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Порівняння локальних моделей озвучки на довгих текстах: що ламається на сороковій хвилині і чому демо по десять секунд нічого не доводять."
      />

      <div className="row">
        <div style={{ flex: 1 }}>
          <label>Тривалість, хв</label>
          <input
            type="number"
            min={1}
            max={60}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label>Голос</label>
          <select value={voice} onChange={(e) => setVoice(e.target.value)}>
            {voices.length === 0 && <option value={voice}>{voice}</option>}
            {voices.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label>Музична підкладка</label>
      <select value={musicMode} onChange={(e) => setMusicMode(e.target.value as MusicMode)}>
        <option value="pick">обрати трек зі списку</option>
        <option value="random">випадковий, що підходить за довжиною</option>
        <option value="generate">згенерувати під довжину озвучки</option>
      </select>

      {profiles && (
        <ModelChoice
          payload={profiles}
          model={model}
          effort={effort}
          onChange={(next) => {
            setModel(next.model);
            setEffort(next.effort);
          }}
        />
      )}

      <div className="modes">
        <div className="muted small" style={{ marginBottom: 6 }}>
          Режим кроків
        </div>
        {STEP_ORDER.map((key) => (
          <div className="mode-row" key={key}>
            <span>{STEP_TITLES[key]}</span>
            <span className="toggle">
              <button
                type="button"
                className={modes[key] === "auto" ? "on" : ""}
                onClick={() => setModes({ ...modes, [key]: "auto" })}
              >
                авто
              </button>
              <button
                type="button"
                className={modes[key] === "confirm" ? "on" : ""}
                onClick={() => setModes({ ...modes, [key]: "confirm" })}
              >
                підтвердити
              </button>
            </span>
          </div>
        ))}
      </div>

      {error && <div className="err">{error}</div>}

      <button
        style={{ marginTop: 14, width: "100%" }}
        disabled={busy || title.trim().length === 0}
        onClick={submit}
      >
        {busy ? "створюю…" : "Створити"}
      </button>

      <div className="muted small" style={{ marginTop: 8 }}>
        Тільки озвучка двадцятихвилинного відео — близько 80 хвилин на відеокарті.
      </div>
    </div>
  );
}
