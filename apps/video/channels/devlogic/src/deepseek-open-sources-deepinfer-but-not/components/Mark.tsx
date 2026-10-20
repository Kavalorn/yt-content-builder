import React from "react";
import { Logo } from "../../shared/Logo";

/** The six marks this film was given, all in public/resources/yt-video-63/logos. */
export type MarkName = "deepseek" | "apache" | "nvidia" | "linux" | "python" | "vllm";

/** `Logo` pinned to this video's resource folder. */
export const Mark: React.FC<{
  name: MarkName;
  size?: number;
  delay?: number;
  label?: string;
  mute?: number;
  style?: React.CSSProperties;
}> = (props) => <Logo dir="yt-video-63" {...props} />;
