import type { ProfilesPayload } from "./api";

const MODELS = ["opus", "sonnet", "haiku"];

export function currentModel(payload: ProfilesPayload | null): string {
  return Object.values(payload?.profiles ?? {})[0]?.model ?? "sonnet";
}

export function currentEffort(payload: ProfilesPayload | null): string {
  return Object.values(payload?.profiles ?? {})[0]?.effort ?? "medium";
}

type Props = {
  payload: ProfilesPayload;
  model: string;
  effort: string;
  onChange: (next: { model: string; effort: string }) => void;
  disabled?: boolean;
};

export function ModelChoice({ payload, model, effort, onChange, disabled }: Props) {
  return (
    <div className="row">
      <div style={{ flex: 1 }}>
        <label>Модель</label>
        <select
          value={model}
          disabled={disabled}
          onChange={(e) => onChange({ model: e.target.value, effort })}
        >
          {[...new Set([model, ...MODELS])].map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div style={{ flex: 1 }}>
        <label>Глибина</label>
        <select
          value={effort}
          disabled={disabled}
          onChange={(e) => onChange({ model, effort: e.target.value })}
        >
          {payload.efforts.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
