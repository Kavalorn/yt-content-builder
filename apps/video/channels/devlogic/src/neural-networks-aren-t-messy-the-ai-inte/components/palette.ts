import { C } from "../../shared/theme";

/**
 * Colour logic for the whole film (see VIDEO.md): two labels, one shape.
 * Animals are amber, vehicles violet, and the thing a neuron actually tracks
 * (the V, the pose, the clean explanation) is the channel neon. Red only ever
 * marks the wrong verdict — the knot, "OR(cat, car)", "secret storage".
 */
export const K = {
  animal: C.qwen,
  vehicle: C.minimax,
  shape: C.neon,
  wrong: C.danger,
  dim: "#4A5560",
} as const;
