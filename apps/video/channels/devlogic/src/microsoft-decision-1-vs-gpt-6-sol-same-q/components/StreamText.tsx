import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F } from "../../shared/theme";

/**
 * Prose arriving word by word, the way a chat model streams it, with a caret
 * at the end and an optional running count of what has been billed so far.
 */
export const StreamText: React.FC<{
  text: string;
  at: number;
  /** Frames per word. */
  every?: number;
  size?: number;
  color?: string;
  caret?: string;
  /** Called with words shown so far; its result is printed under the text. */
  meter?: (words: number) => React.ReactNode;
}> = ({ text, at, every = 3, size = 26, color = C.white, caret = C.qwen, meter }) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  const shown = Math.max(0, Math.min(words.length, Math.floor((frame - at) / every) + 1));
  const blink = Math.floor(frame / 8) % 2 === 0;
  const streaming = frame >= at && shown < words.length;

  return (
    <div>
      <div style={{ fontFamily: F.regular, fontSize: size, lineHeight: 1.45, color }}>
        {frame >= at ? words.slice(0, shown).join(" ") : ""}
        <span
          style={{
            display: "inline-block",
            width: size * 0.5,
            height: size * 0.95,
            marginLeft: 6,
            verticalAlign: "text-bottom",
            background: caret,
            opacity: streaming || (frame >= at && blink) ? 1 : 0,
          }}
        />
      </div>
      {meter ? <div style={{ marginTop: 16 }}>{meter(frame >= at ? shown : 0)}</div> : null}
    </div>
  );
};
