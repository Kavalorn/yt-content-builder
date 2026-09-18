import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { C, EASE, F } from "./theme";

/** Persistent channel branding + film-long progress bar. */
export const Overlay: React.FC<{ label?: string }> = ({
  label = "",
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = frame / durationInFrames;

  const appear = interpolate(frame, [40, 70], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill name="Overlay" style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 46,
          left: 56,
          display: "flex",
          alignItems: "center",
          gap: 16,
          opacity: appear * 0.85,
        }}
      >
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 52,
            height: 52,
            objectFit: "contain",
            borderRadius: 12,
            border: `1px solid ${C.neon}33`,
          }}
        />
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 17,
            letterSpacing: 4,
            color: C.gray,
          }}
        >
          {label}
        </div>
      </div>

      {/* progress */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 4,
          background: "rgba(255,255,255,0.06)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${p * 100}%`,
            background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
            boxShadow: `0 0 16px ${C.neon}aa`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
