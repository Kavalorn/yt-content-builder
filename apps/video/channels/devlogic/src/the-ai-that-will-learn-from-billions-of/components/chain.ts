import type { MergeEnd, MergeStage } from "../../shared/SpecialistMerge";

/**
 * The reconstruction chain as it is drawn in acts 2 and 5. The source gives no
 * stage count, so these are the textbook steps of collider reconstruction —
 * representative, not CERN's own list — and the row never claims more than
 * "a chain of specialists".
 */
export const STAGES: MergeStage[] = [
  { label: "hit finding", icon: "target" },
  { label: "tracking", icon: "branch" },
  { label: "clustering", icon: "layers" },
  { label: "vertexing", icon: "sparkle" },
  { label: "particle ID", icon: "fingerprint" },
];
export const RAW: MergeEnd = { label: "raw signals", icon: "chart" };
export const PARTICLES: MergeEnd = { label: "particles", sub: "& objects", icon: "sparkle" };
export const LPM: MergeEnd = { label: "Large Physics Model", sub: "raw signals → particles", icon: "cpu" };
