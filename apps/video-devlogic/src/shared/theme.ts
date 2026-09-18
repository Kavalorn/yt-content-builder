import { Easing, interpolate, useCurrentFrame } from "remotion";
import { fontBold, fontDisplay, fontRegular } from "../fonts";

/** Brand palette (see CLAUDE.md). `qwen` / `chatterbox` are the two
 * "corner" accents used only inside comparison contexts. */
export const C = {
  bg: "#1A1E23",
  bgDeep: "#0E1115",
  panel: "#2A323A",
  panelSoft: "rgba(42, 50, 58, 0.55)",
  neon: "#15F2D6",
  teal: "#0F8A83",
  white: "#FFFFFF",
  gray: "#A0AAB2",
  qwen: "#FFB23F",
  qwenDeep: "#7A4E12",
  chatterbox: "#15F2D6",
  chatterboxDeep: "#0F8A83",
  danger: "#FF6B6B",
  /** "The machine" accent for the frontend-ai film. Deliberately Tailwind
   * blue-500/600 — the real AI-slop default — so the Act 7 reveal
   * ("this is the blue we've been using for AI all along") pays off. */
  ai: "#3B82F6",
  aiDeep: "#2563EB",
  /** The three engines of the music-generation breakdown. Each platform owns
   * one hue for the whole film so a chart never needs a legend twice: Suno is
   * warm (voice, emotion, loudness), Udio is the channel neon (surgical
   * control, diffusion detail), MiniMax is a cool machine violet (API,
   * infrastructure, acoustic realism). `suno` and `udio` are aliases of the
   * existing palette on purpose — a fourth and fifth hue would have cost the
   * viewer more than it bought. */
  suno: "#FFB23F",
  sunoDeep: "#7A4E12",
  udio: "#15F2D6",
  udioDeep: "#0F8A83",
  minimax: "#8B7BF7",
  minimaxDeep: "#453A82",
} as const;

export const F = {
  /** Заголовки мініатюр: важка накреслення з кирилицею. */
  display: fontDisplay,
  bold: fontBold,
  regular: fontRegular,
  mono: "JetBrains Mono, Consolas, ui-monospace, monospace",
} as const;

/** Smooth "out-expo"-ish curve used for every entrance. */
export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IO = Easing.bezier(0.65, 0, 0.35, 1);

/** 0 → 1 entrance ramp, clamped on both ends. */
export const useEnter = (delay = 0, duration = 14) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [delay, delay + duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
};

/** Neon glow shadow helper. */
export const glow = (color: string, strength = 1) =>
  `0 0 ${12 * strength}px ${color}55, 0 0 ${40 * strength}px ${color}22`;

export const textGlow = (color: string, strength = 1) =>
  `0 0 ${10 * strength}px ${color}66, 0 0 ${30 * strength}px ${color}33`;

const hex = (c: string) => {
  const h = c.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
};

/** Linear blend between two `#rrggbb` colours. `t` is clamped to 0…1. */
export const mixHex = (from: string, to: string, t: number) => {
  const k = Math.max(0, Math.min(1, t));
  const a = hex(from);
  const b = hex(to);
  const ch = (i: number) =>
    Math.round(a[i] + (b[i] - a[i]) * k)
      .toString(16)
      .padStart(2, "0");
  return `#${ch(0)}${ch(1)}${ch(2)}`;
};

/**
 * The drift ramp for the "falls apart after ten minutes" film: the reference
 * identity (`neon`) walking to a cousin of itself (`qwen` amber) as `t` goes
 * 0 → 1. Deliberately not `danger` — the script says out loud that nothing
 * breaks, so no point on this ramp may read as a failure. Every drift visual
 * in that video reads its colour from here, which is what lets the viewer
 * learn the ramp in act 1 and understand it without narration afterwards.
 */
export const drift = (t: number) => mixHex(C.neon, C.qwen, t);
