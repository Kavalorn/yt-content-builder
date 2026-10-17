import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE_IO, F, glow } from "../../shared/theme";
import { Brand, GIT, GIT_LIGHT, GitTag, ScionMark, ramp } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const Pillar: React.FC<{ n: string; label: string; lit: number; at: number }> = ({ n, label, lit, at }) => {
  const frame = useCurrentFrame();
  const o = ramp(frame, at);
  return (
    <div
      style={{
        position: "relative",
        width: 440,
        height: 150,
        borderRadius: 20,
        boxSizing: "border-box",
        padding: "0 34px",
        display: "flex",
        alignItems: "center",
        gap: 26,
        background: lit > 0 ? `${C.neon}12` : C.panelSoft,
        border: `2px solid ${lit > 0 ? C.neon : C.panel}`,
        boxShadow: lit > 0 ? glow(C.neon, 0.5 * lit) : "none",
        opacity: o * (0.5 + 0.5 * Math.max(lit, 0.2)),
        translate: `0px ${(1 - o) * 16}px`,
      }}
    >
      <div style={{ fontFamily: F.bold, fontSize: 70, color: lit > 0 ? C.neon : C.gray, opacity: 0.8 }}>{n}</div>
      <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{label}</div>
    </div>
  );
};

export const TwoIdeas: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cols = 8;
  const rows = 6;
  const cell = 48;
  const pitch = 58;
  const SX = 1060;
  const gridX = SX + 38;
  const gridY = 130;
  const clone = ramp(frame, r(150.8), 14);
  const cloneX = ramp(frame, r(150.8), 40, EASE_IO);
  const cross = ramp(frame, r(152.2), 10);

  const fetches = [
    { at: r(153.9), cell: 13 },
    { at: r(155.0), cell: 30 },
    { at: r(156.1), cell: 44 },
  ];
  const pulse = interpolate(frame % 40, [0, 20, 40], [0.4, 1, 0.4]);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60, marginTop: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          <ScionMark size={72} delay={r(146.2)} />
          <Pillar n="01" label="Always online" lit={ramp(frame, r(148.32))} at={r(146.6)} />
          <Pillar n="02" label="Asymmetry" lit={0} at={r(146.9)} />
        </div>

        <div style={{ position: "relative", width: 1600, height: 520, opacity: ramp(frame, r(149.0)) }}>
          {/* client */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 60,
              width: 420,
              height: 400,
              boxSizing: "border-box",
              padding: 30,
              borderRadius: 22,
              background: C.panelSoft,
              border: `2px solid ${C.teal}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Icon name="terminal" size={42} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>client</span>
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 70 }}>local cache</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 14 }}>
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} style={{ width: 70, height: 48, borderRadius: 8, border: `1.5px dashed ${GIT_LIGHT}`, opacity: 0.6 }} />
              ))}
            </div>
          </div>

          {/* link */}
          <svg width={1600} height={520} style={{ position: "absolute", inset: 0 }}>
            <line x1={420} x2={SX} y1={260} y2={260} stroke={C.teal} strokeWidth={3} strokeDasharray="10 9" strokeDashoffset={-frame * 2} />
          </svg>

          {/* server */}
          <div
            style={{
              position: "absolute",
              left: SX,
              top: 0,
              width: 540,
              height: 520,
              borderRadius: 24,
              background: C.bgDeep,
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.4),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "30px 38px" }}>
              <Icon name="server" size={42} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>server</span>
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 14, height: 14, borderRadius: 7, background: C.neon, boxShadow: glow(C.neon, pulse) }} />
                <span style={{ fontFamily: F.mono, fontSize: 20, color: C.neon }}>always on</span>
              </div>
            </div>
          </div>
          {Array.from({ length: cols * rows }, (_, i) => {
            const hit = fetches.find((f) => f.cell === i);
            const lit = hit ? ramp(frame, hit.at + 16, 8) : 0;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: gridX + (i % cols) * pitch,
                  top: gridY + Math.floor(i / cols) * pitch,
                  width: cell,
                  height: cell,
                  borderRadius: 7,
                  background: lit > 0 ? C.neon : `${C.teal}30`,
                  border: `1.5px solid ${C.teal}`,
                  boxShadow: lit > 0 ? glow(C.neon, 0.6) : "none",
                }}
              />
            );
          })}

          {/* the whole-repo download that does not happen */}
          <div
            style={{
              position: "absolute",
              left: gridX - cloneX * 640,
              top: gridY,
              width: cols * pitch,
              height: rows * pitch,
              borderRadius: 12,
              border: `2px dashed ${GIT_LIGHT}`,
              background: "rgba(140,152,162,0.10)",
              opacity: clone * (1 - ramp(frame, r(153.0), 14)),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 30, color: GIT_LIGHT }}>whole repo</span>
            <div style={{ position: "absolute", opacity: cross }}>
              <Icon name="cross" size={220} color={C.danger} strokeWidth={2} />
            </div>
          </div>

          {/* on-demand fetches: a request goes out, one blob comes back */}
          {fetches.map((f, k) => {
            const req = ramp(frame, f.at, 16, EASE_IO);
            const back = ramp(frame, f.at + 20, 22, EASE_IO);
            const fx = gridX + (f.cell % cols) * pitch;
            const fy = gridY + Math.floor(f.cell / cols) * pitch;
            const tx = 30 + k * 82;
            const ty = 60 + 30 + 158;
            return (
              <React.Fragment key={k}>
                <div
                  style={{
                    position: "absolute",
                    left: 420 + (SX - 420) * req - 9,
                    top: 251,
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    background: C.white,
                    opacity: req > 0 && req < 1 ? 1 : 0,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: fx + (tx - fx) * back,
                    top: fy + (ty - fy) * back,
                    width: back > 0.98 ? 70 : cell,
                    height: cell,
                    borderRadius: 8,
                    background: C.neon,
                    boxShadow: glow(C.neon, 0.6),
                    opacity: back > 0 ? 1 : 0,
                  }}
                />
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const POWERS: { label: string; icon: IconName }[] = [
  { label: "blame", icon: "eye" },
  { label: "file history", icon: "clock" },
  { label: "commits", icon: "check" },
  { label: "merges", icon: "branch" },
  { label: "rebases", icon: "repeat" },
];

const PowerChip: React.FC<{ label: string; icon: IconName; color: string; size?: number; o?: number }> = ({
  label,
  icon,
  color,
  size = 22,
  o = 1,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: `${size * 0.3}px ${size * 0.7}px`,
      borderRadius: 999,
      border: `1.5px solid ${color}`,
      background: `${color}18`,
      fontFamily: F.mono,
      fontSize: size,
      color: C.white,
      opacity: o,
      translate: `0px ${(1 - o) * 10}px`,
      whiteSpace: "nowrap",
    }}
  >
    <Icon name={icon} size={size * 1.1} color={color} strokeWidth={2} />
    {label}
  </div>
);

export const Asymmetry: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const left = ramp(frame, r(160.5));
  const right = ramp(frame, r(163.9));
  const chipAt = [r(166.2), r(167.5), r(168.6), r(169.5), r(170.4)];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 110, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(158.6)}>02 · deliberate asymmetry</Kicker>
      </div>
      <div style={{ display: "flex", alignItems: "stretch", gap: 70, marginTop: 70 }}>
        {/* git: every clone is a full server */}
        <div style={{ width: 760, opacity: left, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <GitTag size={48} delay={r(160.5)} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 360px)", gap: 24 }}>
            {Array.from({ length: 4 }, (_, i) => {
              const o = ramp(frame, r(160.8) + i * 4);
              return (
                <div
                  key={i}
                  style={{
                    padding: 20,
                    borderRadius: 18,
                    border: `2px solid ${GIT_LIGHT}`,
                    background: C.panelSoft,
                    opacity: o,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                    <Icon name="server" size={30} color={GIT_LIGHT} />
                    <span style={{ fontFamily: F.bold, fontSize: 24, color: C.white }}>clone {i + 1}</span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {POWERS.map((p) => (
                      <PowerChip key={p.label} label={p.label} icon={p.icon} color={GIT_LIGHT} size={17} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ width: 2, background: `linear-gradient(180deg, transparent, ${C.teal}, transparent)`, opacity: right }} />

        {/* Scion: one server thinks, thin clients ask */}
        <div style={{ width: 760, opacity: right, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <ScionMark size={48} delay={r(163.9)} />
          <div
            style={{
              width: 700,
              boxSizing: "border-box",
              padding: 26,
              borderRadius: 22,
              border: `3px solid ${C.neon}`,
              background: `${C.neon}0d`,
              boxShadow: glow(C.neon, 0.5),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
              <Icon name="server" size={40} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>server</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, minHeight: 110 }}>
              {POWERS.map((p, i) => (
                <PowerChip key={p.label} label={p.label} icon={p.icon} color={C.neon} size={26} o={ramp(frame, chipAt[i], 10)} />
              ))}
            </div>
          </div>
          <svg width={700} height={50}>
            {Array.from({ length: 6 }, (_, i) => (
              <line key={i} x1={350} y1={0} x2={60 + i * 116} y2={50} stroke={C.teal} strokeWidth={2} strokeDasharray="6 6" />
            ))}
          </svg>
          <div style={{ display: "flex", gap: 16, marginTop: -30 }}>
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                style={{
                  width: 100,
                  height: 60,
                  borderRadius: 10,
                  border: `2px solid ${C.teal}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: ramp(frame, r(164.4) + i * 2),
                }}
              >
                <Icon name="terminal" size={30} color={C.teal} />
              </div>
            ))}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: -12 }}>thin clients</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const ThinClient: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const parts: { icon: IconName; label: string; at: number }[] = [
    { icon: "layers", label: "bounded cache", at: r(174.0) },
    { icon: "folder", label: "files on disk", at: r(175.5) },
    { icon: "eye", label: "edit watcher", at: r(176.7) },
  ];
  const meters = [
    { label: "local compute", at: r(178.6) },
    { label: "local data", at: r(180.6) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
        <div
          style={{
            width: 620,
            boxSizing: "border-box",
            padding: 40,
            borderRadius: 26,
            border: `2px solid ${C.neon}`,
            background: C.panelSoft,
            boxShadow: glow(C.neon, 0.3),
            opacity: ramp(frame, r(172.2)),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 34 }}>
            <Icon name="terminal" size={50} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 42, color: C.white, fontWeight: 700 }}>scn</span>
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginLeft: 6 }}>client</span>
          </div>
          {parts.map((p) => {
            const o = ramp(frame, p.at);
            return (
              <div
                key={p.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  padding: "20px 24px",
                  marginTop: 16,
                  borderRadius: 16,
                  background: C.bgDeep,
                  border: `1.5px solid ${C.teal}`,
                  opacity: o,
                  translate: `${(1 - o) * -20}px 0px`,
                }}
              >
                <Icon name={p.icon} size={46} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{p.label}</span>
                {p.label === "bounded cache" ? (
                  <div style={{ marginLeft: "auto", position: "relative", width: 120, height: 18, borderRadius: 4, background: C.panel }}>
                    <div style={{ width: `${60 * o}%`, height: "100%", borderRadius: 4, background: C.neon }} />
                    <div style={{ position: "absolute", right: 0, top: -8, bottom: -8, width: 3, background: C.white }} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 60, width: 700 }}>
          {meters.map((m) => {
            const o = ramp(frame, m.at);
            const shrink = ramp(frame, m.at + 8, 24, EASE_IO);
            return (
              <div key={m.label} style={{ opacity: o }}>
                <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white, marginBottom: 20 }}>{m.label}</div>
                {[
                  { who: "git clone", w: 1, color: GIT },
                  { who: "scn", w: 1 - shrink * 0.9, color: C.neon },
                ].map((b) => (
                  <div key={b.who} style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 14 }}>
                    <span style={{ width: 150, fontFamily: F.mono, fontSize: 24, color: C.gray }}>{b.who}</span>
                    <div style={{ flex: 1, height: 34, borderRadius: 8, background: C.panel }}>
                      <div
                        style={{
                          width: `${b.w * 100}%`,
                          height: "100%",
                          borderRadius: 8,
                          background: b.color,
                          boxShadow: b.color === C.neon ? glow(C.neon, 0.5) : "none",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Step: React.FC<{ label: string; color: string; o: number; struck?: number; ghost?: boolean }> = ({
  label,
  color,
  o,
  struck = 0,
  ghost = false,
}) => (
  <div
    style={{
      position: "relative",
      padding: "18px 30px",
      borderRadius: 14,
      border: `2px ${ghost ? "dashed" : "solid"} ${color}`,
      background: ghost ? "transparent" : `${color}14`,
      fontFamily: F.bold,
      fontSize: 32,
      color: ghost ? C.gray : C.white,
      opacity: o,
      whiteSpace: "nowrap",
    }}
  >
    {label}
    {struck > 0 ? (
      <div
        style={{
          position: "absolute",
          left: -8,
          right: -8,
          top: "50%",
          height: 5,
          borderRadius: 3,
          background: C.danger,
          scale: `${struck} 1`,
          transformOrigin: "left center",
        }}
      />
    ) : null}
  </div>
);

const Arrow: React.FC<{ color: string; o: number }> = ({ color, o }) => (
  <svg width={60} height={30} style={{ opacity: o }}>
    <path d="M2,15 H50 M40,5 L52,15 L40,25" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
  </svg>
);

export const ServerCommits: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const g = ramp(frame, r(183.3));
  const s = ramp(frame, r(184.8));
  const push = ramp(frame, r(187.7), 12);
  const change = ramp(frame, r(189.4), 18);
  const repo = ramp(frame, r(191.0), 18);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 40, width: 1500 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 200, opacity: g }}>
            <GitTag size={40} delay={r(183.3)} />
          </div>
          <Step label="edit" color={GIT_LIGHT} o={g} />
          <Arrow color={GIT_LIGHT} o={g} />
          <Step label="commit" color={GIT_LIGHT} o={g} />
          <Arrow color={GIT_LIGHT} o={g} />
          <Step label="push" color={GIT_LIGHT} o={g} />
          <Arrow color={GIT_LIGHT} o={g} />
          <Step label="server" color={GIT_LIGHT} o={g} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 200, opacity: s }}>
            <ScionMark size={40} delay={r(184.8)} />
          </div>
          <Step label="edit" color={C.neon} o={s} />
          <Arrow color={C.neon} o={s} />
          <Step label="commit on the server" color={C.neon} o={s} />
          <div style={{ width: 30 }} />
          <Step label="push" color={C.gray} o={ramp(frame, r(186.9))} struck={push} ghost />
        </div>

        <div style={{ height: 2, background: C.panel, margin: "30px 0 10px" }} />

        <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, opacity: change }}>cost of one commit</div>
        {[
          { label: "size of the change", w: 0.07, color: C.neon, o: change, struck: 0 },
          { label: "size of the repository", w: 1, color: GIT, o: repo, struck: ramp(frame, r(191.6), 12) },
        ].map((b) => (
          <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 24, opacity: b.o }}>
            <span style={{ width: 360, fontFamily: F.mono, fontSize: 26, color: b.color === C.neon ? C.neon : C.gray }}>
              {b.label}
            </span>
            <div style={{ position: "relative", flex: 1, height: 44 }}>
              <div
                style={{
                  width: `${b.w * 100 * b.o}%`,
                  height: "100%",
                  borderRadius: 8,
                  background: b.color,
                  boxShadow: b.color === C.neon ? glow(C.neon, 0.6) : "none",
                }}
              />
              {b.struck > 0 ? (
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: "50%",
                    height: 5,
                    background: C.danger,
                    scale: `${b.struck} 1`,
                    transformOrigin: "left center",
                  }}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const NoCheckout: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const req = ramp(frame, r(195.4), 16, EASE_IO);
  const resp = ramp(frame, r(196.4), 16, EASE_IO);
  const strike = ramp(frame, r(198.3), 12);

  // automated bisect over a run of commits: the window halves until one is left
  const commits = 24;
  const bad = 15;
  const windows: [number, number][] = [
    [0, 24],
    [12, 24],
    [12, 18],
    [15, 18],
    [15, 16],
  ];
  const step = Math.max(
    0,
    Math.min(windows.length - 1, Math.floor((frame - r(200.4)) / 14)),
  );
  const started = frame >= r(200.4);
  const [lo, hi] = windows[step];
  const found = ramp(frame, r(200.4) + 14 * (windows.length - 1), 10);
  const revert = ramp(frame, r(203.2), 16);
  const diff = [
    { t: "@@ scion-cache/tier.rs", c: C.gray },
    { t: "- read(blob, disk)", c: C.danger },
    { t: "+ read(blob, memory)", c: C.neon },
    { t: "+ evict_lru(tier)", c: C.neon },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(199.54)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: ramp(frame, r(192.6)) }}>
            <div
              style={{
                padding: "14px 28px",
                borderRadius: 14,
                border: `2px dashed ${GIT_LIGHT}`,
                fontFamily: F.mono,
                fontSize: 28,
                color: GIT_LIGHT,
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <Icon name="folder" size={34} color={GIT_LIGHT} />
              working copy
            </div>
            <span style={{ fontFamily: F.mono, fontSize: 28, color: C.neon }}>optional</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
            <div
              style={{
                width: 300,
                padding: 28,
                borderRadius: 20,
                border: `2px solid ${C.teal}`,
                background: C.panelSoft,
                opacity: ramp(frame, r(194.5)),
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <Icon name="bolt" size={46} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>CI job</span>
            </div>
            <svg width={300} height={120} style={{ opacity: ramp(frame, r(195.2)) }}>
              <line x1={10} x2={290} y1={40} y2={40} stroke={C.teal} strokeWidth={2} />
              <line x1={10} x2={290} y1={84} y2={84} stroke={C.teal} strokeWidth={2} />
              <circle cx={10 + 280 * req} cy={40} r={9} fill={C.white} opacity={req > 0 && req < 1 ? 1 : 0} />
              <circle cx={290 - 280 * resp} cy={84} r={9} fill={C.neon} opacity={resp > 0 && resp < 1 ? 1 : 0} />
              <text x={150} y={26} textAnchor="middle" fontFamily={F.mono} fontSize={22} fill={C.white}>
                GET diff
              </text>
            </svg>
            <div
              style={{
                width: 300,
                padding: 28,
                borderRadius: 20,
                border: `3px solid ${C.neon}`,
                background: `${C.neon}10`,
                boxShadow: glow(C.neon, 0.4),
                opacity: ramp(frame, r(195.0)),
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <Icon name="server" size={46} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Scion API</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
            <div
              style={{
                width: 640,
                padding: 26,
                borderRadius: 16,
                background: C.bgDeep,
                border: `1.5px solid ${C.panel}`,
                opacity: ramp(frame, r(196.9)),
              }}
            >
              {diff.map((d, i) => (
                <div key={d.t} style={{ fontFamily: F.mono, fontSize: 28, color: d.c, lineHeight: 1.6, opacity: ramp(frame, r(196.9) + i * 3, 8) }}>
                  {d.t}
                </div>
              ))}
            </div>
            <div style={{ position: "relative", opacity: ramp(frame, r(198.1)) }}>
              <span style={{ fontFamily: F.bold, fontSize: 52, color: C.gray }}>checkout</span>
              <div
                style={{
                  position: "absolute",
                  left: -10,
                  right: -10,
                  top: "52%",
                  height: 6,
                  borderRadius: 3,
                  background: C.danger,
                  scale: `${strike} 1`,
                  transformOrigin: "left center",
                }}
              />
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(199.54)} to={r(204.96)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Brand name="anthropic" size={60} delay={r(199.6)} />
            <Kicker delay={r(199.8)}>automated bisect + revert</Kicker>
          </div>
          <div style={{ position: "relative", display: "flex", gap: 14 }}>
            {Array.from({ length: commits + 1 }, (_, i) => {
              const isRevert = i === commits;
              const inWin = started && i >= lo && i < hi;
              const isBad = i === bad && found > 0;
              const o = isRevert ? revert : ramp(frame, r(199.7) + i, 8);
              const col = isRevert ? C.neon : isBad ? C.danger : inWin ? C.white : GIT_LIGHT;
              return (
                <div
                  key={i}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    border: `3px solid ${col}`,
                    background: isBad || isRevert ? `${col}55` : "transparent",
                    boxShadow: isBad || isRevert ? glow(col, 0.7) : "none",
                    opacity: o * (started && !inWin && !isBad && !isRevert ? 0.35 : 1),
                    marginLeft: isRevert ? 30 : 0,
                  }}
                />
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 70, fontFamily: F.mono, fontSize: 30 }}>
            <span style={{ color: C.danger, opacity: found }}>bad commit found</span>
            <span style={{ color: C.neon, opacity: revert }}>reverted</span>
            <span style={{ color: C.gray, opacity: ramp(frame, r(201.0)) }}>checkouts: 0</span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const SparseVirtual: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const dirs = ["api/", "cache/", "client/", "docs/", "server/", "tools/"];
  const files = 5;
  const sparseDir = 1;
  const reads = [
    { d: 4, f: 1, at: r(207.9) },
    { d: 2, f: 3, at: r(208.4) },
    { d: 5, f: 0, at: r(208.9) },
  ];
  const sparse = ramp(frame, r(206.9), 14);
  let paid = 0;
  const tiles = dirs.map((_, d) =>
    Array.from({ length: files }, (__, f) => {
      const read = reads.find((x) => x.d === d && x.f === f);
      const on = d === sparseDir ? sparse : read ? ramp(frame, read.at, 10) : 0;
      paid += on;
      return on;
    }),
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(210.6)}>
        <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
          <div style={{ display: "flex", gap: 22 }}>
            {dirs.map((d, di) => (
              <div key={d} style={{ display: "flex", flexDirection: "column", gap: 12, opacity: ramp(frame, r(205.1) + di * 2) }}>
                <div style={{ fontFamily: F.mono, fontSize: 24, color: di === sparseDir && sparse > 0 ? C.neon : C.gray, marginBottom: 6 }}>
                  {d}
                </div>
                {tiles[di].map((on, fi) => (
                  <div
                    key={fi}
                    style={{
                      width: 130,
                      height: 72,
                      borderRadius: 10,
                      border: `2px ${on > 0.5 ? "solid" : "dashed"} ${on > 0.5 ? C.neon : GIT}`,
                      background: on > 0 ? `rgba(21,242,214,${on * 0.22})` : "transparent",
                      boxShadow: on > 0.5 ? glow(C.neon, 0.4) : "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name="file" size={32} color={on > 0.5 ? C.neon : GIT} />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 30, width: 360 }}>
            {[
              { t: "sparse", sub: "only the folders asked for", at: r(206.9) },
              { t: "virtual", sub: "files appear when read", at: r(207.8) },
            ].map((m) => (
              <div key={m.t} style={{ opacity: ramp(frame, m.at) }}>
                <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>{m.t}</div>
                <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, marginTop: 4 }}>{m.sub}</div>
              </div>
            ))}
            <div style={{ marginTop: 30, opacity: ramp(frame, r(208.7)) }}>
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>paid for</div>
              <div style={{ fontFamily: F.bold, fontSize: 64, color: C.white, fontVariantNumeric: "tabular-nums" }}>
                {Math.round(paid)} <span style={{ color: C.gray, fontSize: 40 }}>/ {dirs.length * files} files</span>
              </div>
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(210.6)} to={r(216.56)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <div style={{ display: "flex", gap: 260 }}>
            {[
              { name: "google" as const, label: "Piper", at: r(210.7) },
              { name: "meta" as const, label: "Sapling", at: r(211.6) },
            ].map((b) => (
              <div key={b.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
                <Brand name={b.name} size={110} delay={b.at} />
                <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white, opacity: ramp(frame, b.at + 4) }}>{b.label}</div>
              </div>
            ))}
          </div>
          <svg width={900} height={160} style={{ opacity: ramp(frame, r(213.6)) }}>
            {[200, 700].map((x) => (
              <path
                key={x}
                d={`M${x},0 C${x},90 450,60 450,150`}
                fill="none"
                stroke={C.teal}
                strokeWidth={3}
                strokeDasharray="10 9"
                strokeDashoffset={-frame * 2}
              />
            ))}
          </svg>
          <ScionMark size={84} delay={r(213.9)} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const teaser = ramp(frame, r(220.4), 10);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard pressAt={r(219.4)} delay={r(216.7)} />
      <div style={{ position: "absolute", bottom: 150, display: "flex", flexDirection: "column", gap: 12, width: 560, opacity: teaser }}>
        {[1, 0.6, 0.85].map((w, i) => {
          const shrink = ramp(frame, r(220.7) + i * 4, 18, EASE_IO);
          return (
            <div key={i} style={{ height: 14, borderRadius: 4, background: C.panel }}>
              <div
                style={{
                  width: `${w * (1 - shrink * 0.9) * 100}%`,
                  height: "100%",
                  borderRadius: 4,
                  background: shrink > 0.5 ? C.neon : GIT_LIGHT,
                  boxShadow: shrink > 0.5 ? glow(C.neon, 0.4) : "none",
                }}
              />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
