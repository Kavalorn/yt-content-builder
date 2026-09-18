import type { RailStage } from "../../shared/StageRail";

/**
 * The six lifecycle stages, defined once.
 *
 * They are named in act 3, pointed at again in act 12 (one migration per
 * stage) and walked out of order in act 15 (the adoption sequence). Those three
 * appearances only read as the *same object* if the six names sit in the same
 * six places every time, which is exactly what a shared array buys and what a
 * hand-written list in each scene would have quietly broken by act 12.
 */
export const STAGES: RailStage[] = [
  { label: "Data", sub: "rows, schema, snapshot" },
  { label: "Experiments", sub: "every run, in and out" },
  { label: "Registry", sub: "candidate, staging, live" },
  { label: "Pipelines", sub: "raw data to candidate" },
  { label: "Serving", sub: "answers under load" },
  { label: "Monitoring", sub: "drift, latency, cost" },
];

/** Short forms, for rows where the captions would not fit. */
export const STAGES_SHORT: RailStage[] = STAGES.map((s) => ({ label: s.label }));

/**
 * The order act 15 tells you to adopt them in — tracker, orchestration,
 * registry, deployment, monitoring — with data versioning left unranked
 * because the narration never gives it a slot in that sentence.
 */
export const ADOPTION_ORDER: (number | null)[] = [null, 1, 3, 2, 4, 5];
