import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CalendarStrip, type CalendarMark } from "../../shared/CalendarStrip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FROM = { year: 2026, month: 4 };
// Sep 10 sits a third of the way into September's cell.
const SEP10 = 5 + 10 / 30;

const Strip: React.FC<{ marks: CalendarMark[]; filled: number; fillFrom?: number; fillTo?: number; delay?: number }> = ({
  marks,
  filled,
  fillFrom,
  fillTo,
  delay = 0,
}) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}>
    <CalendarStrip
      from={FROM}
      months={6}
      marks={marks}
      filled={filled}
      fillFrom={fillFrom}
      fillTo={fillTo}
      years={false}
      width={1500}
      height={70}
      delay={delay}
    />
  </div>
);

const EventCard: React.FC<{ month: string; children: React.ReactNode; at: number }> = ({ month, children, at }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center" }}>
    <Reveal delay={at} y={24}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
        <div style={{ fontFamily: F.bold, fontSize: 64, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>{month}</div>
        {children}
      </div>
    </Reveal>
  </div>
);

const Chip: React.FC<{ icon?: IconName; mark?: React.ReactNode; label: string; at: number; color?: string }> = ({
  icon,
  mark,
  label,
  at,
  color = C.teal,
}) => (
  <Reveal delay={at} y={14}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "20px 30px",
        borderRadius: 20,
        border: `2px solid ${color}`,
        background: "rgba(14,17,21,0.92)",
        fontFamily: F.bold,
        fontSize: 34,
        color: C.white,
        whiteSpace: "nowrap",
      }}
    >
      {mark ?? (icon ? <Icon name={icon} size={40} color={color} /> : null)}
      {label}
    </div>
  </Reveal>
);

const APRIL: CalendarMark = { at: 0.5, label: "Reported", color: C.neon };
const MAY: CalendarMark = { at: 1.5, label: "Regulator", color: C.neon };

// ── 311.04 · Reported, and raised in Europe ──────────────────────
export const Reported: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Strip
        marks={[
          { ...APRIL, delay: r(313.6) },
          { ...MAY, delay: r(322.8) },
        ]}
        filled={2}
        fillFrom={r(313.6)}
        fillTo={r(323.4)}
        delay={r(311.5)}
      />
      <Phase from={r(313.52)} to={r(322.76)}>
        <EventCard month="April" at={r(313.6)}>
          <div style={{ display: "flex", gap: 26 }}>
            <Chip icon="shield" label="EU data protection authorities" at={r(315.4)} />
            <Chip icon="shield" label="UK authority" at={r(317.3)} />
          </div>
          <Chip
            mark={<Mark id="xai" size={46} />}
            label="Warned: Grok's open links"
            at={r(318.9)}
            color={C.danger}
          />
        </EventCard>
      </Phase>
      <Phase from={r(322.76)} to={r(330.84) + 20}>
        <EventCard month="May" at={r(322.8)}>
          <FlowChain
            nodes={[
              { label: "Spain's AEPD", sub: "cited the study" },
              { label: "EDPB plenary", sub: "asked to raise it" },
            ]}
            delay={r(323.4)}
            delays={[r(323.4), r(326.6)]}
            nodeWidth={440}
          />
        </EventCard>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 330.84 · August, and September 10 ───────────────────────────
const StatusRow: React.FC<{ icon: IconName; label: string; state: string; color: string; at: number }> = ({
  icon,
  label,
  state,
  color,
  at,
}) => (
  <Reveal delay={at} y={16}>
    <div
      style={{
        width: 1100,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "26px 36px",
        borderRadius: 22,
        border: `2px solid ${color}`,
        background: "rgba(14,17,21,0.94)",
        boxShadow: glow(color, 0.5),
      }}
    >
      <Icon name={icon} size={50} color={color} />
      <div style={{ flex: 1, fontFamily: F.bold, fontSize: 40, color: C.white }}>{label}</div>
      <div style={{ fontFamily: F.bold, fontSize: 40, color, textShadow: textGlow(color, 0.6) }}>{state}</div>
    </div>
  </Reveal>
);

export const StillPublic: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const doubt = interpolate(frame, [r(336.2), r(336.2) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Strip
        marks={[
          APRIL,
          MAY,
          { at: 4.5, label: "OpenAI", color: C.gray, delay: r(331.0) },
          { at: SEP10, label: "Sep 10", color: C.danger, strong: true, delay: r(340.5) },
        ]}
        filled={SEP10}
        fillFrom={r(331.0)}
        fillTo={r(340.8)}
      />
      <Phase from={0} to={r(340.44)}>
        <EventCard month="August" at={r(331.0)}>
          <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
            <div
              style={{
                width: 640,
                padding: 36,
                boxSizing: "border-box",
                borderRadius: 26,
                background: "rgba(14,17,21,0.94)",
                border: `2px solid ${C.panel}`,
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 6 }}>
                <Mark id="openai" size={56} />
                <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>ChatGPT privacy policy</div>
              </div>
              {[100, 86].map((w, i) => (
                <div key={i} style={{ height: 14, width: `${w}%`, borderRadius: 7, background: `${C.gray}33` }} />
              ))}
              <Reveal delay={r(333.6)} x={-14} y={0}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 20px",
                    borderRadius: 12,
                    background: `${C.neon}1c`,
                    border: `2px solid ${C.neon}`,
                    fontFamily: F.bold,
                    fontSize: 30,
                    color: C.neon,
                  }}
                >
                  + Third-party trackers named
                </div>
              </Reveal>
              {[92, 70].map((w, i) => (
                <div key={i} style={{ height: 14, width: `${w}%`, borderRadius: 7, background: `${C.gray}33` }} />
              ))}
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
                opacity: doubt,
                translate: `0px ${(1 - doubt) * 14}px`,
              }}
            >
              <div style={{ fontFamily: F.bold, fontSize: 130, lineHeight: 1, color: C.gray }}>?</div>
              <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textAlign: "center" }}>
                BECAUSE OF
                <br />
                THE STUDY?
              </div>
            </div>
          </div>
        </EventCard>
      </Phase>
      <Phase from={r(340.44)} to={r(346.7) + 20}>
        <EventCard month="September 10" at={r(340.5)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            <StatusRow icon="globe" label="Grok chat links" state="Still public" color={C.danger} at={r(341.6)} />
            <StatusRow icon="chat" label="Reply from xAI" state="None" color={C.gray} at={r(343.9)} />
          </div>
        </EventCard>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 346.70 · The caveat ──────────────────────────────────────────
export const Caveat: SceneComponent = ({ start }) => {
  const r = rel(start);
  const box = (icon: IconName, label: string, color: string, dashed?: boolean) => (
    <div
      style={{
        width: 330,
        height: 260,
        borderRadius: 26,
        border: `3px ${dashed ? "dashed" : "solid"} ${color}`,
        background: "rgba(14,17,21,0.92)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 22,
      }}
    >
      <Icon name={icon} size={96} color={color} strokeWidth={1.5} />
      <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{label}</div>
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <Reveal delay={r(348.0)}>
          <div style={{ position: "relative", width: 420, height: 420, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {/* viewfinder corners */}
            {[
              { left: 0, top: 0, borderLeft: 1, borderTop: 1 },
              { right: 0, top: 0, borderRight: 1, borderTop: 1 },
              { left: 0, bottom: 0, borderLeft: 1, borderBottom: 1 },
              { right: 0, bottom: 0, borderRight: 1, borderBottom: 1 },
            ].map((c, i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  width: 70,
                  height: 70,
                  left: c.left,
                  right: c.right,
                  top: c.top,
                  bottom: c.bottom,
                  borderLeft: c.borderLeft ? `5px solid ${C.neon}` : undefined,
                  borderRight: c.borderRight ? `5px solid ${C.neon}` : undefined,
                  borderTop: c.borderTop ? `5px solid ${C.neon}` : undefined,
                  borderBottom: c.borderBottom ? `5px solid ${C.neon}` : undefined,
                }}
              />
            ))}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
              <Icon name="image" size={110} color={C.neon} strokeWidth={1.4} />
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Snapshot</div>
              <div style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 3, color: C.neon }}>MAY 2026</div>
            </div>
          </div>
        </Reveal>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
            <Reveal delay={r(350.2)}>{box("eye", "Present", C.danger)}</Reveal>
            <Reveal delay={r(351.1)}>
              <div style={{ fontFamily: F.bold, fontSize: 110, color: C.gray }}>≠</div>
            </Reveal>
            <Reveal delay={r(351.6)}>{box("target", "Used for ads", C.gray, true)}</Reveal>
          </div>
          <div style={{ display: "flex", gap: 24 }}>
            <Chip icon="dollar" label="Payments" at={r(354.6)} color={C.neon} />
            <Chip icon="alert" label="Crash reports" at={r(355.3)} color={C.neon} />
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 140, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(346.8)}>A fair caveat</Kicker>
      </div>
    </AbsoluteFill>
  );
};

// ── 357.00 · What you can do ─────────────────────────────────────
const Step: React.FC<{
  n: string;
  icon: IconName;
  title: string;
  note: string;
  good: boolean;
  at: number;
  noteAt: number;
}> = ({ n, icon, title, note, good, at, noteAt }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [noteAt, noteAt + 12], [0, 1], { ...clamp, easing: EASE });
  const color = good ? C.neon : C.danger;
  return (
    <Reveal delay={at} y={26}>
      <div
        style={{
          width: 500,
          height: 560,
          boxSizing: "border-box",
          padding: 44,
          borderRadius: 30,
          background: "linear-gradient(170deg, rgba(42,50,58,0.92), rgba(14,17,21,0.92))",
          border: `2px solid ${e > 0.5 ? color : C.panel}`,
          boxShadow: glow(color, e * 0.6),
          display: "flex",
          flexDirection: "column",
          gap: 30,
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 4 }}>{n}</div>
        <Icon name={icon} size={110} color={C.neon} strokeWidth={1.4} />
        <div style={{ fontFamily: F.bold, fontSize: 46, lineHeight: 1.15, color: C.white }}>{title}</div>
        <div
          style={{
            marginTop: "auto",
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontFamily: F.bold,
            fontSize: 30,
            color,
            opacity: e,
            translate: `0px ${(1 - e) * 10}px`,
          }}
        >
          <Icon name={good ? "check" : "alert"} size={34} color={color} strokeWidth={2.4} />
          {note}
        </div>
      </div>
    </Reveal>
  );
};

export const WhatToDo: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 44 }}>
        <Step n="01" icon="cookie" title="Reject non-essential cookies" note="Cuts some flows" good at={r(358.4)} noteAt={r(360.6)} />
        <Step n="02" icon="link" title="Unshare your chats" note="Sharing off" good at={r(362.6)} noteAt={r(365.0)} />
        <Step n="03" icon="shield" title="Tracker-blocking browser" note="Server-side gets past" good={false} at={r(367.2)} noteAt={r(369.0)} />
      </div>
    </AbsoluteFill>
  );
};

// ── 371.54 · The real fix ────────────────────────────────────────
export const ProviderFix: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Reveal delay={r(371.6)}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 16 }}>
          <Icon name="server" size={56} color={C.neon} />
          <div style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>Provider settings</div>
        </div>
      </Reveal>
      <ToggleRow label="Chat links public by default" icon="globe" delay={r(372.2)} flipAt={r(375.2)} width={1240} />
      <ToggleRow label="Titles & links to ad networks" icon="eye" delay={r(372.6)} flipAt={r(377.6)} width={1240} />
    </AbsoluteFill>
  );
};

// ── 379.14 · A private room that is a web page ───────────────────
export const Audience: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const room = interpolate(frame, [r(381.1), r(381.1) + 16], [0, 1], { ...clamp, easing: EASE });
  const page = interpolate(frame, [r(383.42), r(383.42) + 10], [0, 1], { ...clamp, easing: EASE_IO });
  const seats = Array.from({ length: 3 }, (_, row) =>
    Array.from({ length: 11 + row * 2 }, (_, i) => ({ row, i, n: 11 + row * 2 })),
  ).flat();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: 1200, height: 560, translate: "0px -120px" }}>
        {/* browser chrome, arriving around the box */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 28,
            border: `3px solid ${C.panel}`,
            background: "rgba(14,17,21,0.85)",
            opacity: page,
          }}
        >
          <div style={{ height: 70, display: "flex", alignItems: "center", gap: 18, padding: "0 28px", borderBottom: `2px solid ${C.panel}` }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
              <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c, opacity: 0.8 }} />
            ))}
            <div
              style={{
                flex: 1,
                height: 42,
                borderRadius: 21,
                background: C.bg,
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "0 20px",
                fontFamily: F.mono,
                fontSize: 24,
                color: C.white,
              }}
            >
              <Icon name="globe" size={24} color={C.gray} />
              https://
            </div>
          </div>
        </div>

        {/* the chat box */}
        <div
          style={{
            position: "absolute",
            left: 100,
            right: 100,
            top: 260,
            height: 150,
            borderRadius: 30,
            border: `3px solid ${C.neon}`,
            background: C.bgDeep,
            boxShadow: glow(C.neon, 0.4 + room * 0.8),
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "0 44px",
            opacity: interpolate(frame, [r(379.3), r(379.3) + 14], [0, 1], clamp),
          }}
        >
          <Icon name={page > 0.5 ? "globe" : "lock"} size={56} color={page > 0.5 ? C.danger : C.neon} strokeWidth={1.8} />
          <div style={{ flex: 1, fontFamily: F.regular, fontSize: 44, color: C.gray }}>Ask anything</div>
          <div style={{ width: 70, height: 70, borderRadius: 35, background: C.neon }} />
        </div>
      </div>

      {/* the audience */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 700, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        {[0, 1, 2].map((row) => (
          <div key={row} style={{ display: "flex", gap: 22 }}>
            {seats
              .filter((s) => s.row === row)
              .map((s) => {
                const d = Math.abs(s.i - (s.n - 1) / 2);
                const at = r(384.4) + row * 5 + d * 2;
                const e = interpolate(frame, [at, at + 8], [0, 1], clamp);
                return (
                  <div
                    key={s.i}
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 32,
                      background: `${C.danger}22`,
                      border: `2px solid ${C.danger}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: e,
                      translate: `0px ${(1 - e) * 12}px`,
                    }}
                  >
                    <Icon name="eye" size={36} color={C.danger} strokeWidth={2} />
                  </div>
                );
              })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
