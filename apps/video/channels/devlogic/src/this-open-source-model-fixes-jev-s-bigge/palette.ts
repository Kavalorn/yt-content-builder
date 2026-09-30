import { C } from "../shared/theme";

/**
 * One hue per contender for the whole film, so no chart needs a legend twice.
 * Jeeves is the channel neon — it is the subject. Jev takes the warm corner
 * accent: it is the incumbent, not the villain, so never `danger`. Kev, the
 * project Jeeves grew out of, is a neutral gray. `danger` is kept for wrong
 * answers and for the one category Jeeves loses.
 */
export const M = {
  jeeves: C.neon,
  jev: C.qwen,
  kev: C.gray,
  /** The big reasoning model on standby behind the classifier. */
  big: C.minimax,
} as const;

/** The dev set the recording keeps coming back to: the shoe ticket's teams. */
export const TEAMS = ["billing", "returns", "shipping", "other"] as const;
