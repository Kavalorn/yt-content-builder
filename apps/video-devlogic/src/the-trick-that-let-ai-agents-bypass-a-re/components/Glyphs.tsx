import React from "react";
import { C } from "../../shared/theme";

/**
 * The screenshot-service mark. The whole story turns on a camera that renders a
 * page and hands back a picture, and the shared `Icons` set has no camera — so
 * the two services that matter (mShots, and the pixel channel it becomes) share
 * this one glyph: viewfinder corner brackets around a lens.
 */
export const ScreenshotGlyph: React.FC<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}> = ({ size = 40, color = C.neon, strokeWidth = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <g stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 15 V9 a3 3 0 0 1 3-3 h6" />
      <path d="M42 15 V9 a3 3 0 0 0-3-3 h-6" />
      <path d="M6 33 v6 a3 3 0 0 0 3 3 h6" />
      <path d="M42 33 v6 a3 3 0 0 1-3 3 h-6" />
      <circle cx="24" cy="24" r="7" />
      <circle cx="24" cy="24" r="1.4" fill={color} />
    </g>
  </svg>
);

/**
 * A single chain link, used to draw the "nine hundred links long" exploit chain
 * without leaning on a text label for the metaphor.
 */
export const LinkGlyph: React.FC<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}> = ({ size = 32, color = C.neon, strokeWidth = 2.4 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <g stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="17" width="20" height="14" rx="7" />
      <rect x="22" y="17" width="20" height="14" rx="7" />
    </g>
  </svg>
);
