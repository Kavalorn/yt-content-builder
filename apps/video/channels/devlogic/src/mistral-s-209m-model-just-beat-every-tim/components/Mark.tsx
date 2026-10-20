import React from "react";
import { Logo } from "../../shared/Logo";

export type MarkName = "mistralai" | "google" | "alibabadotcom" | "github";

/**
 * `Logo` bound to this film's folder (`public/resources/yt-video-61/logos`).
 * GitHub's mark is near-black, so it always stands on the light plate.
 */
export const Mark: React.FC<{
  name: MarkName;
  size?: number;
  delay?: number;
  label?: string;
  style?: React.CSSProperties;
}> = ({ name, size = 56, delay = 0, label, style }) => (
  <Logo name={name} dir="yt-video-61" size={size} delay={delay} label={label} plate={name === "github"} style={style} />
);
