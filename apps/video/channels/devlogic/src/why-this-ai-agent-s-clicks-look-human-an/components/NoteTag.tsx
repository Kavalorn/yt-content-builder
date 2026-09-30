import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * The note the browser pins to every event, drawn as a tag hanging off the
 * click: the event's name, the property's name once the film has given it one,
 * and a one-word slot. Before `valueAt` the slot waits empty (lit from
 * `slotAt`) or, from `optionsAt`, flickers between the two possible answers —
 * the question is on screen before the answer is. `origin` prints where the
 * browser says the event came from, which is what decides the verdict.
 */
export const NoteTag: React.FC<{
  event: string;
  field?: string;
  fieldAt?: number;
  value?: boolean;
  valueAt?: number;
  slotAt?: number;
  optionsAt?: number;
  askAt?: number;
  origin?: string;
  originAt?: number;
  originColor?: string;
  width?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  event,
  field,
  fieldAt = 0,
  value,
  valueAt = 0,
  slotAt,
  optionsAt,
  askAt,
  origin,
  originAt = 0,
  originColor = C.danger,
  width = 560,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const k = width / 560;
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  const decided = value !== undefined && frame >= valueAt;
  const tone = decided ? (value ? C.neon : C.danger) : C.teal;
  const v = decided ? interpolate(frame, [valueAt, valueAt + 10], [0, 1], { ...clamp, easing: EASE }) : 0;
  const slotLit = slotAt !== undefined && frame >= slotAt;
  const ask = askAt === undefined ? 0 : interpolate(frame, [askAt, askAt + 12], [0, 1], { ...clamp, easing: EASE });
  const typed = field
    ? Math.round(interpolate(frame, [fieldAt, fieldAt + field.length * 2], [0, field.length], clamp))
    : 0;
  const orig = origin ? interpolate(frame, [originAt, originAt + 12], [0, 1], { ...clamp, easing: EASE }) : 0;
  const caretOn = Math.floor(frame / 14) % 2 === 0;
  const active = optionsAt === undefined ? 0 : Math.floor(Math.max(0, frame - optionsAt) / 9) % 2;

  const option = (label: string, on: boolean, color: string) => (
    <div
      style={{
        padding: `${10 * k}px ${26 * k}px`,
        borderRadius: 14 * k,
        fontFamily: F.mono,
        fontSize: 46 * k,
        color,
        border: `2px solid ${on ? color : `${color}33`}`,
        background: on ? `${color}1c` : "transparent",
        opacity: on ? 1 : 0.35,
      }}
    >
      {label}
    </div>
  );

  let slot: React.ReactNode;
  if (decided) {
    slot = (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18 * k,
          padding: `${12 * k}px ${34 * k}px`,
          borderRadius: 16 * k,
          fontFamily: F.mono,
          fontSize: 64 * k,
          color: tone,
          background: `${tone}1c`,
          border: `3px solid ${tone}`,
          boxShadow: glow(tone, 0.7),
          opacity: v,
          translate: `0px ${(1 - v) * -24 * k}px`,
        }}
      >
        <Icon name={value ? "check" : "cross"} size={56 * k} color={tone} strokeWidth={2.6} />
        {value ? "true" : "false"}
      </div>
    );
  } else if (optionsAt !== undefined && frame >= optionsAt) {
    slot = (
      <div style={{ display: "flex", alignItems: "center", gap: 20 * k }}>
        {option("true", active === 0, C.neon)}
        <span style={{ fontFamily: F.mono, fontSize: 40 * k, color: C.gray }}>/</span>
        {option("false", active === 1, C.danger)}
      </div>
    );
  } else {
    slot = (
      <div
        style={{
          width: 250 * k,
          height: 84 * k,
          borderRadius: 16 * k,
          border: `3px dashed ${slotLit ? C.neon : `${C.gray}55`}`,
          boxShadow: slotLit ? glow(C.neon, 0.5) : "none",
          display: "flex",
          alignItems: "center",
          paddingLeft: 24 * k,
        }}
      >
        <div style={{ width: 4 * k, height: 50 * k, background: C.neon, opacity: caretOn ? 1 : 0 }} />
      </div>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width,
        padding: `${30 * k}px ${36 * k}px ${34 * k}px ${86 * k}px`,
        borderRadius: 28 * k,
        background: `linear-gradient(160deg, ${C.panel}F2, ${C.bgDeep}F5)`,
        border: `2px solid ${tone}99`,
        boxShadow: `${glow(tone, decided ? 0.6 : 0.3)}, 0 30px 80px rgba(0,0,0,0.45)`,
        display: "flex",
        flexDirection: "column",
        gap: 22 * k,
        opacity: enter,
        translate: `0px ${(1 - enter) * 30}px`,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 30 * k,
          top: "50%",
          width: 26 * k,
          height: 26 * k,
          marginTop: -13 * k,
          borderRadius: "50%",
          border: `3px solid ${tone}`,
          background: C.bgDeep,
        }}
      />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 * k }}>
          <Icon name="pointer" size={34 * k} color={C.gray} />
          <span style={{ fontFamily: F.mono, fontSize: 32 * k, color: C.gray }}>{event}</span>
        </div>
        {askAt !== undefined ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10 * k,
              padding: `${6 * k}px ${16 * k}px`,
              borderRadius: 999,
              border: `2px solid ${C.neon}88`,
              opacity: ask,
              translate: `0px ${(1 - ask) * 12}px`,
            }}
          >
            <Icon name="user" size={32 * k} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 34 * k, color: C.neon }}>?</span>
          </div>
        ) : null}
      </div>
      {field ? (
        <div style={{ height: 66 * k, fontFamily: F.mono, fontSize: 56 * k, color: C.white }}>
          {field.slice(0, typed)}
        </div>
      ) : null}
      <div style={{ height: 96 * k, display: "flex", alignItems: "center" }}>{slot}</div>
      {origin ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12 * k,
            fontFamily: F.mono,
            fontSize: 28 * k,
            color: originColor,
            opacity: orig,
          }}
        >
          <Icon name="code" size={30 * k} color={originColor} />
          {origin}
        </div>
      ) : null}
    </div>
  );
};
