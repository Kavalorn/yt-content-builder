import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, mixHex } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type PhaseLane = { label: string; sub?: string; tag?: string; tagAt?: number };

/**
 * One LLM request as the two different jobs it really is. Prefill: the whole
 * prompt lights up in one parallel pass, and the compute gauge pins. Decode:
 * output cells land one at a time, each slot waiting (a fill bar in the empty
 * outline) before its token arrives, and it is the memory gauge that pins.
 *
 * `TokenStream` draws only the second half and says nothing about what limits
 * it; `ScheduleLanes` can put two activities on one axis but has no notion of
 * "all at once" against "one at a time". The argument for disaggregation is
 * exactly that the two lanes stress different resources, so each lane carries
 * its own compute and memory gauges and the viewer sees them pull in opposite
 * directions rather than reading it.
 */
export const PrefillDecode: React.FC<{
  prefill: PhaseLane;
  decode: PhaseLane;
  promptTokens?: number;
  outputTokens?: number;
  prefillAt: number;
  decodeAt: number;
  decodeEvery?: number;
  computeLabel?: string;
  memoryLabel?: string;
  width?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  prefill,
  decode,
  promptTokens = 16,
  outputTokens = 12,
  prefillAt,
  decodeAt,
  decodeEvery = 18,
  computeLabel = "compute",
  memoryLabel = "memory",
  width = 1640,
  accent = C.neon,
  delay = 0,
  stagger = 14,
  style,
}) => {
  const frame = useCurrentFrame();
  const labelW = 300;
  const gaugeW = 330;
  const gap = 8;
  const areaW = width - labelW - gaugeW - 60;
  const cell = (areaW - gap * (promptTokens - 1)) / promptTokens;
  const laneH = 200;

  const pass = interpolate(frame, [prefillAt, prefillAt + 10], [0, 1], { ...clamp, easing: EASE });
  const flash = interpolate(frame, [prefillAt, prefillAt + 6, prefillAt + 26], [0, 1, 0], clamp);
  const dec = interpolate(frame, [decodeAt, decodeAt + 14], [0, 1], { ...clamp, easing: EASE });

  const lane = (
    i: number,
    l: PhaseLane,
    cells: React.ReactNode,
    compute: number,
    memory: number,
    active: number,
  ) => {
    const e = interpolate(frame, [delay + i * stagger, delay + i * stagger + 14], [0, 1], { ...clamp, easing: EASE });
    const tag = l.tagAt === undefined ? active : interpolate(frame, [l.tagAt, l.tagAt + 12], [0, 1], { ...clamp, easing: EASE });
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 30,
          height: laneH,
          padding: "0 30px",
          borderRadius: 22,
          border: `2px solid ${mixHex(C.panel, accent, active * 0.6)}`,
          background: "rgba(42,50,58,0.4)",
          opacity: e,
          translate: `0px ${(1 - e) * 18}px`,
        }}
      >
        <div style={{ width: labelW - 30, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white, lineHeight: 1 }}>{l.label}</div>
          {l.sub ? (
            <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, lineHeight: 1.35, whiteSpace: "pre-line" }}>{l.sub}</div>
          ) : null}
          {l.tag ? (
            <div
              style={{
                alignSelf: "flex-start",
                marginTop: 4,
                padding: "4px 12px",
                borderRadius: 8,
                background: accent,
                color: C.bgDeep,
                fontFamily: F.mono,
                fontSize: 17,
                letterSpacing: 2,
                textTransform: "uppercase",
                opacity: tag,
              }}
            >
              {l.tag}
            </div>
          ) : null}
        </div>
        <div style={{ width: areaW, display: "flex", gap, alignItems: "center", height: 80 }}>{cells}</div>
        <div style={{ width: gaugeW - 30, display: "flex", flexDirection: "column", gap: 18 }}>
          <Gauge icon="bolt" label={computeLabel} value={compute} hot={compute > memory} accent={accent} />
          <Gauge icon="database" label={memoryLabel} value={memory} hot={memory > compute} accent={accent} />
        </div>
      </div>
    );
  };

  const promptCells = Array.from({ length: promptTokens }).map((_, i) => (
    <div
      key={i}
      style={{
        width: cell,
        height: 70,
        borderRadius: 8,
        border: `2px solid ${mixHex(C.gray, accent, pass)}88`,
        background: mixHex(C.panel, C.teal, pass),
        boxShadow: flash > 0 ? glow(accent, flash * 1.4) : undefined,
      }}
    />
  ));

  const outCells = Array.from({ length: promptTokens }).map((_, k) => {
    if (k >= outputTokens) return <div key={k} style={{ width: cell }} />;
    const land = decodeAt + (k + 1) * decodeEvery;
    const wait = interpolate(frame, [land - decodeEvery, land], [0, 1], clamp);
    const on = interpolate(frame, [land, land + 6], [0, 1], { ...clamp, easing: EASE });
    const fresh = interpolate(frame, [land, land + 16], [1, 0], clamp);
    const waiting = frame >= land - decodeEvery && frame < land;
    return (
      <div
        key={k}
        style={{
          position: "relative",
          width: cell,
          height: 70,
          borderRadius: 8,
          border: on > 0 ? `2px solid ${accent}` : `2px dashed ${C.gray}${waiting ? "cc" : "33"}`,
          background: on > 0 ? `${accent}55` : "transparent",
          boxShadow: on > 0 && fresh > 0 ? glow(accent, fresh * 1.2) : undefined,
          overflow: "hidden",
          opacity: frame >= decodeAt ? 1 : 0.4,
        }}
      >
        {waiting ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              width: "100%",
              height: `${wait * 100}%`,
              background: `${C.gray}33`,
            }}
          />
        ) : null}
      </div>
    );
  });

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 34, ...style }}>
      {lane(0, prefill, promptCells, 0.95 * pass, 0.28 * pass, pass)}
      {lane(1, decode, outCells, 0.16 * dec, 0.94 * dec, dec)}
    </div>
  );
};

const Gauge: React.FC<{ icon: IconName; label: string; value: number; hot: boolean; accent: string }> = ({
  icon,
  label,
  value,
  hot,
  accent,
}) => {
  const color = hot ? accent : C.gray;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Icon name={icon} size={28} color={color} strokeWidth={2} />
      <div style={{ width: 110, fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color, textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ flex: 1, height: 16, borderRadius: 8, background: "rgba(160,170,178,0.14)", overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: `${value * 100}%`,
            borderRadius: 8,
            background: color,
            boxShadow: hot ? glow(accent, 0.6) : undefined,
          }}
        />
      </div>
    </div>
  );
};
