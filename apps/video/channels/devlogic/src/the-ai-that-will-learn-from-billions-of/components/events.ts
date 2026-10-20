import type { EventParticle } from "../../shared/CollisionEvent";

/**
 * The handful of collisions this film keeps coming back to. They are fixed
 * rather than random so the event the viewer meets in the cold open is the
 * same one the close calls back to, and the answer key printed beside an
 * event is always the list that drew it.
 */

/** The cold open's event: busy enough to read as "a collision" at a glance. */
export const HERO: EventParticle[] = [
  { kind: "jet", angle: 205, energy: 0.95 },
  { kind: "jet", angle: 28, energy: 0.8 },
  { kind: "muon", angle: 300, curve: 0.9 },
  { kind: "electron", angle: 120, curve: -1.4, energy: 0.8 },
  { kind: "photon", angle: 75, energy: 0.7 },
  { kind: "hadron", angle: 160, curve: 1.8, energy: 0.5 },
  { kind: "hadron", angle: 255, curve: -2, energy: 0.4 },
  { kind: "neutral", angle: 340, energy: 0.6 },
];

/** A clean four-particle event for "you decide what flies out". */
export const SIMPLE: EventParticle[] = [
  { kind: "muon", angle: 315, curve: 0.8, energy: 0.35, label: "μ" },
  { kind: "electron", angle: 140, curve: -1.3, energy: 0.8, label: "e" },
  { kind: "photon", angle: 40, energy: 0.65, label: "γ" },
  { kind: "jet", angle: 220, energy: 0.9, label: "jet" },
];

/** The three shapes the model learns to read. */
export const MUON_ONLY: EventParticle[] = [
  { kind: "muon", angle: 330, curve: 0.7, energy: 0.3 },
  { kind: "hadron", angle: 150, curve: 2.2, energy: 0.25 },
];
export const JET_ONLY: EventParticle[] = [
  { kind: "jet", angle: 40, energy: 1 },
  { kind: "hadron", angle: 230, curve: -1.8, energy: 0.3 },
];
export const ODD_ONE: EventParticle[] = [
  { kind: "unknown", angle: 300, energy: 0.6 },
  { kind: "hadron", angle: 140, curve: 1.6, energy: 0.3 },
];
