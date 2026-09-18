import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { SourceFrame } from "../../shared/SourceFrame";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Beat } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The six failures that have topped WebAIM's list for seven straight years. */
export const FailureTypes: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="FailureTypes"
      style={{ alignItems: "center", justifyContent: "center", gap: 50 }}
    >
      <Title delay={at(0.3)} size={54}>
        What the duct tape hides best
      </Title>

      <BarCompare
        width={1320}
        barHeight={62}
        delay={at(6.1)}
        stagger={30}
        max={100}
        items={[
          { label: "low contrast text", value: 83.9, display: "83.9%", accent: C.danger },
          { label: "missing image alt text", value: 53.1, display: "53.1%", accent: C.danger },
          { label: "form inputs with no label", value: 51, display: "51%", accent: C.danger },
        ]}
      />

      <SourceFrame
        src="resources/yt-video-2/charts/webaim-2026-top-error-types.png"
        source="WebAIM Million · the same six failures, seven years running"
        accent={C.danger}
        width={1180}
        height={320}
        delay={at(12.2)}
      />
    </AbsoluteFill>
  );
};

/**
 * What a missing label actually costs a human being. The most useful frame in
 * the act: the same field, seen by eyes and heard by a screen reader.
 */
export const NoLabel: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="NoLabel"
      style={{ alignItems: "center", justifyContent: "center", gap: 56 }}
    >
      <div style={{ display: "flex", gap: 70, alignItems: "center" }}>
        {/* what you see */}
        <div style={{ width: 560 }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 20,
            }}
          >
            what you see
          </div>
          <div
            style={{
              padding: 34,
              borderRadius: 14,
              background: "#0D1218",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div
              style={{
                height: 62,
                borderRadius: 9,
                border: `1px solid ${C.ai}88`,
                background: "#141C24",
                display: "flex",
                alignItems: "center",
                padding: "0 18px",
                fontFamily: F.regular,
                fontSize: 24,
                color: "#5C6874",
              }}
            >
              Card number
            </div>
            <div
              style={{
                marginTop: 18,
                height: 56,
                borderRadius: 9,
                background: C.ai,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 24,
                color: C.white,
              }}
            >
              Pay
            </div>
          </div>
        </div>

        {/* what a screen reader says */}
        <div style={{ width: 640 }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 20,
            }}
          >
            what a screen reader says
          </div>
          <div
            style={{
              padding: 34,
              borderRadius: 14,
              background: "#0D1218",
              border: `1px solid ${C.danger}44`,
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            {[
              { t: "“edit, blank”", d: 1.4 },
              { t: "“button”", d: 2.6 },
            ].map((l) => (
              <div
                key={l.t}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  opacity: interpolate(frame, [at(l.d), at(l.d + 0.5)], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  }),
                }}
              >
                <Icon name="ear" size={30} color={C.danger} />
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 40,
                    color: C.danger,
                    textShadow: textGlow(C.danger, 0.8),
                  }}
                >
                  {l.t}
                </span>
              </div>
            ))}
            <div
              style={{
                fontFamily: F.regular,
                fontSize: 22,
                color: C.gray,
                marginTop: 4,
              }}
            >
              placeholder text is not a label — assistive tech never receives it
            </div>
          </div>
        </div>
      </div>

      <Title delay={at(4.4)} size={48} accent={C.danger}>
        A form a blind person cannot fill in.
      </Title>
    </AbsoluteFill>
  );
};

/** The mechanism: more elements per page, so more places to get it wrong. */
export const Complexity: SceneComponent = () => {
  const at = off;
  const cut = at(11.6);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="Complexity">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 44 }}
        >
          <SourceFrame
            src="resources/yt-video-2/charts/webaim-2026-home-page-elements.png"
            source="WebAIM Million · elements per home page"
            accent={C.danger}
            width={1000}
            height={300}
            delay={at(2.6)}
          />
          <div style={{ display: "flex", gap: 120 }}>
            <StatCard
              delay={at(5.4)}
              accent={C.white}
              size={116}
              label="elements on the average home page"
              value={<CountUp to={1437} delay={at(5.4)} duration={40} group />}
            />
            <StatCard
              delay={at(9.8)}
              accent={C.danger}
              size={116}
              label="in a single year"
              value={<CountUp to={22.5} decimals={1} prefix="+" suffix="%" delay={at(9.8)} duration={30} />}
            />
          </div>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(23.1) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 46 }}
        >
          {/* one error every 26 elements */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[0, 1, 2].map((row) => (
              <div key={row} style={{ display: "flex", gap: 12 }}>
                {Array.from({ length: 26 }, (_, i) => {
                  const bad = i === 25;
                  return (
                    <div
                      key={i}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 6,
                        background: bad ? C.danger : "#232B33",
                        boxShadow: bad ? glow(C.danger, 0.7) : undefined,
                        opacity: interpolate(
                          frame,
                          [
                            at(13.0 + row * 0.35) - cut,
                            at(13.5 + row * 0.35) - cut,
                          ],
                          [0, 1],
                          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                        ),
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>

          <Title delay={at(14.6) - cut} size={52} accent={C.danger}>
            One error every 26 elements.
          </Title>
          <SourceFrame
            src="resources/yt-video-2/charts/webaim-2026-aria-usage.png"
            source="WebAIM · pages using ARIA average 34% more errors"
            accent={C.danger}
            width={900}
            height={260}
            delay={at(18.4) - cut}
          />
            </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/** Where it stops being a design problem. */
export const Lawsuits: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="Lawsuits"
      style={{ alignItems: "center", justifyContent: "center", gap: 50 }}
    >
      <Title delay={at(0.4)} size={50} accent={C.danger}>
        From a design problem to a finance problem
      </Title>

      <div style={{ display: "flex", gap: 90, alignItems: "flex-start" }}>
        <StatCard
          delay={at(5.2)}
          accent={C.white}
          size={104}
          label="US accessibility lawsuits · 2025"
          value={<CountUp to={5114} delay={at(5.2)} duration={54} group />}
        />
        <StatCard
          delay={at(11.4)}
          accent={C.danger}
          size={104}
          label="on pace for 2026 · +20–25%"
          value={<CountUp to={6000} prefix="~" delay={at(11.4)} duration={40} group />}
        />
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "22px 40px",
          borderRadius: 14,
          background: `${C.danger}10`,
          border: `1px solid ${C.danger}44`,
          opacity: interpolate(frame, [at(15.6), at(16.4)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <Icon name="target" size={34} color={C.danger} />
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
          1,427
        </span>
        <span style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>
          were against companies already sued before
        </span>
      </div>

      <Sub delay={at(22.0)} size={34} color={C.white}>
        You do not settle this once and walk away.
      </Sub>
    </AbsoluteFill>
  );
};

/** One settlement, with the reason attached. */
export const FashionNova: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="FashionNova"
      style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
    >
      <StatCard
        delay={at(0.4)}
        accent={C.danger}
        size={168}
        label="Fashion Nova · web accessibility class action"
        value={<CountUp to={5.15} decimals={2} prefix="$" suffix="M" delay={at(0.4)} duration={40} />}
      />
      <Sub delay={at(5.4)} size={38} color={C.white}>
        Because blind customers couldn’t use the site with a screen reader.
      </Sub>
    </AbsoluteFill>
  );
};

/** Europe, where it is not a lawsuit risk but a market-access requirement. */
export const EAA: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const rows = [
    { icon: "globe" as const, t: "Applies wherever you are, if you serve EU citizens", d: 4.6 },
    { icon: "dollar" as const, t: "Up to 5% of annual turnover in some member states", d: 9.7 },
    { icon: "cross" as const, t: "Non-compliant products pulled from the App Store and Google Play", d: 14.0 },
  ];

  return (
    <AbsoluteFill
      name="EAA"
      style={{ alignItems: "center", justifyContent: "center", gap: 46 }}
    >
      <div style={{ textAlign: "center" }}>
        <Title delay={at(0.2)} size={56} accent={C.neon}>
          European Accessibility Act
        </Title>
        <Sub delay={at(0.6)} size={28} style={{ marginTop: 12 }}>
          in full force since June 2025
        </Sub>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 22, width: 1220 }}>
        {rows.map((r) => (
          <div
            key={r.t}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 24,
              padding: "22px 30px",
              borderRadius: 14,
              background: C.panelSoft,
              border: `1px solid ${C.danger}2e`,
              opacity: interpolate(frame, [at(r.d), at(r.d + 0.6)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
              translate: `0px ${interpolate(
                frame,
                [at(r.d), at(r.d + 0.8)],
                [16, 0],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
              )}px`,
            }}
          >
            <Icon name={r.icon} size={34} color={C.danger} />
            <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white }}>
              {r.t}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 100 }}>
        <StatCard
          delay={at(17.8)}
          accent={C.white}
          size={78}
          label="EU citizens with a disability"
          value={<CountUp to={87} suffix="M" delay={at(17.8)} duration={30} />}
        />
        <StatCard
          delay={at(20.6)}
          accent={C.neon}
          size={78}
          label="of the market you’d lock out"
          value={<CountUp to={15} suffix="%" delay={at(20.6)} duration={24} />}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The loop: the tools generate the violations, and make them cheap to find. */
export const Paradox: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="Paradox"
      style={{ alignItems: "center", justifyContent: "center", gap: 56 }}
    >
      <Title delay={at(0.3)} size={52}>
        The paradox
      </Title>

      <FlowChain
        delay={at(3.4)}
        stagger={38}
        accent={C.danger}
        lossy
        nodeWidth={300}
        nodes={[
          { label: "AI writes the UI", sub: "no labels, no focus order" },
          { label: "Scanners find it", sub: "automatically, at scale" },
          { label: "Lawsuits filed", sub: "cheaper than ever" },
          { label: "More AI code", sub: "to ship the fix faster" },
        ]}
      />

    </AbsoluteFill>
  );
};
