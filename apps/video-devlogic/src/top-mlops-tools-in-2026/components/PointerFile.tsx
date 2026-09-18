import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, textGlow } from "../../shared/theme";

const Box: React.FC<{
  title: string;
  sub: string;
  icon: "branch" | "database";
  accent: string;
  weight: string;
  p: number;
  width: number;
}> = ({ title, sub, icon, accent, weight, p, width }) => (
  <div
    style={{
      width,
      padding: 30,
      borderRadius: 20,
      border: `1px solid ${accent}66`,
      background: `${C.panel}77`,
      display: "flex",
      flexDirection: "column",
      gap: 12,
      opacity: p,
      translate: `0px ${(1 - p) * 20}px`,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <Icon name={icon} size={30} color={accent} />
      <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{title}</div>
    </div>
    <div style={{ fontFamily: F.regular, fontSize: 23, color: C.gray, lineHeight: 1.3 }}>
      {sub}
    </div>
    <div
      style={{
        marginTop: 6,
        fontFamily: F.mono,
        fontSize: 22,
        letterSpacing: 2,
        color: accent,
        textShadow: textGlow(accent, 0.6),
      }}
    >
      {weight}
    </div>
  </div>
);

/**
 * The trick that makes DVC possible: the repository holds a pointer, the bytes
 * stay where bytes already live.
 *
 * `FlowChain` would draw this as repo → pointer → storage, which reads as a
 * pipeline the data travels down, and that is precisely the misunderstanding
 * the act exists to correct — nothing is moved into Git, and the whole benefit
 * is that the heavy thing never enters the light thing. So the two stores sit
 * apart at their true relative weight, and the only line between them is a
 * dashed reference with nothing travelling along it.
 */
export const PointerFile: React.FC<{
  delay?: number;
  /** Frame the pointer card lands inside the repository. */
  pointerAt?: number;
  accent?: string;
  width?: number;
}> = ({ delay = 0, pointerAt, accent = C.neon, width = 1420 }) => {
  const frame = useCurrentFrame();
  const at = pointerAt ?? delay + 20;

  const p = (d: number) =>
    interpolate(frame, [d, d + 14], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });

  const boxW = 430;
  const link = p(at + 8);

  return (
    <div style={{ width, position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Box
          title="Git repository"
          sub="Code, history, review — unchanged"
          icon="branch"
          accent={accent}
          weight="stays light"
          p={p(delay)}
          width={boxW}
        />

        {/* the pointer itself, sitting between the two and belonging to the left */}
        <div
          style={{
            padding: "22px 30px",
            borderRadius: 14,
            border: `1px solid ${accent}`,
            background: `${accent}18`,
            boxShadow: `0 0 34px ${accent}44`,
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 1,
            color: accent,
            textAlign: "center",
            opacity: p(at),
            translate: `${(1 - p(at)) * -40}px 0px`,
          }}
        >
          data.dvc
          <div style={{ fontSize: 18, color: C.gray, marginTop: 8, letterSpacing: 2 }}>
            md5 · path · size
          </div>
        </div>

        <Box
          title="Object storage"
          sub="S3, GCS, a network share — whatever you already run"
          icon="database"
          accent={C.gray}
          weight="holds the bytes"
          p={p(delay + 10)}
          width={boxW}
        />
      </div>

      {/* a reference, not a route: dashed, static, and pointing right */}
      <svg
        width={width}
        height={70}
        style={{ display: "block", marginTop: -34, opacity: link }}
      >
        <path
          d={`M ${width / 2 + 120} 40 H ${width - boxW - 10}`}
          stroke={`${accent}88`}
          strokeWidth={2}
          strokeDasharray="8 8"
          fill="none"
        />
      </svg>
    </div>
  );
};
