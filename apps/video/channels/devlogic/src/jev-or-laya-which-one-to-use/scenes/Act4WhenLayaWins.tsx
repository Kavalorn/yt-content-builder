import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Perimeter } from "../../shared/Perimeter";
import { Phase } from "../../shared/Scene";
import { StepLadder } from "../../shared/StepLadder";
import { Kicker } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { APACHE_SRC, JEV, JevMark, LAYA, LayaMark } from "../components/Marks";
import { Caps, ramp } from "../components/ui";

// ── StaysInside ──────────────────────────────────────────────────
// The line from act 1, now as policy: the scoreboard sits outside it, dimmed
// before it is consulted; the weights come in; nothing goes out.

export const StaysInside: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = ramp(frame, r(226.51), 14);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            height: 70,
            opacity: head,
            translate: `0px ${(1 - head) * 12}px`,
          }}
        >
          <LayaMark height={62} delay={r(226.51)} />
          <Chip delay={r(226.9)} accent={LAYA} size={26}>
            open weights
          </Chip>
          <Img src={staticFile(APACHE_SRC)} style={{ width: 44, height: 44, opacity: ramp(frame, r(227.3)) }} />
          <Caps size={20} style={{ opacity: ramp(frame, r(227.3)) }}>
            Apache 2.0
          </Caps>
        </div>
        <Perimeter
          width={1600}
          height={600}
          delay={r(220.3)}
          outsideLabel="Outside"
          items={[
            { label: "Your data", sub: "must stay in", icon: "database", side: "inside", y: 0.28, at: r(221.0) },
            {
              label: "Scoreboard",
              sub: "74.4 vs 54.4",
              icon: "chart",
              side: "outside",
              y: 0.28,
              at: r(223.4),
              dim: true,
            },
            {
              label: "Laya, self-hosted",
              sub: "your GPU",
              icon: "server",
              side: "inside",
              y: 0.62,
              at: r(229.0),
              accent: LAYA,
            },
          ]}
          packets={[
            { label: "weights", from: "outside", y: 0.62, at: r(227.9), travel: 30, color: LAYA },
            { label: "outbound", from: "inside", y: 0.88, at: r(229.9), travel: 20, blocked: true },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── NotTheCeiling ────────────────────────────────────────────────

export const NotTheCeiling: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <LayaMark height={60} delay={r(231.0)} />
          <Chip delay={r(231.6)} accent={LAYA} size={26}>
            you own the model
          </Chip>
        </div>
        <StepLadder
          width={1500}
          height={500}
          accent={LAYA}
          openTop
          delays={[r(231.9), r(233.4), r(236.2)]}
          steps={[
            { label: "Untuned", sub: "the scoreboard run" },
            { label: "Fine-tuned", sub: "your stable labels" },
            { label: "Your ceiling", sub: "measured on your data" },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── Languages ────────────────────────────────────────────────────

const LANGS = [
  { name: "English", sample: "Hello" },
  { name: "German", sample: "Straße" },
  { name: "Ukrainian", sample: "Привіт" },
  { name: "Arabic", sample: "مرحبا" },
  { name: "Hindi", sample: "नमस्ते" },
  { name: "Japanese", sample: "こんにちは" },
];

const TESTS = [
  { label: "Names", t: 253.9 },
  { label: "Scripts", t: 254.6 },
  { label: "Mixed", t: 255.3 },
  { label: "Domain terms", t: 256.4 },
];

export const Languages: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const b = r(250.65);
  const lower = ramp(frame, r(247.2), 14);
  const neq = ramp(frame, r(251.0), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={b + 6}>
        <div style={{ display: "flex", flexDirection: "column", gap: 44 }}>
          <Kicker delay={r(238.9)}>Reason two · language</Kicker>
          <div style={{ display: "flex", gap: 50 }}>
            <Panel delay={r(240.91)} accent={LAYA} width={720} height={440} padding={48} active>
              <div style={{ display: "flex", flexDirection: "column", gap: 30, height: "100%" }}>
                <LayaMark height={70} delay={r(241.0)} />
                <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                  <Icon name="globe" size={64} color={LAYA} />
                  <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, lineHeight: 1.1 }}>
                    Multilingual
                    <br />
                    checkpoint
                  </div>
                </div>
                <div style={{ flex: 1 }} />
                <Caps size={20}>dedicated · separate download</Caps>
              </div>
            </Panel>
            <Panel delay={r(244.19)} accent={JEV} width={720} height={440} padding={48} active>
              <div style={{ display: "flex", flexDirection: "column", gap: 30, height: "100%" }}>
                <JevMark size={70} delay={r(244.3)} />
                <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
                  <div style={{ fontFamily: F.display, fontSize: 90, color: JEV, lineHeight: 1 }}>100+</div>
                  <Caps size={22}>languages</Caps>
                </div>
                <div style={{ flex: 1 }} />
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    opacity: lower,
                    translate: `0px ${(1 - lower) * 10}px`,
                  }}
                >
                  <Icon name="alert" size={30} color={C.danger} />
                  <Caps size={20} color={C.white}>
                    outside English · less reliable
                  </Caps>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </Phase>

      <Phase from={b} to={r(259.91)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: neq }}>
            <div style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>≠</div>
            <Caps size={24} color={C.white}>
              equal quality everywhere
            </Caps>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", height: 60, alignItems: "flex-end" }}>
              <div style={{ width: 460 }} />
              {TESTS.map((t) => {
                const e = ramp(frame, r(t.t), 12);
                return (
                  <div key={t.label} style={{ width: 250, display: "flex", justifyContent: "center", opacity: 0.3 + 0.7 * e }}>
                    <Caps size={21} color={e > 0.5 ? C.white : C.gray}>
                      {t.label}
                    </Caps>
                  </div>
                );
              })}
            </div>
            {LANGS.map((l, i) => {
              const rowAt = r(253.9) + i * 26;
              const on = ramp(frame, rowAt, 10);
              const e = ramp(frame, b + 4 + i * 3, 12);
              return (
                <div
                  key={l.name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    height: 84,
                    borderRadius: 16,
                    background: on > 0 ? "rgba(42, 50, 58, 0.75)" : "rgba(42, 50, 58, 0.3)",
                    border: `1px solid ${on > 0 ? "rgba(255,255,255,0.25)" : "rgba(160,170,178,0.12)"}`,
                    opacity: e,
                  }}
                >
                  <div style={{ width: 460, display: "flex", alignItems: "center", gap: 24, paddingLeft: 30 }}>
                    <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, width: 210 }}>{l.name}</div>
                    <div style={{ fontSize: 32, color: C.gray }}>{l.sample}</div>
                  </div>
                  {TESTS.map((t, ti) => {
                    const c = ramp(frame, rowAt + ti * 4, 8);
                    return (
                      <div key={t.label} style={{ width: 250, display: "flex", justifyContent: "center" }}>
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 15,
                            border: `2px solid ${c > 0 ? C.white : "rgba(160,170,178,0.3)"}`,
                            background: c > 0 ? C.white : "transparent",
                            boxShadow: c > 0 ? glow(C.white, c * 0.6) : "none",
                            opacity: 0.4 + 0.6 * c,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── TwoRaces ─────────────────────────────────────────────────────
// Each speed figure keeps the hardware it was measured on. The vendor's GPU
// figure and the benchmark's CPU-versus-hosted figures get separate tracks
// with separate scales, and the divider between them is the point.

const Track: React.FC<{
  n: string;
  label: string;
  at: number;
  raceAt: number;
  children: React.ReactNode;
}> = ({ n, label, at, raceAt, children }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 16);
  const race = ramp(frame, raceAt, 14);
  return (
    <div
      style={{
        position: "relative",
        width: 1560,
        boxSizing: "border-box",
        padding: "34px 44px",
        borderRadius: 24,
        background: "rgba(26, 30, 35, 0.88)",
        border: "2px solid rgba(160,170,178,0.18)",
        opacity: e,
        translate: `0px ${(1 - e) * 20}px`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -20,
          left: 40,
          display: "flex",
          gap: 14,
          alignItems: "center",
          padding: "6px 18px",
          borderRadius: 999,
          background: C.bgDeep,
          border: `2px solid ${race > 0 ? C.white : C.panel}`,
        }}
      >
        <Caps size={19} color={C.white} style={{ opacity: race }}>
          race {n}
        </Caps>
        <Caps size={19}>{label}</Caps>
      </div>
      {children}
    </div>
  );
};

export const TwoRaces: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const tens = ramp(frame, r(264.4), 16);
  const hw = ramp(frame, r(277.6), 14);
  const split = ramp(frame, r(279.69), 16);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
        <div style={{ alignSelf: "flex-start" }}>
          <Kicker delay={r(260.0)}>Speed</Kicker>
        </div>

        <Track n="1" label="vendor report" at={r(262.19)} raceAt={r(280.95)}>
          <div style={{ display: "flex", alignItems: "center", gap: 40, height: 110 }}>
            <LayaMark height={52} delay={r(262.19)} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "12px 24px",
                borderRadius: 14,
                border: `2px solid ${LAYA}66`,
                opacity: ramp(frame, r(263.8)),
              }}
            >
              <Icon name="gpu" size={40} color={LAYA} />
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>T4 GPU</div>
            </div>
            <div style={{ flex: 1 }} />
            <div
              style={{
                fontFamily: F.display,
                fontSize: 72,
                color: LAYA,
                textShadow: textGlow(LAYA, 0.8),
                opacity: tens,
                translate: `0px ${(1 - tens) * 12}px`,
              }}
            >
              tens of ms
            </div>
          </div>
          <Caps size={18} style={{ marginTop: 6, opacity: hw }}>
            GPU · vendor&apos;s own serving
          </Caps>
        </Track>

        <div style={{ position: "relative", width: 1560, height: 30 }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 14,
              height: 3,
              background: `linear-gradient(90deg, ${C.white} 0 46%, transparent 46% 54%, ${C.white} 54% 100%)`,
              opacity: split,
              boxShadow: glow(C.white, split * 0.6),
              transformOrigin: "center",
              scale: `${split} 1`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 15,
              translate: "-50% -50%",
              fontFamily: F.display,
              fontSize: 48,
              color: C.white,
              opacity: split,
            }}
          >
            ≠
          </div>
        </div>

        <Track n="2" label="JevBench run" at={r(267.35)} raceAt={r(281.3)}>
          <div style={{ display: "flex", gap: 14, marginBottom: 22 }}>
            <Chip delay={r(267.8)} accent={LAYA} size={22}>
              Laya on CPU
            </Chip>
            <Chip delay={r(274.4)} accent={JEV} size={22}>
              Jev hosted
            </Chip>
          </div>
          <BarCompare
            width={1460}
            barHeight={44}
            max={2}
            delays={[r(270.1), r(271.8), r(274.6)]}
            items={[
              { label: "Laya · raw", value: 0.79, display: "0.79 s", accent: LAYA },
              { label: "Laya · adjusted", value: 1.72, display: "1.72 s", accent: LAYA },
              { label: "Jev · median", value: 0.65, display: "0.65 s", accent: JEV },
            ]}
          />
          <Caps size={18} style={{ marginTop: 14, opacity: hw }}>
            CPU vs hosted API · different serving paths
          </Caps>
        </Track>
      </div>
    </AbsoluteFill>
  );
};

// ── TrueCost ─────────────────────────────────────────────────────
// Self-hosting starts as a sliver on a GPU that is already paid for, then
// every line item the narration names drops onto the stack until it clears
// the API bill. Heights are illustrative and the chart says so.

const STACK = [
  { label: "Spare GPU time", h: 34, t: 285.4, tone: "#0B5F5A" },
  { label: "Dedicated capacity", h: 150, t: 288.9, tone: C.teal },
  { label: "Monitoring", h: 70, t: 290.4, tone: "#12A89E" },
  { label: "Retraining", h: 80, t: 291.3, tone: "#13BFB0" },
  { label: "Idle hours", h: 90, t: 292.2, tone: "#14D6C3" },
  { label: "Maintainer", h: 140, t: 293.6, tone: LAYA },
];
const API_H = 330;

export const TrueCost: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const api = ramp(frame, r(283.0), 18);
  const cheap = ramp(frame, r(285.8), 14);
  const smaller = ramp(frame, r(295.2), 16);
  const colW = 380;
  const floor = 640;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 140 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <LayaMark height={56} delay={r(284.57)} />
          <Caps size={22} color={C.white}>
            Self-hosted
          </Caps>
          <div style={{ position: "relative", width: colW, height: floor }}>
            {(() => {
              let base = 0;
              return STACK.map((s) => {
                const e = ramp(frame, r(s.t), 14);
                const bottom = base;
                base += s.h;
                return (
                  <div
                    key={s.label}
                    style={{
                      position: "absolute",
                      left: 0,
                      width: colW,
                      bottom,
                      height: s.h - 4,
                      borderRadius: 10,
                      background: s.tone,
                      boxShadow: e > 0 ? glow(s.tone, 0.35) : "none",
                      opacity: e,
                      translate: `0px ${(1 - e) * -40}px`,
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: 22,
                      boxSizing: "border-box",
                      fontFamily: F.bold,
                      fontSize: s.h > 40 ? 28 : 20,
                      color: C.bgDeep,
                    }}
                  >
                    {s.label}
                  </div>
                );
              });
            })()}
            <div
              style={{
                position: "absolute",
                right: -24,
                bottom: 0,
                translate: "100% 0px",
                opacity: cheap * (1 - ramp(frame, r(288.9), 12)),
              }}
            >
              <Caps size={20} color={LAYA}>
                looks cheap
              </Caps>
            </div>
          </div>
        </div>

        <div style={{ position: "relative", width: 1, height: floor }}>
          <div
            style={{
              position: "absolute",
              right: -140 - colW,
              left: -140 - colW,
              bottom: API_H,
              borderTop: `2px dashed ${JEV}`,
              opacity: api * 0.7,
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <JevMark size={56} delay={r(283.0)} />
          <Caps size={22} color={C.white}>
            API bill
          </Caps>
          <div style={{ position: "relative", width: colW, height: floor }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                width: colW,
                height: API_H,
                borderRadius: 10,
                background: `${JEV}33`,
                border: `3px solid ${JEV}`,
                boxSizing: "border-box",
                boxShadow: glow(JEV, 0.5 + smaller),
                opacity: api,
                translate: `0px ${(1 - api) * 30}px`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: API_H + 20,
                display: "flex",
                justifyContent: "center",
                opacity: smaller,
                translate: `0px ${(1 - smaller) * 10}px`,
              }}
            >
              <div
                style={{
                  padding: "10px 22px",
                  borderRadius: 999,
                  background: JEV,
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 3,
                  color: C.bgDeep,
                }}
              >
                SMALLER?
              </div>
            </div>
          </div>
        </div>
      </div>
      <Caps size={18} style={{ position: "absolute", bottom: 70, opacity: api }}>
        illustrative · no prices
      </Caps>
    </AbsoluteFill>
  );
};
