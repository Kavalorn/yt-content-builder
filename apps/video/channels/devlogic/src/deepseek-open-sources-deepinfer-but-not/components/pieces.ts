import type { IconName } from "../../shared/Icons";
import type { BaySide } from "../../shared/ModuleBay";

/**
 * The three things the README lists as required for a complete inference
 * service and not included in the release. Every picture of "the full
 * service" in this film draws them in the same bay, with the same icon, so the
 * viewer learns the layout once in act 1 and reads it without help after.
 */
export const PIECES: { label: string; sub: string; icon: IconName; side: BaySide }[] = [
  { label: "KV cache system", sub: "keep · move · reuse", icon: "database", side: "left" },
  { label: "Prefill / decode split", sub: "separate pools", icon: "branch", side: "right" },
  { label: "Replica load balancing", sub: "prefill + decode", icon: "sliders", side: "bottom" },
];
