import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AgentSwarm } from "../../shared/AgentSwarm";
import { Icon } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { StackedBars } from "../../shared/StackedBars";
import { Kicker } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { DAILY, DAILY_SHARE } from "../components/data";
import { GitPipeline } from "../components/GitPipeline";
import { Brand, GIT, GIT_LIGHT, GitTag, Laptop, Plane, WifiOff, ramp } from "../components/kit";
import { off, rel, type SceneComponent } from "../timeline";

/** A full clone drawn as what it carries: the whole history, slab on slab. */
const CloneStack: React.FC<{ color?: string; fill?: number; width?: number; slabs?: number }> = ({
  color = GIT_LIGHT,
  fill = 1,
  width = 150,
  slabs = 6,
}) => (
  <div
    style={{
      width,
      padding: 12,
      borderRadius: 16,
      background: C.bgDeep,
      border: `2px solid ${color}`,
      display: "flex",
      flexDirection: "column-reverse",
      gap: 6,
    }}
  >
    {Array.from({ length: slabs }, (_, k) => {
      const on = Math.max(0, Math.min(1, fill * slabs - k));
      return (
        <div
          key={k}
          style={{
            height: 14,
            borderRadius: 3,
            background: `${color}${k === slabs - 1 ? "aa" : "44"}`,
            opacity: 0.15 + on * 0.85,
          }}
        />
      );
    })}
  </div>
);

export const FullClone: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  // five peers on a ring, every pair wired: no centre
  const cx = 960;
  const cy = 590;
  const R = 330;
  const peers = Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    return { x: cx + Math.cos(a) * R * 1.35, y: cy + Math.sin(a) * R };
  });
  const full = ramp(frame, r(70.8), 30);

  const cmds = [
    { cmd: "git log", at: r(74.4) },
    { cmd: "git blame", at: r(75.5) },
    { cmd: "git checkout v1.0", at: r(76.6) },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(73.03)}>
        <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 30, alignItems: "center" }}>
          <GitTag size={46} delay={r(68.5)} />
          <Kicker delay={r(69.0)} accent={GIT_LIGHT}>
            decentralized
          </Kicker>
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {peers.flatMap((p, i) =>
            peers.slice(i + 1).map((q, j) => (
              <line
                key={`${i}-${j}`}
                x1={p.x}
                y1={p.y}
                x2={q.x}
                y2={q.y}
                stroke={GIT_LIGHT}
                strokeOpacity={0.45 * ramp(frame, r(69.2) + (i + j) * 2, 14)}
                strokeWidth={2}
                strokeDasharray="8 8"
                strokeDashoffset={-frame * 1.5}
              />
            )),
          )}
        </svg>
        {peers.map((p, i) => {
          const o = ramp(frame, r(68.9) + i * 3, 12);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: p.x - 75,
                top: p.y - 70,
                opacity: o,
                translate: `0px ${(1 - o) * 16}px`,
              }}
            >
              <CloneStack fill={full} />
            </div>
          );
        })}
        <div
          style={{
            position: "absolute",
            bottom: 70,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 30,
            color: C.white,
            opacity: ramp(frame, r(71.2)),
          }}
        >
          every clone = <span style={{ color: C.neon }}>full history</span>
        </div>
      </Phase>

      <Phase from={r(73.03)} to={r(79.25)}>
        <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
          <Laptop width={760}>
            <div style={{ display: "flex", flexDirection: "column", gap: 26, padding: "26px 20px" }}>
              {cmds.map((c) => {
                const o = ramp(frame, c.at, 8);
                return (
                  <div key={c.cmd} style={{ display: "flex", alignItems: "center", gap: 18, opacity: o, fontFamily: F.mono, fontSize: 38 }}>
                    <span style={{ color: C.teal }}>$</span>
                    <span style={{ color: C.white }}>{c.cmd}</span>
                    <span style={{ marginLeft: "auto", opacity: ramp(frame, c.at + 10, 8) }}>
                      <Icon name="check" size={40} color={C.neon} strokeWidth={2.4} />
                    </span>
                  </div>
                );
              })}
            </div>
          </Laptop>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30, opacity: ramp(frame, r(77.6)) }}>
            <Plane size={190} color={GIT_LIGHT} />
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <WifiOff size={56} />
              <span style={{ fontFamily: F.mono, fontSize: 30, color: C.danger }}>no wifi</span>
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(79.25)} to={r(85.93)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 104px)", gap: 18 }}>
            {Array.from({ length: 32 }, (_, i) => {
              const o = ramp(frame, r(79.5) + i * 1.4, 10);
              return (
                <div
                  key={i}
                  style={{
                    height: 104,
                    borderRadius: 14,
                    border: `2px solid ${o > 0.5 ? C.neon : GIT}`,
                    background: `rgba(21,242,214,${o * 0.08})`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: 0.3 + o * 0.7,
                  }}
                >
                  <Icon name={o > 0.5 ? "check" : "folder"} size={44} color={o > 0.5 ? C.neon : GIT_LIGHT} strokeWidth={2} />
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, opacity: ramp(frame, r(82.6)) }}>
            <div
              style={{
                width: 360,
                height: 482,
                borderRadius: 22,
                border: `3px dashed ${GIT_LIGHT}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 140,
                color: GIT_LIGHT,
              }}
            >
              ?
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>one monorepo</div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const TooBig: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const scale = 1600 / 125;
  const fill = ramp(frame, r(86.6), off(1.6));
  const hist = ramp(frame, r(90.1), 22);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1600 }}>
        <div style={{ fontFamily: F.mono, fontSize: 36, color: C.white, opacity: ramp(frame, r(86.0)), marginBottom: 50 }}>
          <span style={{ color: C.teal }}>$</span> git clone monorepo
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", height: 120 }}>
          <div style={{ width: 25 * scale, opacity: ramp(frame, r(87.4)) }}>
            <div style={{ fontFamily: F.bold, fontSize: 64, color: C.white, lineHeight: 1 }}>&gt;25 GB</div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 8 }}>compressed copy</div>
          </div>
          <div style={{ marginLeft: 40, opacity: hist }}>
            <div style={{ fontFamily: F.bold, fontSize: 64, color: GIT_LIGHT, lineHeight: 1 }}>+ ≈100 GB</div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 8 }}>history of main</div>
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 26, height: 90 }}>
          <div style={{ width: 25 * scale, height: 90, borderRadius: "12px 0 0 12px", background: C.panel, overflow: "hidden" }}>
            <div style={{ width: `${fill * 100}%`, height: "100%", background: GIT_LIGHT, boxShadow: glow(C.white, 0.2) }} />
          </div>
          <div
            style={{
              width: 100 * scale * hist,
              height: 90,
              borderRadius: "0 12px 12px 0",
              border: `3px dashed ${GIT_LIGHT}`,
              borderLeft: "none",
              boxSizing: "border-box",
              background: "repeating-linear-gradient(135deg, rgba(140,152,162,0.16) 0 10px, transparent 10px 22px)",
              opacity: hist,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const EscapeHatches: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56, marginTop: 40 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Brand name="anthropic" size={60} delay={r(91.9)} />
          <Kicker delay={r(92.2)} accent={C.white}>
            every standard escape hatch
          </Kicker>
        </div>
        <GitPipeline at={r(92.3)} hatchAt={[r(94.69), r(95.63)]} seedAt={r(96.97)} mirrorsAt={r(99.85)} />
      </div>
    </AbsoluteFill>
  );
};

/** Seeds refresh in steps while main runs away from them, faster each time. */
const SeedDrift: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const f = Math.max(0, frame - at);
  const main = (t: number) => 30 + 400 * Math.min(1, Math.pow(t / 220, 1.7));
  const lastRefresh = Math.floor(f / 70) * 70;
  const seed = main(lastRefresh * 0.82);
  const m = main(f);
  return (
    <svg width={460} height={170}>
      <line x1={20} x2={440} y1={110} y2={110} stroke={GIT_LIGHT} strokeOpacity={0.4} strokeWidth={2} />
      {Array.from({ length: 24 }, (_, i) => 30 + i * 17.5)
        .filter((x) => x <= m)
        .map((x) => (
          <circle key={x} cx={x} cy={110} r={4} fill={C.neon} opacity={0.6} />
        ))}
      <rect x={seed} y={92} width={Math.max(0, m - seed)} height={36} fill={C.danger} opacity={0.18} />
      <line x1={seed} x2={seed} y1={70} y2={140} stroke={GIT_LIGHT} strokeWidth={4} />
      <text x={seed} y={160} textAnchor="middle" fontFamily={F.mono} fontSize={20} fill={GIT_LIGHT}>
        seed
      </text>
      <line x1={m} x2={m} y1={60} y2={140} stroke={C.neon} strokeWidth={4} />
      <text x={m} y={48} textAnchor="middle" fontFamily={F.mono} fontSize={20} fill={C.neon}>
        main
      </text>
    </svg>
  );
};

/** A blame gutter on a partial clone: rows whose objects never arrived. */
const BrokenBlame: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const missing = [2, 3, 5, 6];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, width: 440 }}>
      {Array.from({ length: 7 }, (_, i) => {
        const o = ramp(frame, at + i * 4, 8);
        const bad = missing.includes(i);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, opacity: o }}>
            <div
              style={{
                width: 150,
                fontFamily: F.mono,
                fontSize: 19,
                color: bad ? C.danger : C.gray,
              }}
            >
              {bad ? "?? missing" : `${(0x3f9c1 + i * 7919).toString(16)} · 2y`}
            </div>
            <div
              style={{
                height: 14,
                width: 90 + ((i * 53) % 180),
                borderRadius: 3,
                background: bad ? `${C.danger}55` : `${GIT_LIGHT}55`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

/** Disk and memory of one mirror, with the repository outgrowing both. */
const MirrorLimits: React.FC<{ at: number; addAt: number }> = ({ at, addAt }) => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [at, at + 60], [0.55, 1.12], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ width: 440, display: "flex", flexDirection: "column", gap: 22 }}>
      {["disk", "memory"].map((k, i) => {
        const v = Math.min(1, grow - i * 0.04);
        const over = v >= 0.99;
        return (
          <div key={k}>
            <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginBottom: 6 }}>{k}</div>
            <div style={{ position: "relative", height: 30, borderRadius: 6, background: C.panel, overflow: "hidden" }}>
              <div style={{ width: `${v * 100}%`, height: "100%", background: over ? C.danger : GIT_LIGHT }} />
            </div>
          </div>
        );
      })}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 4 }}>
        {Array.from({ length: 4 }, (_, i) => {
          const o = ramp(frame, addAt + i * 5, 8);
          return (
            <div key={i} style={{ position: "relative", opacity: o }}>
              <Icon name="server" size={50} color={GIT_LIGHT} />
              <div style={{ position: "absolute", right: -6, top: -6, opacity: ramp(frame, addAt + 30, 8) }}>
                <Icon name="cross" size={26} color={C.danger} strokeWidth={2.6} />
              </div>
            </div>
          );
        })}
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, opacity: ramp(frame, addAt) }}>+ more mirrors</span>
      </div>
    </div>
  );
};

export const ItGotWorse: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const panels = [
    { title: "Seeds drift", at: r(108.0), body: <SeedDrift at={r(108.3)} /> },
    { title: "Blame & diff break", at: r(110.2), body: <BrokenBlame at={r(110.5)} /> },
    { title: "Mirrors max out", at: r(112.8), body: <MirrorLimits at={r(113.2)} addAt={r(116.4)} /> },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
        <div style={{ position: "relative" }}>
          <StackedBars
            values={DAILY}
            share={DAILY_SHARE}
            kinds={[
              { label: "Pull requests", color: GIT },
              { label: "Antique", color: C.neon },
            ]}
            legend={false}
            max={32000}
            width={1620}
            height={200}
            drawAt={r(104.4)}
            drawDuration={off(2.4)}
          />
          <div style={{ position: "absolute", left: 0, top: 0, opacity: ramp(frame, r(105.4)) }}>
            <Kicker delay={r(105.4)} accent={C.gray}>
              merges per day
            </Kicker>
          </div>
        </div>
        <div style={{ display: "flex", gap: 40 }}>
          {panels.map((p) => {
            const o = ramp(frame, p.at);
            return (
              <div
                key={p.title}
                style={{
                  width: 520,
                  height: 430,
                  boxSizing: "border-box",
                  padding: 34,
                  borderRadius: 22,
                  background: C.panelSoft,
                  border: `2px solid ${C.danger}88`,
                  opacity: o,
                  translate: `0px ${(1 - o) * 22}px`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 34,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <Icon name="alert" size={36} color={C.danger} />
                  <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{p.title}</span>
                </div>
                {p.body}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const OneTrueCopy: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cx = 960;
  const cy = 560;
  const ring = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return { x: cx + Math.cos(a) * 560, y: cy + Math.sin(a) * 300 };
  });
  const central = ramp(frame, r(120.8), 24);
  const plane = ramp(frame, r(125.7), 12);
  const planeGone = ramp(frame, r(127.0), 20);
  const tax = ramp(frame, r(134.4), 14);

  const core = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <Icon name="database" size={64} color={C.neon} />
      <div style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>main</div>
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(128.53)}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {ring.map((p, i) => {
            const q = ring[(i + 1) % ring.length];
            return (
              <g key={i}>
                <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={GIT_LIGHT} strokeOpacity={0.4 * (1 - central)} strokeWidth={2} strokeDasharray="8 8" />
                <line
                  x1={p.x}
                  y1={p.y}
                  x2={p.x + (cx - p.x) * central}
                  y2={p.y + (cy - p.y) * central}
                  stroke={C.neon}
                  strokeOpacity={0.7}
                  strokeWidth={2.5}
                />
              </g>
            );
          })}
        </svg>
        {ring.map((p, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x - 50,
              top: p.y - 40,
              width: 100,
              height: 80,
              borderRadius: 14,
              background: C.bgDeep,
              border: `2px solid ${GIT_LIGHT}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: ramp(frame, i * 2, 10),
            }}
          >
            <Icon name="branch" size={40} color={GIT_LIGHT} />
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            left: cx - 170,
            top: cy - 110,
            width: 340,
            height: 220,
            borderRadius: 26,
            background: C.bgDeep,
            border: `3px solid ${C.neon}`,
            boxShadow: glow(C.neon, central),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            opacity: central,
          }}
        >
          <Icon name="database" size={70} color={C.neon} />
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>one true copy</div>
        </div>
        <div
          style={{
            position: "absolute",
            right: 120,
            top: 110,
            display: "flex",
            alignItems: "center",
            gap: 20,
            opacity: plane * (1 - planeGone * 0.75),
          }}
        >
          <Plane size={110} color={GIT_LIGHT} />
          <WifiOff size={54} />
          <div
            style={{
              position: "absolute",
              left: -10,
              right: -10,
              top: "50%",
              height: 5,
              background: C.danger,
              scale: `${planeGone} 1`,
              transformOrigin: "left center",
            }}
          />
        </div>
      </Phase>

      <Phase from={r(128.53)} to={r(137.91)}>
        <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 22 }}>
          {[
            { t: "agents", at: r(128.6) },
            { t: "CI jobs", at: r(129.5) },
            { t: "research runs", at: r(130.3) },
          ].map((c) => {
            const o = ramp(frame, c.at, 10);
            return (
              <div
                key={c.t}
                style={{
                  padding: "12px 30px",
                  borderRadius: 999,
                  border: `2px solid ${C.neon}`,
                  background: `${C.neon}14`,
                  fontFamily: F.bold,
                  fontSize: 32,
                  color: C.white,
                  opacity: o,
                  translate: `0px ${(1 - o) * 14}px`,
                }}
              >
                {c.t}
              </div>
            );
          })}
        </div>
        <AgentSwarm
          nodes={170}
          width={1560}
          height={620}
          revealAt={r(128.7)}
          revealOver={off(1.6)}
          core={core}
          coreRadius={110}
          pulseAt={r(131.7)}
          style={{ marginTop: 60 }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 70,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 24,
            opacity: tax,
            translate: `0px ${(1 - tax) * 16}px`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "16px 34px",
              borderRadius: 18,
              border: `2px dashed ${C.danger}`,
              background: C.bgDeep,
            }}
          >
            <Plane size={56} color={GIT_LIGHT} />
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>offline mode</span>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.danger }}>paid for · never used</span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const NewQuestion: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = ramp(frame, r(140.3), 12);
  const q = ramp(frame, r(141.3), 16);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 24, opacity: ramp(frame, r(139.3)) * (1 - q * 0.45) }}>
          <GitTag size={46} delay={r(139.3)} />
          <span style={{ fontFamily: F.bold, fontSize: 48, color: C.gray }}>keep git alive?</span>
          <div
            style={{
              position: "absolute",
              left: -14,
              right: -14,
              top: "52%",
              height: 5,
              borderRadius: 3,
              background: C.danger,
              scale: `${strike} 1`,
              transformOrigin: "left center",
            }}
          />
        </div>

        <div style={{ maxWidth: 1460, opacity: q, translate: `0px ${(1 - q) * 20}px`, textAlign: "center" }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 66,
              lineHeight: 1.25,
              color: C.white,
            }}
          >
            “If we designed source control with the fact that agents are{" "}
            <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>always online</span> in mind from the start,
            what would it look like?”
          </div>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 18, marginTop: 44 }}>
            <Brand name="anthropic" size={44} delay={r(141.8)} />
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>Anthropic engineering blog</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
