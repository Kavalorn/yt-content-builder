import React from "react";
import { Logo } from "../../shared/Logo";
import { C, F } from "../../shared/theme";

/** Library folder the pipeline copied this video's marks into. */
export const RES = "yt-video-60";

/** One hue per model for the whole film, so no chart needs a legend twice. */
export const FLASH = C.neon;
export const PRO = C.qwen;
export const OLD_FLASH = C.teal;

export const Mark: React.FC<{
  name: "deepseek" | "claude" | "cursor";
  size?: number;
  delay?: number;
}> = ({ name, size = 48, delay = 0 }) => (
  // Cursor's mark is near-black: it gets a light tile, never a recolour.
  <Logo name={name} dir={RES} size={size} delay={delay} plate={name === "cursor"} />
);

/** Brand mark + model name, the way the film names a model on screen. */
export const ModelChip: React.FC<{
  name: string;
  color?: string;
  size?: number;
  delay?: number;
  logo?: boolean;
}> = ({ name, color = C.white, size = 40, delay = 0, logo = true }) => (
  <div style={{ display: "flex", alignItems: "center", gap: size * 0.4 }}>
    {logo ? <Mark name="deepseek" size={size * 1.1} delay={delay} /> : null}
    <span style={{ fontFamily: F.bold, fontSize: size, color, whiteSpace: "nowrap" }}>{name}</span>
  </div>
);
