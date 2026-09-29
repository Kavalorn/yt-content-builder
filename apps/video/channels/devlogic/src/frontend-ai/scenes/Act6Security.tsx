import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { CodeBlock } from "../../shared/CodeBlock";
import { Icon } from "../../shared/Icons";
import { Beat } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** 100 tiles, 45 of which fail — sample size and failure rate in one image,
 * so the number is demonstrated rather than asserted. */
export const Veracode: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const failed = interpolate(frame, [at(9.0), at(12.0)], [0, 45], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      name="Veracode"
      style={{ alignItems: "center", justifyContent: "center", gap: 44 }}
    >
      <Sub delay={at(0.3)} size={26}>
        Veracode · 100+ large language models · 80 curated coding tasks
      </Sub>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(20, 46px)", gap: 10 }}>
        {Array.from({ length: 100 }, (_, i) => {
          const h = Math.sin(i * 71.3 + 5.1) * 43758.5453;
          const bad = (h - Math.floor(h)) * 100 < failed;
          return (
            <div
              key={i}
              style={{
                width: 46,
                height: 46,
                borderRadius: 6,
                background: bad ? `${C.danger}44` : "rgba(255,255,255,0.05)",
                border: `1px solid ${bad ? C.danger : "rgba(255,255,255,0.10)"}`,
                boxShadow: bad ? glow(C.danger, 0.4) : undefined,
                opacity: interpolate(frame, [at(4.0), at(5.2)], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            />
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 120 }}>
        <StatCard
          delay={at(9.0)}
          accent={C.danger}
          size={104}
          label="failed security tests"
          value={<CountUp to={45} suffix="%" delay={at(9.0)} duration={34} />}
        />
        <StatCard
          delay={at(14.2)}
          accent={C.danger}
          size={104}
          label="in Java — the worst language"
          value={<CountUp to={72} suffix="%" delay={at(14.2)} duration={30} />}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Rather than announce that XSS is a frontend problem, show one firing. The
 * payload is the textbook `<img onerror>` one-liner — anyone who has built a
 * comment box recognises it, and it lands without narration.
 */
export const XssOurs: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();
  const fired = frame > at(6.2);

  return (
    <AbsoluteFill
      name="XssOurs"
      style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
    >
      <AppWindow
        url="shop.example.com/product/1041#reviews"
        accent={fired ? C.danger : C.ai}
        width={1240}
        height={420}
        delay={at(0.4)}
      >
        <div style={{ padding: "24px 30px" }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 17,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 14,
            }}
          >
            leave a review
          </div>
          <div
            style={{
              padding: "18px 20px",
              borderRadius: 9,
              border: `1px solid ${C.ai}66`,
              background: "#141C24",
              fontFamily: F.mono,
              fontSize: 25,
              color: C.white,
            }}
          >
            {'<img src=x onerror="fetch(\'/api/session\')">'}
          </div>

          <div
            style={{
              marginTop: 24,
              padding: "20px 24px",
              borderRadius: 10,
              border: `1px solid ${fired ? C.danger : "rgba(255,255,255,0.09)"}`,
              background: fired ? `${C.danger}12` : "rgba(255,255,255,0.02)",
              display: "flex",
              alignItems: "center",
              gap: 18,
            }}
          >
            {fired ? (
              <>
                <Icon name="unlock" size={34} color={C.danger} />
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 31,
                    color: C.danger,
                    textShadow: textGlow(C.danger, 0.8),
                  }}
                >
                  session token sent to an attacker
                </span>
              </>
            ) : (
              <span style={{ fontFamily: F.mono, fontSize: 25, color: C.gray }}>
                rendering review…
              </span>
            )}
          </div>
        </div>
      </AppWindow>

      <div style={{ display: "flex", gap: 110 }}>
        <StatCard
          delay={at(3.6)}
          accent={C.danger}
          size={88}
          label="failed to defend against XSS"
          value={<CountUp to={86} suffix="%" delay={at(3.6)} duration={32} />}
        />
        <StatCard
          delay={at(8.3)}
          accent={C.danger}
          size={88}
          label="vulnerable to log injection"
          value={<CountUp to={88} suffix="%" delay={at(8.3)} duration={32} />}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The most persuasive graphic in the film. The objection is the only copy on
 * screen; the chart refutes it. Syntax correctness climbs past 95%, the
 * security pass rate does not move.
 */
export const FlatLine: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const W = 1240;
  const H = 420;
  const draw = interpolate(frame, [at(9.0), at(15.0)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const path = (a: number, b: number) =>
    Array.from({ length: 24 }, (_, i) => {
      const t = i / 23;
      return [t * W, H - ((a + (b - a) * t) / 100) * H] as const;
    })
      .slice(0, Math.max(2, Math.round(draw * 24)))
      .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" ");

  return (
    <AbsoluteFill
      name="FlatLine"
      style={{ alignItems: "center", justifyContent: "center", gap: 48 }}
    >
      <div
        style={{
          padding: "14px 30px",
          borderRadius: 999,
          border: "1px solid rgba(255,255,255,0.14)",
          fontFamily: F.regular,
          fontSize: 30,
          color: C.gray,
          opacity: interpolate(frame, [at(0.3), at(1.0)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        “they improve every three months”
      </div>

      <div style={{ position: "relative", width: W, height: H }}>
        <svg width={W} height={H} style={{ overflow: "visible" }}>
          {[0, 25, 50, 75, 100].map((g) => (
            <line
              key={g}
              x1={0}
              x2={W}
              y1={H - (g / 100) * H}
              y2={H - (g / 100) * H}
              stroke="rgba(255,255,255,0.07)"
              strokeWidth={1}
            />
          ))}
          <path
            d={path(62, 96)}
            fill="none"
            stroke={C.neon}
            strokeWidth={5}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 10px ${C.neon}88)` }}
          />
          <path
            d={path(54, 55)}
            fill="none"
            stroke={C.danger}
            strokeWidth={5}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 10px ${C.danger}88)` }}
          />
        </svg>

        <div
          style={{
            position: "absolute",
            left: 8,
            top: H - 0.96 * H - 54,
            fontFamily: F.bold,
            fontSize: 28,
            color: C.neon,
            opacity: draw,
          }}
        >
          syntax correctness → 95%+
        </div>
        <div
          style={{
            position: "absolute",
            left: 8,
            top: H - 0.55 * H + 16,
            fontFamily: F.bold,
            fontSize: 28,
            color: C.danger,
            opacity: draw,
          }}
        >
          security pass rate → flat at ~55%
        </div>
        <div
          style={{
            position: "absolute",
            bottom: -46,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "space-between",
            fontFamily: F.mono,
            fontSize: 21,
            color: C.gray,
          }}
        >
          <span>2024</span>
          <span>Veracode · spring 2026</span>
          <span>2026</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The boring list, then the one anybody can picture. */
export const BoringList: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();
  const cut = at(12.0);

  const items = [
    { t: "no rate limiting", d: 5.5 },
    { t: "secrets hard-coded into frontend files", d: 6.4 },
    { t: "broken object-level authorization", d: 9.1 },
  ];

  return (
    <AbsoluteFill name="BoringList">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 24 }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 14,
            }}
          >
            OWASP top ten · the boring list
          </div>
          {items.map((it) => (
            <div
              key={it.t}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                fontFamily: F.bold,
                fontSize: 50,
                color: C.white,
                opacity: interpolate(frame, [at(it.d), at(it.d + 0.5)], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                }),
              }}
            >
              <Icon name="cross" size={34} color={C.danger} />
              {it.t}
            </div>
          ))}
        </AbsoluteFill>
      </Beat>

      {/* increment the number, read a stranger */}
      <Beat from={cut} duration={at(26.5) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 30 }}
        >
          <AppWindow
            url={`api.example.com/users/${frame > at(15.4) ? 1042 : 1041}`}
            accent={frame > at(15.4) ? C.danger : C.ai}
            width={1160}
            height={310}
            delay={0}
          >
            <div style={{ padding: "24px 30px" }}>
              <CodeBlock
                delay={6}
                markAt={at(15.6) - cut}
                accent={C.danger}
                width="100%"
                size={25}
                lines={[
                  { text: "{" },
                  {
                    text: `"email": "${frame > at(15.4) ? "someone.else@gmail.com" : "you@gmail.com"}",`,
                    indent: 1,
                    mark: frame > at(15.4) ? "bad" : undefined,
                    note: frame > at(15.4) ? "NOT YOUR ACCOUNT" : undefined,
                  },
                  { text: '"card_last4": "4417"', indent: 1 },
                  { text: "}" },
                ]}
              />
            </div>
          </AppWindow>
          <div
            style={{
              display: "flex",
              gap: 26,
              opacity: interpolate(frame, [at(17.6) - cut, at(18.4) - cut], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            {["missing security headers", "CORS: *"].map((t) => (
              <div
                key={t}
                style={{
                  padding: "12px 26px",
                  borderRadius: 999,
                  border: `1px solid ${C.danger}55`,
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: C.danger,
                }}
              >
                {t}
              </div>
            ))}
          </div>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/** Why it happens. The clock does the talking. */
export const ThreeAm: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="ThreeAm"
      style={{ alignItems: "center", justifyContent: "center", gap: 52 }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 30,
          opacity: interpolate(frame, [at(2.8), at(3.6)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <Icon name="clock" size={94} color={C.danger} />
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 165,
            color: C.white,
            textShadow: textGlow(C.danger, 1),
            fontVariantNumeric: "tabular-nums",
          }}
        >
          03:00
        </span>
      </div>

      <div style={{ display: "flex", gap: 34 }}>
        {[
          { who: "senior engineer", has: "one specific terrible night", c: C.neon, d: 6.2 },
          { who: "the model", has: "no terrible nights", c: C.ai, d: 12.1 },
        ].map((x) => (
          <div
            key={x.who}
            style={{
              width: 540,
              padding: "30px 34px",
              borderRadius: 16,
              background: `${x.c}0e`,
              border: `1px solid ${x.c}44`,
              opacity: interpolate(frame, [at(x.d), at(x.d + 0.7)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: C.gray,
              }}
            >
              {x.who}
            </div>
            <div
              style={{ fontFamily: F.bold, fontSize: 36, color: x.c, marginTop: 12 }}
            >
              {x.has}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          padding: "16px 38px",
          borderRadius: 12,
          background: `${C.ai}12`,
          border: `1px solid ${C.ai}55`,
          fontFamily: F.mono,
          fontSize: 32,
          color: C.ai,
          opacity: interpolate(frame, [at(14.5), at(15.2)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        optimising for “works on my machine”
      </div>
    </AbsoluteFill>
  );
};

/** Two meters moving in opposite directions, then the callback. */
export const Illusion: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="Illusion"
      style={{ alignItems: "center", justifyContent: "center", gap: 50 }}
    >
      <div style={{ textAlign: "center" }}>
        <Title delay={at(0.3)} size={62} accent={C.danger}>
          The illusion of correctness
        </Title>
        <Sub delay={at(0.9)} size={24} style={{ marginTop: 12 }}>
          Stanford
        </Sub>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 34, width: 1120 }}>
        {[
          { k: "code security", w: 0.3, c: C.danger, tag: "▼ lower", d: 4.4 },
          { k: "developer confidence", w: 0.9, c: C.ai, tag: "▲ higher", d: 6.0 },
        ].map((b) => (
          <div key={b.k}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: C.gray,
                marginBottom: 12,
              }}
            >
              <span>{b.k}</span>
              <span style={{ color: b.c }}>{b.tag}</span>
            </div>
            <div
              style={{
                height: 50,
                borderRadius: 8,
                background: "rgba(255,255,255,0.05)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${interpolate(frame, [at(b.d), at(b.d + 1.2)], [0, b.w * 100], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  })}%`,
                  background: `${b.c}55`,
                  borderRight: `3px solid ${b.c}`,
                  boxShadow: glow(b.c, 0.7),
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* callback to the cold open */}
      <StatCard
        delay={at(11.6)}
        accent={C.danger}
        size={92}
        label="records in the open — where that combination ends up"
        value={<CountUp to={4750000} delay={at(11.6)} duration={44} group />}
      />
    </AbsoluteFill>
  );
};
