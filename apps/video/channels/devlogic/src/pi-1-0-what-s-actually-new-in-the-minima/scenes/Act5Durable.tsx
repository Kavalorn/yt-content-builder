import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { IdeaWall } from "../../shared/IdeaWall";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { WALL_KEEP } from "../components/FeatureLog";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Pi Durable owns violet for the whole act: Pi stays neon, its sibling never borrows it. */
const VIOLET = C.minimax;

/* ── Mismatch ───────────────────────────────────────────────────── */

const Wish: React.FC<{ at: number; labelAt: number; icon: IconName; label: string; style: React.CSSProperties }> = ({
  at,
  labelAt,
  icon,
  label,
  style,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const l = interpolate(frame, [labelAt, labelAt + 10], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        width: 480,
        height: 200,
        borderRadius: 20,
        border: `3px dashed ${C.qwen}`,
        background: `${C.qwen}12`,
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "0 34px",
        opacity: e,
        translate: `0px ${(1 - e) * -40}px`,
        ...style,
      }}
    >
      <Icon name={icon} size={64} color={C.qwen} />
      <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white, opacity: l, lineHeight: 1.1 }}>{label}</span>
    </div>
  );
};

const SURFACES: { icon: IconName; label: string }[] = [
  { icon: "globe", label: "Web" },
  { icon: "chat", label: "Chat" },
  { icon: "phone", label: "Mobile" },
  { icon: "link", label: "API" },
  { icon: "server", label: "Backend" },
];

export const Mismatch: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const longAt = r(304.6);
  const long = interpolate(frame, [longAt, longAt + 60], [0, 1], { ...clamp, easing: EASE });
  const shortBar = interpolate(frame, [longAt, longAt + 16], [0, 1], { ...clamp, easing: EASE });
  const durAt = r(308.18);
  const dur = interpolate(frame, [durAt, durAt + 14], [0, 1], { ...clamp, easing: EASE });
  const barTone = dur > 0.5 ? VIOLET : C.qwen;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(302.46) + 8}>
        <div style={{ position: "absolute", top: 90, width: "100%", display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(290.42)}>a mismatch</Kicker>
        </div>
        <div style={{ position: "relative", width: 1500, height: 760 }}>
          <Reveal delay={r(290.6)} y={20} style={{ position: "absolute", left: 430, top: 170 }}>
            <div
              style={{
                width: 640,
                height: 420,
                borderRadius: 24,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}0c`,
                boxShadow: glow(C.neon, 0.5),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 28,
              }}
            >
              <span style={{ fontFamily: F.display, fontSize: 110, color: C.white, textShadow: textGlow(C.neon, 0.5) }}>Pi</span>
              <div style={{ display: "flex", gap: 18 }}>
                {["coding agent", "terminal"].map((c) => (
                  <span
                    key={c}
                    style={{ fontFamily: F.mono, fontSize: 26, color: C.neon, border: `1px solid ${C.neon}88`, padding: "8px 18px", borderRadius: 10 }}
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
          <Wish at={r(294.1)} labelAt={r(297.6)} icon="sparkle" label="Beyond coding" style={{ left: 60, top: 60 }} />
          <Wish at={r(294.5)} labelAt={r(299.4)} icon="globe" label="Beyond the terminal" style={{ left: 940, top: 480 }} />
        </div>
      </Phase>

      <Phase from={r(302.46)} to={r(310.8) + 2} style={{ flexDirection: "column", gap: 80 }}>
        <div style={{ display: "flex", gap: 40 }}>
          {SURFACES.map((s, i) => (
            <Reveal key={s.label} delay={r(302.6) + i * 4} y={20}>
              <div
                style={{
                  width: 230,
                  height: 190,
                  borderRadius: 20,
                  border: `1px solid ${C.teal}88`,
                  background: `${C.panel}cc`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 16,
                }}
              >
                <Icon name={s.icon} size={64} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{s.label}</span>
              </div>
            </Reveal>
          ))}
        </div>

        <div style={{ width: 1500, display: "flex", flexDirection: "column", gap: 26, opacity: shortBar }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <span style={{ width: 300, fontFamily: F.mono, fontSize: 26, color: C.gray }}>terminal session</span>
            <div style={{ width: 300, height: 44, borderRadius: 8, background: `${C.gray}44`, transform: `scaleX(${shortBar})`, transformOrigin: "left" }} />
            <Icon name="cross" size={34} color={C.gray} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <span style={{ width: 300, fontFamily: F.mono, fontSize: 26, color: barTone }}>long-running task</span>
            <div
              style={{
                width: 1170,
                height: 44,
                borderRadius: 8,
                background: `linear-gradient(90deg, ${barTone}cc, ${barTone}55)`,
                boxShadow: glow(barTone, 0.5),
                transform: `scaleX(${long})`,
                transformOrigin: "left",
              }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", paddingLeft: 324, fontFamily: F.mono, fontSize: 22, color: C.gray }}>
            <span>minutes</span>
            <span>hours</span>
            <span>days</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            opacity: dur,
            translate: `0px ${(1 - dur) * 18}px`,
          }}
        >
          <Icon name="shield" size={60} color={VIOLET} />
          <span style={{ fontFamily: F.display, fontSize: 72, color: C.white, textShadow: textGlow(VIOLET, 0.8) }}>durable</span>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── Didn't cram ────────────────────────────────────────────────── */

export const DidntCram: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const nameAt = r(314.48);
  const name = interpolate(frame, [nameAt, nameAt + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 30 }}>
      <BranchFork
        trunk={{ label: "What people wanted", sub: "long-running · any surface", accent: C.qwen }}
        branches={[
          { label: "Cram it into Pi", sub: "the easy move", accent: C.danger },
          { label: "A separate package", sub: "Pi stays lean", accent: VIOLET },
        ]}
        active={1}
        activeAt={r(313.64)}
        delay={r(310.9)}
        width={1560}
        height={500}
        nodeWidth={460}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: name, translate: `0px ${(1 - name) * 24}px` }}>
        <span style={{ fontFamily: F.display, fontSize: 120, color: C.white, textShadow: textGlow(VIOLET, 1) }}>Pi Durable</span>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 28,
            color: VIOLET,
            border: `1px solid ${VIOLET}`,
            padding: "8px 18px",
            borderRadius: 10,
            letterSpacing: 2,
          }}
        >
          EXPERIMENTAL
        </span>
      </div>
    </AbsoluteFill>
  );
};

/* ── Pi Durable ─────────────────────────────────────────────────── */

const Steerer: React.FC<{ at: number; icon: IconName; label: string; sub: string }> = ({ at, icon, label, sub }) => (
  <Reveal delay={at} y={20}>
    <div
      style={{
        width: 360,
        padding: "34px 30px",
        borderRadius: 20,
        border: `1px solid ${VIOLET}aa`,
        background: `${VIOLET}10`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
      }}
    >
      <Icon name={icon} size={70} color={VIOLET} />
      <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{label}</span>
      <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{sub}</span>
    </div>
  </Reveal>
);

const SteerLines: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const d = interpolate(frame, [at, at + 24], [0, 1], { ...clamp, easing: EASE });
  const len = 520;
  return (
    <svg width={1500} height={420} style={{ position: "absolute", left: 0, top: 0 }}>
      {[
        "M 362 210 C 480 210, 560 190, 652 190",
        "M 1138 210 C 1020 210, 940 190, 848 190",
      ].map((p) => (
        <path
          key={p}
          d={p}
          fill="none"
          stroke={VIOLET}
          strokeWidth={4}
          strokeDasharray={len}
          strokeDashoffset={len * (1 - d)}
          style={{ filter: `drop-shadow(0 0 8px ${VIOLET})` }}
        />
      ))}
    </svg>
  );
};

export const PiDurable: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stretchAt = r(328.6);
  const stretch = interpolate(frame, [stretchAt, stretchAt + 30], [0.36, 1], { ...clamp, easing: EASE });
  const leanAt = r(330.7);
  const lean = interpolate(frame, [leanAt, leanAt + 12], [0, 1], clamp);
  const runAt = r(318.6);
  const run = interpolate(frame, [runAt, runAt + 200], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(326.06) + 8} style={{ flexDirection: "column", gap: 40 }}>
        <Reveal delay={r(318.3)} y={20}>
          <div
            style={{
              width: 1000,
              padding: "26px 36px",
              borderRadius: 20,
              border: `1px solid ${VIOLET}`,
              background: `${VIOLET}12`,
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Icon name="clock" size={44} color={VIOLET} />
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Long-running agent app</span>
              <span style={{ marginLeft: "auto", fontFamily: F.mono, fontSize: 22, color: VIOLET }}>running</span>
            </div>
            <div style={{ height: 14, borderRadius: 7, background: `${C.bgDeep}cc`, overflow: "hidden" }}>
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  background: `linear-gradient(90deg, ${VIOLET}, ${VIOLET}66)`,
                  transform: `scaleX(${run})`,
                  transformOrigin: "left",
                }}
              />
            </div>
          </div>
        </Reveal>
        <div style={{ position: "relative", width: 1500, height: 420, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <SteerLines at={r(324.4)} />
          <Steerer at={r(321.9)} icon="sliders" label="Builders" sub="who make it" />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <VoiceOrb accent={VIOLET} size={190} delay={r(318.8)} />
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>the intelligence</span>
          </div>
          <Steerer at={r(323.2)} icon="users" label="Users" sub="who use it" />
        </div>
      </Phase>

      <Phase from={r(326.06)} to={r(332.92) + 2} style={{ flexDirection: "column", gap: 60 }}>
        <div style={{ display: "flex", gap: 24 }}>
          {["minimal", "supermalleable"].map((p, i) => (
            <Reveal key={p} delay={r(326.3) + i * 14} y={14}>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: C.white,
                  padding: "10px 26px",
                  borderRadius: 999,
                  border: `1px solid ${C.gray}88`,
                }}
              >
                {p}
              </span>
            </Reveal>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 44, width: 1500 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <span style={{ width: 400, fontFamily: F.display, fontSize: 60, color: C.white }}>Pi</span>
            <div style={{ width: 380, height: 96, borderRadius: 16, background: `${C.neon}2a`, border: `2px solid ${C.neon}`, boxShadow: glow(C.neon, 0.6) }} />
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 30,
                color: C.neon,
                opacity: lean,
                translate: `0px ${(1 - lean) * 10}px`,
              }}
            >
              stays lean
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <span style={{ width: 400, fontFamily: F.display, fontSize: 60, color: C.white, whiteSpace: "nowrap" }}>Pi Durable</span>
            <div
              style={{
                width: 1060,
                height: 96,
                borderRadius: 16,
                background: `linear-gradient(90deg, ${VIOLET}55, ${VIOLET}22)`,
                border: `2px solid ${VIOLET}`,
                boxShadow: glow(VIOLET, 0.6),
                transform: `scaleX(${stretch})`,
                transformOrigin: "left",
              }}
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── Get it ─────────────────────────────────────────────────────── */

export const GetIt: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const licAt = r(341.72);
  const lic = interpolate(frame, [licAt, licAt + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", gap: 40 }}>
        <FeatureCard
          icon={<Icon name="download" size={56} color={C.neon} />}
          title="Pi 1.0"
          value="1 command"
          sub="in the terminal"
          delay={r(333.1)}
          width={520}
          height={430}
        />
        <FeatureCard
          icon={<Icon name="cpu" size={56} color={C.neon} />}
          title="Pi 1.0 · Windows"
          value="PowerShell"
          sub="a one-liner"
          delay={r(335.4)}
          width={520}
          height={430}
        />
        <FeatureCard
          icon={<Icon name="layers" size={56} color={VIOLET} />}
          title="Pi Durable"
          value="npm"
          sub="a package"
          accent={VIOLET}
          delay={r(338.74)}
          width={520}
          height={430}
        />
      </div>
      <div style={{ display: "flex", gap: 30, opacity: lic, translate: `0px ${(1 - lic) * 20}px` }}>
        {[
          ["check", "MIT licensed"],
          ["eye", "open source"],
        ].map(([icon, label]) => (
          <div
            key={label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "16px 36px",
              borderRadius: 999,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}14`,
              boxShadow: glow(C.neon, 0.5),
            }}
          >
            <Icon name={icon as IconName} size={40} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{label}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ── The lesson ─────────────────────────────────────────────────── */

export const TheLesson: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const homeAt = r(350.54);
  const drop = interpolate(frame, [homeAt + 30, homeAt + 52], [0, 1], { ...clamp, easing: EASE });
  const noAt = r(355.2);
  const no = interpolate(frame, [r(357.3), r(357.3) + 14], [0, 1], { ...clamp, easing: EASE });
  const caret = Math.floor(frame / 15) % 2 === 0 ? 1 : 0.15;

  return (
    <AbsoluteFill>
      <Phase from={0} to={homeAt + 8}>
        <div style={{ position: "absolute", top: 70, width: "100%", display: "flex", justifyContent: "center" }}>
          <Kicker delay={4}>the lesson</Kicker>
        </div>
        <IdeaWall
          keep={WALL_KEEP}
          throwAt={6}
          throwOver={30}
          keepAt={r(347.08)}
          fallAt={r(348.86)}
          fallOver={36}
          keepLabel="made it in"
          pileLabel="tried and dropped"
          width={1640}
          height={830}
          style={{ marginTop: 60 }}
        />
      </Phase>

      <Phase from={homeAt} to={noAt + 8} style={{ flexDirection: "row", gap: 90, alignItems: "flex-end" }}>
        {[
          { name: "Pi", tone: C.neon, sub: "the one that works" },
          { name: "Pi Durable", tone: VIOLET, sub: "its own home" },
        ].map((h, i) => (
          <Reveal key={h.name} delay={homeAt + 4 + i * 8} y={30}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
              <div
                style={{
                  position: "relative",
                  width: i === 0 ? 520 : 680,
                  height: 460,
                  borderRadius: 26,
                  border: `2px solid ${h.tone}`,
                  background: `${h.tone}10`,
                  boxShadow: glow(h.tone, 0.6),
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: 40,
                }}
              >
                {i === 1 ? (
                  <div
                    style={{
                      width: 560,
                      height: 200,
                      borderRadius: 18,
                      border: `2px solid ${VIOLET}`,
                      background: `${VIOLET}22`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 22,
                      opacity: drop,
                      translate: `0px ${(1 - drop) * -260}px`,
                    }}
                  >
                    {(["globe", "clock", "users"] as const).map((n) => (
                      <Icon key={n} name={n} size={60} color={VIOLET} />
                    ))}
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
                    <Icon name="check" size={90} color={C.neon} />
                    <span style={{ fontFamily: F.mono, fontSize: 26, color: C.neon }}>unchanged</span>
                  </div>
                )}
              </div>
              <span style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>{h.name}</span>
              <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{h.sub}</span>
            </div>
          </Reveal>
        ))}
      </Phase>

      <Phase from={noAt} to={r(359.5) + 2} style={{ flexDirection: "column", gap: 30 }}>
        <Reveal delay={noAt + 4} y={14}>
          <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 6 }}>THE HARDEST FEATURE</span>
        </Reveal>
        <div style={{ display: "flex", alignItems: "center", gap: 40, opacity: no, translate: `0px ${(1 - no) * 30}px` }}>
          <span style={{ fontFamily: F.mono, fontSize: 200, color: C.neon, textShadow: textGlow(C.neon, 1) }}>❯</span>
          <span style={{ fontFamily: F.display, fontSize: 300, lineHeight: 1, color: C.white, textShadow: textGlow(C.neon, 1.2) }}>no</span>
          <span style={{ width: 40, height: 230, background: C.neon, opacity: caret, boxShadow: glow(C.neon, 1) }} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
