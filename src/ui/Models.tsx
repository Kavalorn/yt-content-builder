import { useEffect, useState } from "react";
import { api, type ProfilesPayload } from "./api";
import { currentEffort, currentModel, ModelChoice } from "./ModelChoice";

export function Models({ jobId }: { jobId: string }) {
  const [data, setData] = useState<ProfilesPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.profiles(jobId).then(setData).catch((e) => setError((e as Error).message));
  }, [jobId]);

  if (!data) return null;

  async function apply(next: { model: string; effort: string }) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.setProfile(jobId, { all: true, ...next });
      setData((prev) => (prev ? { ...prev, profiles: res.profiles } : prev));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="models">
      <ModelChoice
        payload={data}
        model={currentModel(data)}
        effort={currentEffort(data)}
        disabled={busy}
        onChange={(next) => void apply(next)}
      />
      {error && <div className="err">{error}</div>}
    </div>
  );
}
