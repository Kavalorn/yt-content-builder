import React from "react";
import { Logo } from "../../shared/Logo";

export type MarkName = "microsoft" | "qwen" | "githubcopilot" | "openai" | "openrouter";

/** Black Simple Icons marks: they vanish on the slate, so they get the light
 * tile `Logo` draws — the ground changes, never the mark (owner's rule). */
const DARK: ReadonlySet<MarkName> = new Set(["microsoft", "githubcopilot", "openai"]);

/** This video's brand marks, always from its own resource folder. */
export const Mark: React.FC<{
  name: MarkName;
  size?: number;
  delay?: number;
  label?: string;
  style?: React.CSSProperties;
}> = ({ name, size = 64, delay = 0, label, style }) => (
  <Logo
    dir="yt-video-50"
    name={name}
    size={size}
    delay={delay}
    label={label}
    plate={DARK.has(name)}
    style={style}
  />
);
