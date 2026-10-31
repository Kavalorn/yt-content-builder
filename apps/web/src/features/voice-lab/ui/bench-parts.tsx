import type { ReactNode } from "react";
import { LocalVoice, type VoiceLab } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Button, InfoTip, Note, Progress, Segmented } from "@/shared/ui";
import { useVoiceTakes } from "@/entities/speech";
import { usd } from "../model/pricing";
import { TakeList } from "./TakeList";

/** Які записи показувати: цієї моделі, усіх моделей на поточному тексті чи всі. */
export type Scope = "model" | "text" | "all";
const SCOPES = [
  { value: "model", label: "ця модель" },
  { value: "text", label: "цей текст" },
  { value: "all", label: "усі" },
] as const satisfies readonly { value: Scope; label: string }[];

/** Підпис моделі прогону, що йде не на вибраній: локальна в каталозі не значиться. */
export const runLabel = (model: string | null, name?: string) =>
  model === LocalVoice.model ? "Qwen3-TTS локально" : (name ?? model);

export function RunState({
  lab,
  now,
  other,
  stopping,
  onCancel,
}: {
  lab: VoiceLab;
  now: number;
  /** Прогін іде на іншій моделі — яка саме. */
  other: string | null;
  stopping: boolean;
  onCancel: () => void;
}) {
  const p = lab.progress;
  const share = p && p.total > 0 ? Math.min(1, p.done / p.total) : 0;
  const since = lab.startedAt ? now - lab.startedAt : 0;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-sm">
          {other ? `озвучує ${other} · ` : ""}
          {p ? `${p.done} із ${p.total} · ${p.message ?? "записую"}` : "записую"}
        </b>
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          {lab.spent > 0 ? `$${usd(lab.spent)} · ` : ""}
          {fmt.stopwatch(since)}
        </span>
      </div>
      <Progress value={Math.round(share * 100)} />
      <Button variant="outline" className="w-full" disabled={stopping} onClick={onCancel}>
        Зупинити
      </Button>
    </div>
  );
}

export function Section({
  title,
  meta,
  info,
  aside,
  children,
}: {
  title: string;
  meta?: string;
  info?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-1 text-sm font-medium">
        {title}
        {meta && <span className="text-muted-foreground text-xs font-normal tabular-nums">· {meta}</span>}
        {info && <InfoTip>{info}</InfoTip>}
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      {children}
    </div>
  );
}

/** «Цей прогін» і «Записи» вибраної моделі — однаково для хмарних і локальної. */
export function TakesPanel({
  model,
  lab,
  scope,
  setScope,
  text,
  onText,
  onRedo,
}: {
  model: string;
  lab: VoiceLab | undefined;
  scope: Scope;
  setScope: (v: Scope) => void;
  /** Поточний текст у полі — для «цей текст». */
  text: string;
  onText: (text: string) => void;
  onRedo?: (take: string, part: number) => void;
}) {
  const { data: gallery = [] } = useVoiceTakes(scope === "model" ? model : null);
  const mine = lab?.model === model;
  const runTakes = mine ? (lab?.takes ?? []) : [];
  const pending = mine && lab?.running ? Math.max(0, lab.count - lab.takes.length) : 0;
  const saved = gallery.filter(
    (t) => !runTakes.some((r) => r.path === t.path) && (scope !== "text" || t.text.trim() === text.trim()),
  );

  return (
    <>
      {(runTakes.length > 0 || pending > 0) && (
        <Section title="Цей прогін">
          <TakeList takes={runTakes} pending={pending} withText={false} onRedo={onRedo} />
        </Section>
      )}

      <Section
        title="Записи"
        meta={saved.length ? String(saved.length) : undefined}
        info="Усе, що озвучували в цій пісочниці. «Цей текст» — записи всіх моделей на поточному тексті, і локальної теж: так їх і порівнюють. Файли — в output/openrouter/ даних озвучки, локальні — в output/lab/."
        aside={<Segmented<Scope> value={scope} options={SCOPES} onChange={setScope} />}
      >
        {saved.length ? (
          <TakeList takes={saved} withModel={scope !== "model"} text={text} onText={onText} onRedo={onRedo} />
        ) : (
          <Note className="text-xs">
            {scope === "model"
              ? "Ця модель тут ще не звучала"
              : scope === "text"
                ? "Цей текст ще не озвучували"
                : "Порожньо"}
          </Note>
        )}
      </Section>
    </>
  );
}
