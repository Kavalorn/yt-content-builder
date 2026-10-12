import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { ClaimCard } from "../../shared/ClaimCard";
import { CostSheet } from "../../shared/CostSheet";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { MagnitudeScale } from "../../shared/MagnitudeScale";
import { Perimeter } from "../../shared/Perimeter";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { ToggleRow } from "../../shared/ToggleRow";
import { TokenStream } from "../../shared/TokenStream";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ScenarioTracker } from "../components/ScenarioTracker";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The one subscribe beat of the film. */
export const Subscribe: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={at(205.8)} pressAt={at(212.6)} />
    </AbsoluteFill>
  );
};

export const ChapterPrivacy: SceneComponent = () => (
  <ChapterCard index="01" kicker="Scenario" title="Data privacy" subtitle="when the data cannot leave" />
);

/**
 * The network edge as a physical line. A file that is not allowed out stops
 * at it; then one record crosses, in red, on "the exact moment it leaves".
 */
export const TheBoundary: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Perimeter
        width={1680}
        height={760}
        delay={at(224.7)}
        insideLabel="Your network"
        outsideLabel="Cloud"
        insideIcon="lock"
        outsideIcon="cloud"
        outsideAccent={C.white}
        lineLabel="the edge"
        items={[
          { label: "Case files", sub: "privileged", icon: "file", side: "inside", y: 0.22, at: at(225.6) },
          { label: "Patient records", sub: "protected health data", icon: "user", side: "inside", y: 0.52, at: at(228.0) },
          { label: "Local model", sub: "your GPU", icon: "gpu", side: "inside", y: 0.82, at: at(230.0) },
          { label: "Frontier model", sub: "someone else's server", icon: "cloud", side: "outside", y: 0.52, at: at(229.0), accent: C.white },
        ]}
        packets={[
          { label: "case file", from: "inside", y: 0.22, at: at(230.6), blocked: true, color: C.neon },
          { label: "patient record", from: "inside", y: 0.52, at: at(233.2), travel: 40, color: C.danger },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * Insurance priced against the thing it insures: a GPU and the average cost
 * of a breach on one log axis, so the ratio is a distance you can see. Then
 * what the money actually buys, as three things you now own.
 */
export const CheapInsurance: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(253.45)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={at(239.1)} accent={C.danger}>
            Premium against payout
          </Kicker>
          <MagnitudeScale
            from={3}
            to={8}
            unit="$"
            width={1640}
            height={520}
            delay={at(239.2)}
            items={[
              { label: "RTX 4090 workstation", sub: "one-off", value: 3000, display: "$3,000", accent: C.neon, at: at(246.6) },
              { label: "Average data breach", sub: "IBM, 2024", value: 4.88e6, display: "$4.88M", accent: C.danger, at: at(240.0) },
            ]}
            gap={{ from: 0, to: 1, label: "≈ 1,600×", at: at(249.6) }}
          />
        </div>
      </Phase>

      <Phase from={at(253.45)} to={at(259.39) + 20}>
        <div style={{ display: "flex", gap: 44 }}>
          {(
            [
              { icon: "gpu", title: "Hardware", value: "Yours", d: 253.6 },
              { icon: "shield", title: "Network", value: "Yours", d: 255.0 },
              { icon: "lock", title: "Data", value: "Stays inside", d: 256.6 },
            ] as { icon: IconName; title: string; value: string; d: number }[]
          ).map((c) => (
            <FeatureCard
              key={c.title}
              icon={<Icon name={c.icon} size={64} color={C.neon} />}
              title={c.title}
              value={c.value}
              width={480}
              height={380}
              delay={at(c.d)}
              active
            />
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const SECRETS: { label: string; icon: IconName; d: number }[] = [
  { label: "Private thoughts", icon: "chat", d: 272.6 },
  { label: "Trade secrets", icon: "file", d: 273.6 },
  { label: "Client data", icon: "users", d: 274.8 },
];

/**
 * The return, booked. The exposure row stays on the sheet — the risk was
 * real — but stops costing anything once nothing leaves. Then what that
 * protects, inside a boundary that is the viewer's own machine.
 */
export const StaysYours: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(272.27)}>
        <CostSheet
          title="Regulated practice · AI setup"
          width={1500}
          delay={at(259.6)}
          stagger={10}
          lines={[
            { label: "Local workstation", unit: "once", price: "$3,000", weight: 0.02, accent: C.neon },
            {
              label: "Exposure from data leaving",
              unit: "avg breach",
              price: "$4,880,000",
              weight: 1,
              accent: C.danger,
              zeroAt: at(266.6),
              zeroPrice: "$0",
            },
          ]}
          total="Day one"
          totalLabel="Payback"
          totalAt={at(262.0)}
        />
      </Phase>

      <Phase from={at(272.27)} to={at(278.39) + 20}>
        <Reveal delay={at(272.3)} y={30}>
          <div
            style={{
              padding: "60px 70px",
              borderRadius: 34,
              border: `2px solid ${C.neon}aa`,
              boxShadow: glow(C.neon, 0.7),
              background: `${C.bg}cc`,
              display: "flex",
              flexDirection: "column",
              gap: 40,
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Icon name="lock" size={44} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 28, color: C.neon, letterSpacing: 4 }}>
                ON YOUR MACHINE
              </span>
            </div>
            <div style={{ display: "flex", gap: 36 }}>
              {SECRETS.map((s) => (
                <Reveal key={s.label} delay={at(s.d)} y={24}>
                  <div
                    style={{
                      width: 400,
                      height: 220,
                      borderRadius: 22,
                      background: `${C.panel}cc`,
                      border: `1px solid ${C.teal}`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 22,
                    }}
                  >
                    <Icon name={s.icon} size={66} color={C.white} />
                    <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{s.label}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Two kinds of trust a cloud asks for: a setting you hope stays off, and a
 * sentence in a contract. Both are words; a regulated firm needs walls.
 */
export const APromise: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <ToggleRow
        label="Improve the model for everyone"
        sub="your chats may be used for training"
        icon="chat"
        on
        onColor={C.qwen}
        width={1300}
        delay={at(278.6)}
      />
      <ClaimCard
        headline="We never train on your data."
        source="Enterprise tier · terms of service"
        status="rumor"
        statusLabel="a promise, not a proof"
        statusAt={at(288.0)}
        width={1300}
        size={60}
        delay={at(284.6)}
      />
    </AbsoluteFill>
  );
};

const OFFLINE_TOKENS = [
  "Summary:",
  "recovery",
  "on",
  "track,",
  "flag",
  "dosage",
  "change",
  "for",
  "review",
  "on",
  "day",
  "14.",
];

/**
 * The cable, physically pulled. The machine on the left keeps generating
 * after the cut — that is the claim: nothing outside is needed. Then the
 * first sealed card from act 1 finally opens.
 */
export const AirGap: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const cut = interpolate(frame, [at(292.6), at(293.6)], [0, 1], { ...clamp, easing: EASE });
  const g = cut * 110;
  const W = 1560;
  const mid = W / 2;
  const cy = 170;

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(301.59)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ position: "relative", width: W, height: 340 }}>
            <svg width={W} height={340} style={{ position: "absolute", inset: 0 }}>
              <line x1={420} x2={mid - g} y1={cy} y2={cy} stroke={C.neon} strokeWidth={8} strokeLinecap="round" />
              <rect x={mid - g - 30} y={cy - 22} width={34} height={44} rx={6} fill={C.panel} stroke={C.neon} strokeWidth={3} />
              <line
                x1={mid + g}
                x2={W - 300}
                y1={cy}
                y2={cy}
                stroke={C.gray}
                strokeWidth={8}
                strokeLinecap="round"
                opacity={1 - cut * 0.6}
              />
              <rect
                x={mid + g - 4}
                y={cy - 22}
                width={34}
                height={44}
                rx={6}
                fill={C.panel}
                stroke={C.gray}
                strokeWidth={3}
                opacity={1 - cut * 0.6}
              />
              {cut > 0.05 ? (
                <g opacity={cut}>
                  <line x1={mid - g + 20} x2={mid - g + 20} y1={40} y2={300} stroke={C.neon} strokeDasharray="8 10" strokeWidth={2} />
                  <line x1={mid + g - 20} x2={mid + g - 20} y1={40} y2={300} stroke={C.neon} strokeDasharray="8 10" strokeWidth={2} />
                </g>
              ) : null}
            </svg>

            <Reveal delay={at(292.2)} style={{ position: "absolute", left: 0, top: cy - 140 }}>
              <div
                style={{
                  width: 420,
                  height: 280,
                  borderRadius: 26,
                  background: `${C.panel}dd`,
                  border: `2px solid ${C.neon}`,
                  boxShadow: glow(C.neon, 0.8),
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 18,
                }}
              >
                <Icon name="server" size={96} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Your building</span>
              </div>
            </Reveal>

            <Reveal delay={at(292.2)} style={{ position: "absolute", right: 0, top: cy - 130 }}>
              <div
                style={{
                  opacity: 1 - cut * 0.6,
                  width: 300,
                  height: 260,
                  borderRadius: 26,
                  background: `${C.panel}88`,
                  border: `1px solid ${C.gray}66`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 18,
                }}
              >
                <Icon name="globe" size={90} color={C.gray} />
                <span style={{ fontFamily: F.bold, fontSize: 36, color: C.gray }}>Internet</span>
              </div>
            </Reveal>

            <div
              style={{
                position: "absolute",
                left: mid,
                top: 0,
                translate: "-50% 0px",
                opacity: cut,
                fontFamily: F.display,
                fontSize: 44,
                letterSpacing: 4,
                color: C.neon,
                textShadow: textGlow(C.neon, 0.8),
                whiteSpace: "nowrap",
              }}
            >
              AIR GAP
            </div>
          </div>

          <TokenStream
            tokens={OFFLINE_TOKENS}
            emitAt={at(296.6)}
            emitEvery={7}
            width={1400}
            size={40}
            label="offline · still generating"
            delay={at(296.3)}
          />
        </div>
      </Phase>

      <Phase from={at(301.59)} to={at(308.5) + 20}>
        <ScenarioTracker delay={at(301.7)} stagger={0} open={0} openAt={at(302.4)} />
      </Phase>
    </AbsoluteFill>
  );
};
