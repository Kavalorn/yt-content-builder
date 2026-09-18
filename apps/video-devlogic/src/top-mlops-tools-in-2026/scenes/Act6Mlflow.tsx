import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ToolMark } from "../components/ToolMark";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

const COMPONENTS = [
  { key: "Tracking", sub: "runs · parameters · metrics", icon: "flask" as const },
  { key: "Projects", sub: "code that runs the same elsewhere", icon: "box" as const },
  { key: "Model packaging", sub: "a standard wrapper", icon: "layers" as const },
  { key: "Registry", sub: "versions · promotion stages", icon: "branch" as const },
];

const ComponentBlock: React.FC<{
  index: number;
  delay: number;
  detached?: number;
  dim?: number;
}> = ({ index, delay, detached = 0, dim = 0 }) => {
  const c = COMPONENTS[index];
  return (
    <Reveal delay={delay} y={18}>
      <div
        style={{
          width: 350,
          padding: 30,
          borderRadius: 16,
          border: `1px solid ${C.neon}${detached > 0.5 ? "aa" : "55"}`,
          background: `${C.neon}0D`,
          boxShadow: detached > 0.5 ? glow(C.neon, 0.5) : "none",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          opacity: 1 - dim * 0.7,
          translate: `0px ${detached * -14}px`,
        }}
      >
        <Icon name={c.icon} size={30} color={C.neon} />
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, lineHeight: 1.15 }}>
          {c.key}
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 1 }}>
          {c.sub}
        </div>
      </div>
    </Reveal>
  );
};

/** The name, and the one property that decides everything after it. */
export const MlflowOpenSource: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(438.14)}>The one you have already heard of</Kicker>

      <div style={{ height: 54 }} />

      <ToolMark tool="mlflow" delay={r(440.74)} size={96} role={null} />

      <div style={{ height: 40 }} />

      <div style={{ display: "flex", gap: 18 }}>
        <Chip delay={r(442.08)} accent={C.neon} size={28} solid>
          open source
        </Chip>
        <Chip delay={r(444.24)} accent={C.neon} size={28}>
          four components
        </Chip>
      </div>

      <div style={{ height: 44 }} />

      {/* the thing it is explicitly not */}
      <Reveal delay={r(446.12)} y={16}>
        <div
          style={{
            width: 620,
            padding: "26px 0",
            borderRadius: 14,
            border: `1px dashed ${C.gray}44`,
            textAlign: "center",
            fontFamily: F.regular,
            fontSize: 28,
            color: `${C.gray}88`,
          }}
        >
          not one block
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Four cards on four names. */
export const FourComponents: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 24 }}>
        <ComponentBlock index={0} delay={r(447.14)} />
        <ComponentBlock index={1} delay={r(450.02)} />
        <ComponentBlock index={2} delay={r(453.94)} />
        <ComponentBlock index={3} delay={r(457.92)} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The same four blocks, minus the one a lot of teams never install.
 *
 * The registry does not vanish — it dims and keeps its slot. A missing block
 * would say the product is incomplete; a dimmed one says you did not take that
 * piece, which is the sentence being spoken.
 */
export const GenuinelySeparable: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const apart = interpolate(frame, [r(462.22), r(462.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const off = interpolate(frame, [r(467.14), r(467.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
        <ComponentBlock index={0} delay={r(460.88)} detached={apart} />
        <ComponentBlock index={1} delay={r(460.98)} detached={apart} />
        <ComponentBlock index={2} delay={r(461.08)} detached={apart} />
        <ComponentBlock index={3} delay={r(461.18)} detached={apart} dim={off} />
      </div>

      <div style={{ height: 64 }} />

      <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
        <Reveal delay={r(464.88)} y={14}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "16px 28px",
              borderRadius: 12,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}12`,
              fontFamily: F.mono,
              fontSize: 24,
              color: C.neon,
            }}
          >
            <Icon name="clock" size={26} color={C.neon} />
            tracking only, for years
          </div>
        </Reveal>

        <Reveal delay={r(468.2)} y={14}>
          <Mono size={24} color={C.gray} style={{ letterSpacing: 3 }}>
            and that is fine
          </Mono>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** It does not care what you train with, and that is the marketing. */
export const FrameworkAgnostic: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(470.18)} y={18}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 72,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.9),
          }}
        >
          framework agnostic
        </div>
      </Reveal>

      <div style={{ height: 60 }} />

      {/* the frameworks it declines to have an opinion about */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 240px)", gap: 18 }}>
        {["torch", "tensorflow", "jax", "sklearn", "xgboost", "lightgbm", "keras", "anything"].map(
          (f, i) => (
            <Reveal key={f} delay={r(473.3 + i * 0.06)} y={12}>
              <div
                style={{
                  padding: "18px 0",
                  borderRadius: 12,
                  textAlign: "center",
                  border: `1px solid ${C.gray}33`,
                  background: `${C.panel}88`,
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: f === "anything" ? C.neon : C.gray,
                  letterSpacing: 1,
                }}
              >
                {f}
              </div>
            </Reveal>
          ),
        )}
      </div>

      <div style={{ height: 56 }} />

      <Reveal delay={r(477.9)} y={16}>
        <Mono size={28} color={C.white} style={{ letterSpacing: 3 }}>
          it does not want to own your stack
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * Why you keep meeting it without noticing. Four unnamed vendor products with
 * the same small component sitting inside each one — the shape of "a component
 * rather than a brand", which is a claim no logo could make.
 */
export const AComponentNotABrand: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 28 }}>
        {[0, 1, 2, 3].map((i) => (
          <Reveal key={i} delay={r(480.36 + i * 0.22)} y={18}>
            <div
              style={{
                width: 320,
                height: 250,
                borderRadius: 18,
                border: `1px solid ${C.gray}33`,
                background: `${C.panel}88`,
                padding: 24,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 20, color: `${C.gray}88`, letterSpacing: 3 }}>
                SOMEBODY&rsquo;S PRODUCT
              </div>
              <Reveal delay={r(483.72 + i * 0.1)} y={10}>
                <div
                  style={{
                    padding: "14px 20px",
                    borderRadius: 10,
                    border: `1px solid ${C.neon}88`,
                    background: `${C.neon}14`,
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: C.neon,
                    textAlign: "center",
                  }}
                >
                  mlflow
                </div>
              </Reveal>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 68 }} />

      <div style={{ display: "flex", gap: 18 }}>
        <Chip delay={r(487.3)} accent={C.neon} size={28} solid>
          safest first install
        </Chip>
        <Chip delay={r(489.02)} accent={C.neon} size={28}>
          flexibility
        </Chip>
        <Chip delay={r(490.68)} accent={C.neon} size={28}>
          your own infrastructure
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The bill for the same property, said out loud. Components on the left,
 * the assembly job on the right, and the polish sitting in a box with somebody
 * else's name on it — the one place in this act that uses the amber.
 */
export const TheTradeoffOutLoud: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(493.12)} accent={C.qwen}>
        The tradeoff
      </Kicker>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
        <Reveal delay={r(499.48)} y={18}>
          <div style={{ display: "flex", gap: 10 }}>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  width: 92,
                  height: 130,
                  borderRadius: 10,
                  border: `1px solid ${C.neon}88`,
                  background: `${C.neon}12`,
                }}
              />
            ))}
          </div>
        </Reveal>

        <Reveal delay={r(500.58)} y={0}>
          <Icon name="target" size={34} color={C.gray} />
        </Reveal>

        <Reveal delay={r(501.78)} y={18}>
          <div
            style={{
              padding: "28px 40px",
              borderRadius: 16,
              border: `1px solid ${C.neon}aa`,
              background: `${C.neon}12`,
              fontFamily: F.bold,
              fontSize: 34,
              color: C.white,
              lineHeight: 1.2,
            }}
          >
            the assembly
            <div
              style={{
                marginTop: 10,
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 2,
                color: C.neon,
              }}
            >
              a real project · a real owner
            </div>
          </div>
        </Reveal>
      </div>

      <div style={{ height: 54 }} />

      <Reveal delay={r(504.38)} y={18}>
        <div
          style={{
            display: "flex",
            gap: 16,
            padding: "24px 34px",
            borderRadius: 16,
            border: `1px solid ${C.qwen}88`,
            background: `${C.qwen}10`,
          }}
        >
          {["polish", "opinions", "default dashboards"].map((k, i) => (
            <Chip key={k} delay={r(504.38 + i * 0.6)} accent={C.qwen} size={26}>
              {k}
            </Chip>
          ))}
          <Reveal delay={r(507.34)} y={0}>
            <div
              style={{
                alignSelf: "center",
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 3,
                color: C.qwen,
              }}
            >
              SOLD SEPARATELY
            </div>
          </Reveal>
        </div>
      </Reveal>

      <div style={{ height: 58 }} />

      <Reveal delay={r(511.06)} y={18}>
        <div
          style={{
            padding: "22px 46px",
            borderRadius: 999,
            border: `1px solid ${C.neon}`,
            background: `${C.neon}14`,
            boxShadow: glow(C.neon, 0.7),
            fontFamily: F.bold,
            fontSize: 38,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.8),
          }}
        >
          the default answer — burden of proof on the rest
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
