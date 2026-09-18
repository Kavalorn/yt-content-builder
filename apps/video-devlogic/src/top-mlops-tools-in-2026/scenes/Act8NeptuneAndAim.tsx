import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Struck } from "../components/Struck";
import { ToolMark } from "../components/ToolMark";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/** The two ends, marked before either is named. */
export const TwoEndsOfTheRange: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(594.29)}>Chosen for opposite reasons</Kicker>

      <div style={{ height: 74 }} />

      <div style={{ width: 1400, position: "relative", height: 130 }}>
        <Reveal delay={r(598.31)} y={0}>
          <div
            style={{
              position: "absolute",
              top: 62,
              left: 0,
              width: "100%",
              height: 2,
              background: `${C.gray}44`,
            }}
          />
        </Reveal>

        {[
          { at: 599.07, left: 0, label: "everything organized for you" },
          { at: 599.31, left: "auto", label: "one binary and a browser tab" },
        ].map((end, i) => (
          <Reveal key={end.label} delay={r(end.at)} y={16}>
            <div
              style={{
                position: "absolute",
                top: 0,
                left: i === 0 ? 0 : undefined,
                right: i === 1 ? 0 : undefined,
                display: "flex",
                flexDirection: "column",
                alignItems: i === 0 ? "flex-start" : "flex-end",
                gap: 20,
              }}
            >
              <div
                style={{
                  fontFamily: F.regular,
                  fontSize: 27,
                  color: C.gray,
                  maxWidth: 420,
                  textAlign: i === 0 ? "left" : "right",
                }}
              >
                {end.label}
              </div>
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  background: C.gray,
                  boxShadow: `0 0 18px ${C.gray}88`,
                }}
              />
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Neptune, and the feature that only matters at a certain size. */
export const NeptuneMetadata: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <ToolMark tool="neptune" delay={r(600.47)} size={76} role={null} />

      <div style={{ height: 56 }} />

      <div style={{ display: "flex", gap: 20 }}>
        <Chip delay={r(602.45)} accent={C.qwen} size={28}>
          organized metadata logging
        </Chip>
        <Chip delay={r(603.91)} accent={C.qwen} size={28}>
          customizable dashboards
        </Chip>
        <Chip delay={r(605.71)} accent={C.qwen} size={28} solid>
          multi-project structure
        </Chip>
      </div>

      <div style={{ height: 54 }} />

      <Reveal delay={r(608.51)} y={14}>
        <Mono size={24} color={C.white} style={{ letterSpacing: 3 }}>
          the third one is the product
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

const Org: React.FC<{
  teams: number;
  models: number;
  label: string;
  accent: string;
  delay: number;
  structured: boolean;
}> = ({ teams, models, label, accent, delay, structured }) => (
  <Reveal delay={delay} y={20}>
    <div
      style={{
        width: 640,
        padding: 36,
        borderRadius: 20,
        border: `1px solid ${accent}${structured ? "aa" : "44"}`,
        background: structured ? `${accent}10` : `${C.panel}66`,
        display: "flex",
        flexDirection: "column",
        gap: 22,
      }}
    >
      <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: accent }}>
        {label}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {Array.from({ length: teams }, (_, t) => (
          <div
            key={t}
            style={{
              padding: 8,
              borderRadius: 8,
              border: structured ? `1px solid ${accent}55` : "none",
              display: "flex",
              gap: 4,
            }}
          >
            {Array.from({ length: Math.round(models / teams) }, (_, m) => (
              <div
                key={m}
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 3,
                  background: structured ? accent : `${C.gray}66`,
                }}
              />
            ))}
          </div>
        ))}
      </div>

      <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 1 }}>
        {teams} {teams === 1 ? "team" : "teams"} · {models}{" "}
        {models === 1 ? "model" : "models"}
      </div>
    </div>
  </Reveal>
);

/**
 * The same feature valued at zero and at everything, ten seconds apart.
 *
 * The two panels are deliberately the same object at two scales — one team
 * with one model, then twelve with sixty — because the argument is not that
 * structure is good, it is that structure is worthless until a threshold and
 * indispensable after it.
 */
export const StructureIsTheProduct: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 40, alignItems: "flex-start" }}>
        <Org
          teams={1}
          models={1}
          label="A NON-ISSUE"
          accent={C.gray}
          delay={r(611.29)}
          structured={false}
        />
        <Org
          teams={12}
          models={60}
          label="THE ENTIRE PRODUCT"
          accent={C.qwen}
          delay={r(617.07)}
          structured
        />
      </div>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
        <Reveal delay={r(619.01)} y={14}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "14px 26px",
              borderRadius: 12,
              border: `1px solid ${C.qwen}88`,
              fontFamily: F.mono,
              fontSize: 23,
              color: C.qwen,
              letterSpacing: 2,
            }}
          >
            <Icon name="shield" size={26} color={C.qwen} />
            compliance obligation
          </div>
        </Reveal>

        <Reveal delay={r(630.81)} y={14}>
          <Mono size={23} color={C.qwen} style={{ letterSpacing: 3 }}>
            happy not to self-host
          </Mono>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Aim: the list of what it does, and then the list of what it refuses to do,
 * with the refusals given the same weight. Crossing them out would read as
 * missing features; drawing them as declined slots reads as a design decision,
 * which is what the narration insists it is.
 */
export const AimNothingElse: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <ToolMark tool="aim" delay={r(634.95)} size={76} role={null} />

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
        {[
          { t: "open source", at: 636.37 },
          { t: "lightweight", at: 637.07 },
          { t: "fast local UI", at: 638.09 },
          { t: "flexible logging API", at: 639.65 },
        ].map((c) => (
          <Chip key={c.t} delay={r(c.at)} accent={C.neon} size={28} solid>
            {c.t}
          </Chip>
        ))}
      </div>

      <div style={{ height: 40 }} />

      <Reveal delay={r(642.17)} y={14}>
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, letterSpacing: 2 }}>
          nothing else
        </div>
      </Reveal>

      <div style={{ height: 40 }} />

      <div style={{ display: "flex", gap: 16 }}>
        {[
          { t: "registry", at: 643.45 },
          { t: "orchestration", at: 644.41 },
          { t: "governance layer", at: 645.69 },
          { t: "plans to grow one", at: 647.65 },
        ].map((c) => (
          <Reveal key={c.t} delay={r(c.at)} y={12}>
            <div
              style={{
                padding: "14px 26px",
                borderRadius: 999,
                border: `1px dashed ${C.gray}44`,
                fontFamily: F.regular,
                fontSize: 26,
                color: `${C.gray}88`,
              }}
            >
              {c.t}
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Who it is for, and permission to stay there. */
export const ALegitimatePlaceToStop: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const stop = interpolate(frame, [r(662.63), r(663.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
        <Reveal delay={r(650.89)} y={16}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "20px 34px",
              borderRadius: 14,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}12`,
              fontFamily: F.bold,
              fontSize: 32,
              color: C.white,
            }}
          >
            <Icon name="users" size={30} color={C.neon} />
            one person, or a small team
          </div>
        </Reveal>

        <Reveal delay={r(654.91)} y={16}>
          <div
            style={{
              padding: "20px 34px",
              borderRadius: 14,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}12`,
              fontFamily: F.mono,
              fontSize: 30,
              color: C.neon,
              letterSpacing: 2,
            }}
          >
            comparable this afternoon
          </div>
        </Reveal>
      </div>

      <div style={{ height: 50 }} />

      <div style={{ display: "flex", gap: 22 }}>
        {[
          { t: "no platform to stand up", at: 656.11 },
          { t: "no budget to ask for", at: 658.27 },
        ].map((c) => (
          <Reveal key={c.t} delay={r(c.at)} y={12}>
            <div
              style={{
                padding: "14px 28px",
                borderRadius: 999,
                border: `1px solid ${C.gray}33`,
                fontFamily: F.regular,
                fontSize: 26,
                color: C.gray,
              }}
            >
              {c.t}
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 60 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 34, opacity: stop }}>
        <div
          style={{
            padding: "22px 44px",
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
          a legitimate place to stop
        </div>

        <Struck at={r(664.55)} color={C.gray} to={0.3}>
          <div
            style={{
              padding: "22px 40px",
              borderRadius: 999,
              border: `1px dashed ${C.gray}44`,
              fontFamily: F.regular,
              fontSize: 34,
              color: C.gray,
            }}
          >
            a stepping stone
          </div>
        </Struck>
      </div>
    </AbsoluteFill>
  );
};

/** The ask, and the hand-off into the act that follows it. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(669.81)} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "26px 56px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.9),
          }}
        >
          <Icon name="check" size={40} color={C.neon} strokeWidth={2} />
          <span style={{ fontFamily: F.bold, fontSize: 56, color: C.neon, letterSpacing: 1 }}>
            Subscribe
          </span>
        </div>
      </Reveal>

      <Reveal delay={r(670.97)} y={14} style={{ marginTop: 28 }}>
        <Mono size={26} color={C.gray} style={{ letterSpacing: 4 }}>
          A NEW BREAKDOWN EVERY WEEK
        </Mono>
      </Reveal>

      <div style={{ height: 76 }} />

      <Reveal delay={r(674.01)} y={18}>
        <div
          style={{
            padding: "20px 46px",
            borderRadius: 16,
            border: `1px solid ${C.gray}44`,
            fontFamily: F.regular,
            fontSize: 32,
            color: C.gray,
          }}
        >
          next: the one everybody misreads
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
