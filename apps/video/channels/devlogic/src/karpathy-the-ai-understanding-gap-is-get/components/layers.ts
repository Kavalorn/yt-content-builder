import type { FunnelBand } from "../../shared/Funnel";
import { C, mixHex } from "../../shared/theme";

/**
 * The four layers of Karpathy's funnel, top to bottom. Depth is brightness:
 * the deeper the layer, the closer its colour is to the channel neon, so the
 * same ramp reads the same way in every scene that draws a layer.
 */
export const LAYER_COLORS = [
  mixHex(C.panel, C.gray, 0.5),
  mixHex(C.gray, C.teal, 0.55),
  C.teal,
  C.neon,
] as const;

export const LAYERS: FunnelBand[] = [
  { value: "6B", label: "barely touched it", sub: "≈ 75% OF THE WORLD" },
  { value: "1–2B", label: "free chatbots", sub: "≈ 20% · NOW AND THEN" },
  { value: "20M", label: "math & code, at work", sub: "≈ 1 IN 500" },
  { value: "5,000", label: "inside the labs", sub: "< 1 IN A MILLION" },
];

/** The layers as funnel bands, with per-scene overrides by index. */
export const layerBands = (over: Partial<FunnelBand>[] = []): FunnelBand[] =>
  LAYERS.map((l, i) => ({ ...l, accent: LAYER_COLORS[i], ...(over[i] ?? {}) }));

/** Standard funnel geometry for this film, so the funnel sits in the same
 * place from scene to scene and cross-fades read as one object. */
export const FUNNEL = {
  width: 900,
  height: 660,
  gutter: 330,
  labelWidth: 480,
  neck: 0.06,
  curve: 2.1,
} as const;
