import React from "react";
import { Logo } from "../../shared/Logo";
import { C, F } from "../../shared/theme";

/** This film's resource folder (pipeline-copied, see VIDEO.md). */
const DIR = "yt-video-64";

type MarkProps = { size?: number; delay?: number; label?: string; style?: React.CSSProperties };

export const MistralMark: React.FC<MarkProps> = ({ size = 44, ...p }) => (
  <Logo name="mistralai" dir={DIR} size={size} {...p} />
);
export const GeminiMark: React.FC<MarkProps> = ({ size = 44, ...p }) => (
  <Logo name="googlegemini" dir={DIR} size={size} {...p} />
);
export const GoogleMark: React.FC<MarkProps> = ({ size = 44, ...p }) => (
  <Logo name="google" dir={DIR} size={size} {...p} />
);
/** Microsoft's mark is black: it gets a light plate, never a recolour. */
export const MicrosoftMark: React.FC<MarkProps> = ({ size = 46, ...p }) => (
  <Logo name="microsoft" dir={DIR} size={size} plate {...p} />
);

/**
 * Stand-in for brands with no mark in this film's library (ElevenLabs,
 * OpenAI, Pyannote, Alibaba): a plain initial in a ring. Deliberately not an
 * imitation of anyone's logo.
 */
export const InitialMark: React.FC<{ letter: string; size?: number; color?: string }> = ({
  letter,
  size = 44,
  color = C.gray,
}) => (
  <div
    style={{
      width: size,
      height: size,
      flex: "none",
      borderRadius: size / 2,
      border: `2px solid ${color}88`,
      background: `${color}14`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: F.bold,
      fontSize: size * 0.44,
      color,
    }}
  >
    {letter}
  </div>
);
