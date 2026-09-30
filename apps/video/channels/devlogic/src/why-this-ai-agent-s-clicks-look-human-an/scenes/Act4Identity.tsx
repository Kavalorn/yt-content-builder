import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { CodeBlock } from "../../shared/CodeBlock";
import { FingerprintCard, type PrintField } from "../../shared/FingerprintCard";
import { Icon, type IconName } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { DotsMark } from "../components/DotsMark";
import { PageSkeleton } from "../components/PageSkeleton";
import { ProbeRow } from "../components/ProbeRow";
import { TELLS } from "../components/tells";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const kickerAt: React.CSSProperties = { position: "absolute", left: 120, top: 128 };
const SEED = "a91f·03";
const RES = "yt-video-41";

const pill = (color: string, size = 32): React.CSSProperties => ({
  display: "flex",
  alignItems: "center",
  gap: size * 0.4,
  padding: `${size * 0.3}px ${size * 0.8}px`,
  borderRadius: 999,
  border: `2px solid ${color}`,
  background: `${color}14`,
  fontFamily: F.mono,
  fontSize: size,
  color,
  whiteSpace: "nowrap",
});

const CheckRow: React.FC<{
  icon: IconName;
  label: string;
  at: number;
  okAt: number;
  focusAt?: number;
}> = ({ icon, label, at, okAt, focusAt }) => {
  const frame = useCurrentFrame();
  const ok = frame >= okAt;
  const focus = focusAt === undefined ? 0 : interpolate(frame, [focusAt, focusAt + 12], [0, 1], clamp);
  const tone = ok ? C.neon : C.gray;
  return (
    <Reveal delay={at} x={-30} y={0}>
      <div
        style={{
          width: 1300,
          height: 170,
          padding: "0 50px",
          borderRadius: 28,
          display: "flex",
          alignItems: "center",
          gap: 40,
          background: `linear-gradient(90deg, ${C.panel}EE, ${C.bgDeep}EE)`,
          border: `2px solid ${ok ? C.neon : focus > 0.5 ? C.white : C.panel}88`,
          boxShadow: ok ? glow(C.neon, 0.4) : "none",
        }}
      >
        <Icon name={icon} size={80} color={ok ? C.neon : C.white} />
        <span style={{ flex: 1, fontFamily: F.bold, fontSize: 64, color: C.white }}>{label}</span>
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: `3px ${ok ? "solid" : "dashed"} ${tone}`,
            background: ok ? `${C.neon}18` : "transparent",
          }}
        >
          {ok ? (
            <Icon name="check" size={56} color={C.neon} strokeWidth={2.8} />
          ) : (
            <span style={{ fontFamily: F.bold, fontSize: 54, color: C.gray }}>?</span>
          )}
        </div>
      </div>
    </Reveal>
  );
};

const DIFF = [0.62, 0.84, 0.47, 0.73, 0.55, 0.9, 0.38];

/**
 * Hands are one check of two. The identity row waits with a question mark
 * until dots is said to go after it; then the engine itself — a real
 * browser engine with its patches drawn as a diff, not a script on top.
 */
export const WhoYouClaim: SceneComponent = ({ start }) => {
  const r = rel(start);
  const { durationInFrames: D } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(230.13)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 50 }}>
          <CheckRow icon="pointer" label="hands" at={r(221.7)} okAt={r(221.7)} />
          <CheckRow icon="fingerprint" label="who you claim to be" at={r(222.6)} okAt={r(228.2)} focusAt={r(225.6)} />
        </div>
        <div style={{ position: "absolute", right: 150, bottom: 150 }}>
          <DotsMark size={80} delay={r(227.9)} />
        </div>
      </Phase>
      <Phase from={r(230.13)} to={D + 10}>
        <Reveal delay={r(230.2)}>
          <div
            style={{
              width: 1400,
              padding: "50px 60px",
              borderRadius: 34,
              display: "flex",
              flexDirection: "column",
              gap: 40,
              background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
              border: `2px solid ${C.neon}77`,
              boxShadow: glow(C.neon, 0.4),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              <Icon name="cpu" size={96} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 80, color: C.white }}>Firefox engine</span>
              <Reveal delay={r(231.6)} y={10}>
                <div style={pill(C.neon)}>real browser</div>
              </Reveal>
            </div>
            <div
              style={{
                borderRadius: 20,
                background: C.bgDeep,
                border: `1px solid ${C.panel}`,
                padding: "26px 34px",
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              <Reveal delay={r(232.4)} y={10}>
                <div style={pill(C.teal, 30)}>
                  <Icon name="code" size={30} color={C.neon} />
                  <span style={{ color: C.neon }}>patched in C++</span>
                </div>
              </Reveal>
              {DIFF.map((w, i) => (
                <Reveal key={i} delay={r(232.7) + i * 3} x={-20} y={0}>
                  <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                    <span style={{ fontFamily: F.mono, fontSize: 30, color: C.neon, width: 24 }}>+</span>
                    <div
                      style={{
                        width: `${w * 100}%`,
                        height: 18,
                        borderRadius: 9,
                        background: i % 3 === 1 ? C.teal : `${C.neon}88`,
                      }}
                    />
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
 * Why a JavaScript disguise gives itself away. The cross-section shows the
 * paint layer sitting between the engine and the page; the detector reads
 * that layer and finds a getter that is not native code — it never needs the
 * true value. Then the paint layer is gone and the engine lights instead.
 */
export const Disguise: SceneComponent = ({ start }) => {
  const r = rel(start);
  const { durationInFrames: D } = useVideoConfig();
  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(234.3)}>The usual trick</Kicker>
      </div>
      <Phase from={0} to={r(252.21)}>
        <div style={{ position: "absolute", left: 110, top: 230 }}>
          <Reveal delay={r(235.8)} y={14} style={{ marginBottom: 30 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Logo name="javascript" dir={RES} size={64} />
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>JavaScript disguise</span>
            </div>
          </Reveal>
          <LayerStack
            layers={[
              { label: "what the page sees", sub: "navigator · screen · WebGL" },
              { label: "JavaScript overrides", sub: "painted-on values", hatched: true, accent: C.qwen },
              { label: "browser engine", sub: "the real answers" },
            ]}
            highlight={[1]}
            highlightAt={r(241.0)}
            note="evidence"
            noteAt={r(243.6)}
            accent={C.danger}
            width={1000}
            height={500}
            labelWidth={380}
            delay={r(236.2)}
          />
        </div>
        <div style={{ position: "absolute", left: 1160, top: 250 }}>
          <Reveal delay={r(246.3)} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
              <Icon name="eye" size={50} color={C.white} />
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>detector</span>
            </div>
            <CodeBlock
              title="detect.js"
              width={680}
              size={25}
              markAt={r(249.3)}
              lines={[
                { text: "const fn = Object.getOwnPropertyDescriptor(" },
                { text: 'Navigator.prototype, "platform").get', indent: 1 },
                { text: "fn.toString()" },
                { text: `"get platform() { return 'Win32' }"`, mark: "bad" },
                { text: "// expected: [native code]", mark: "good" },
              ]}
            />
          </Reveal>
          <Reveal delay={r(249.0)} y={14} style={{ marginTop: 30 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Logo name="javascript" dir={RES} size={52} />
              <div style={pill(C.danger, 34)}>
                <Icon name="alert" size={34} color={C.danger} />
                lie found
              </div>
            </div>
          </Reveal>
        </div>
      </Phase>
      <Phase from={r(252.21)} to={D + 10}>
        <LayerStack
          layers={[
            { label: "what the page sees", sub: "navigator · screen · WebGL" },
            { label: "browser engine · C++", sub: "fingerprint decided here", thickness: 1.6 },
          ]}
          highlight={[1]}
          highlightAt={r(252.6)}
          note="no JS layer"
          noteAt={r(253.6)}
          width={1500}
          height={560}
          labelWidth={520}
          delay={r(252.3)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

const GOOD: PrintField[] = [
  { label: "screen", value: "1536×864", icon: "image" },
  { label: "fonts", value: "Segoe UI · Calibri", icon: "file" },
  { label: "GPU", value: "Intel Iris Xe", icon: "gpu" },
  { label: "timezone", value: "Europe/Lisbon", icon: "clock" },
  { label: "language", value: "pt-PT", icon: "globe" },
];

const BAD: PrintField[] = [
  { label: "screen", value: "1366×768", icon: "image" },
  { label: "fonts", value: "Segoe UI · Calibri", icon: "file" },
  { label: "GPU", value: "NVIDIA A100", icon: "gpu", conflict: true },
  { label: "timezone", value: "Asia/Tokyo", icon: "clock", conflict: true },
  { label: "language", value: "pt-PT", icon: "globe" },
];

const STAMPS = [0, 1, 2];

/**
 * Consistency. The seeded identity fills in field by field and holds
 * together; the random one next to it is a laptop screen with a server GPU
 * and a timezone a hemisphere away. Then three runs with the same seed, and
 * the passport whose parts all agree.
 */
export const Seed: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const good = GOOD.map((f, i) => ({ ...f, at: r(260.1) + i * 14 }));
  const bad = BAD.map((f, i) => ({
    ...f,
    at: [r(264.4), r(264.9), r(265.9), r(267.3), r(267.8)][i],
  }));
  const passport = interpolate(frame, [r(273.3), r(273.3) + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(256.3)}>Consistency</Kicker>
      </div>
      <Phase from={0} to={r(270.67)}>
        <div style={{ display: "flex", gap: 90, alignItems: "flex-start", marginTop: 70 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <DotsMark size={56} delay={r(258.0)} />
            <FingerprintCard
              fields={good}
              title="identity"
              seed={SEED}
              verdictAt={r(268.8)}
              width={780}
              delay={r(257.91)}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Reveal delay={r(264.2)} y={10}>
              <div style={{ fontFamily: F.mono, fontSize: 36, color: C.gray, height: 56, display: "flex", alignItems: "center" }}>
                random spoof
              </div>
            </Reveal>
            <FingerprintCard
              fields={bad}
              title="identity"
              conflictAt={r(268.2)}
              verdictAt={r(268.8)}
              width={780}
              accent={C.gray}
              delay={r(264.2)}
            />
          </div>
        </div>
      </Phase>
      <Phase from={r(270.67)} to={D + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60, marginTop: 40 }}>
          <div style={{ display: "flex", gap: 40 }}>
            {["run 1", "run 2", "run 3"].map((run, i) => (
              <Reveal key={run} delay={r(270.8) + i * 12} y={24}>
                <div
                  style={{
                    width: 480,
                    padding: "28px 34px",
                    borderRadius: 26,
                    display: "flex",
                    flexDirection: "column",
                    gap: 18,
                    background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
                    border: `2px solid ${C.neon}66`,
                  }}
                >
                  <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>{run}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                    <Icon name="fingerprint" size={64} color={C.neon} />
                    <span style={{ fontFamily: F.mono, fontSize: 40, color: C.white }}>seed {SEED}</span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <div
            style={{
              width: 1100,
              height: 380,
              borderRadius: 30,
              padding: 40,
              display: "flex",
              gap: 50,
              background: `linear-gradient(160deg, ${C.teal}33, ${C.bgDeep}F2)`,
              border: `2px solid ${C.teal}`,
              opacity: passport,
              translate: `0px ${(1 - passport) * 30}px`,
            }}
          >
            <div
              style={{
                width: 230,
                height: 290,
                borderRadius: 18,
                background: C.bgDeep,
                border: `2px solid ${C.neon}88`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="user" size={150} color={C.gray} />
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 26, justifyContent: "center" }}>
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white, letterSpacing: 4 }}>PASSPORT</span>
              <div style={{ width: "80%", height: 18, borderRadius: 9, background: `${C.gray}66` }} />
              <div style={{ width: "55%", height: 18, borderRadius: 9, background: `${C.gray}44` }} />
              <div style={{ display: "flex", gap: 30, marginTop: 10 }}>
                {STAMPS.map((s) => (
                  <div
                    key={s}
                    style={{
                      width: 84,
                      height: 84,
                      borderRadius: "50%",
                      border: `3px solid ${C.neon}AA`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      rotate: `${-14 + s * 12}deg`,
                    }}
                  >
                    <Icon name="flag" size={40} color={C.neon} />
                  </div>
                ))}
                <div style={{ marginLeft: "auto", alignSelf: "center" }}>
                  <div style={pill(C.neon, 34)}>
                    <Icon name="check" size={34} color={C.neon} strokeWidth={2.6} />
                    all match
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Staying the same person across time and place: a profile folder carried
 * between sessions; a proxy exit that the timezone and language follow; the
 * same visitor on two days.
 */
export const Persistence: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const flip = frame >= r(285.7);
  const flipBump = interpolate(frame, [r(285.7), r(285.7) + 12], [0, 1], { ...clamp, easing: EASE });
  const match = interpolate(frame, [r(287.6), r(287.6) + 14], [0, 1], { ...clamp, easing: EASE });
  const route = interpolate(frame, [r(283.2), r(284.6)], [0, 1], { ...clamp, easing: EASE });
  const same = interpolate(frame, [r(291.0), r(291.0) + 12], [0, 1], { ...clamp, easing: EASE });

  const node = (icon: IconName, label: string, sub: string, color: string) => (
    <div
      style={{
        width: 380,
        height: 300,
        borderRadius: 28,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
        border: `2px solid ${color}88`,
      }}
    >
      <Icon name={icon} size={96} color={color} />
      <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{label}</span>
      <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>{sub}</span>
    </div>
  );

  const visit = (day: string, at: number) => (
    <Reveal delay={at} y={24}>
      <div
        style={{
          width: 620,
          padding: "40px 46px",
          borderRadius: 28,
          display: "flex",
          flexDirection: "column",
          gap: 26,
          background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
          border: `2px solid ${C.neon}77`,
          boxShadow: glow(C.neon, 0.3 * same),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="clock" size={40} color={C.gray} />
          <span style={{ fontFamily: F.mono, fontSize: 36, color: C.gray }}>{day}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Icon name="fingerprint" size={80} color={C.neon} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ fontFamily: F.mono, fontSize: 40, color: C.white }}>seed {SEED}</span>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>session cookie ✓</span>
          </div>
        </div>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(282.65)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <Reveal delay={r(277.9)}>
            <div
              style={{
                width: 560,
                padding: "46px 50px",
                borderRadius: 30,
                display: "flex",
                flexDirection: "column",
                gap: 26,
                background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
                border: `2px solid ${C.neon}88`,
                boxShadow: glow(C.neon, 0.35),
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <Icon name="folder" size={80} color={C.neon} />
                <span style={{ fontFamily: F.mono, fontSize: 48, color: C.white }}>profile/</span>
              </div>
              {[
                { icon: "cookie" as const, label: "cookies", at: 279.9 },
                { icon: "lock" as const, label: "logins", at: 280.4 },
              ].map((x) => (
                <Reveal key={x.label} delay={r(x.at)} x={-20} y={0}>
                  <div style={{ ...pill(C.teal, 36), color: C.white, alignSelf: "flex-start" }}>
                    <Icon name={x.icon} size={36} color={C.neon} />
                    {x.label}
                  </div>
                </Reveal>
              ))}
            </div>
          </Reveal>
          <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
            {["session 1", "session 2"].map((s, i) => (
              <Reveal key={s} delay={r(280.9) + i * 14} x={30} y={0}>
                <div style={{ position: "relative" }}>
                  <AppWindow url={s} width={720} height={250}>
                    <PageSkeleton opacity={0.45} />
                  </AppWindow>
                  <div style={{ position: "absolute", right: 30, bottom: 30, ...pill(C.neon, 30) }}>
                    <Icon name="user" size={30} color={C.neon} />
                    signed in
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={r(282.65)} to={r(289.39)}>
        <div style={{ position: "absolute", left: 120, right: 120, top: 260, display: "flex", justifyContent: "space-between" }}>
          <Reveal delay={r(282.8)}>{node("fingerprint", "dots", "identity", C.neon)}</Reveal>
          <Reveal delay={r(283.3)}>{node("server", "proxy exit", "Lisbon, PT", C.teal)}</Reveal>
          <Reveal delay={r(283.8)}>{node("globe", "website", "sees the exit", C.gray)}</Reveal>
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          {[
            [500, 770],
            [1150, 1420],
          ].map(([a, b]) => (
            <line
              key={a}
              x1={a + 20}
              y1={410}
              x2={a + 20 + (b - a - 40) * route}
              y2={410}
              stroke={C.neon}
              strokeWidth={4}
              strokeDasharray="14 10"
            />
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 620,
            display: "flex",
            flexDirection: "column",
            gap: 22,
          }}
        >
          {[
            { icon: "clock" as const, from: "America/New_York", to: "Europe/Lisbon" },
            { icon: "globe" as const, from: "en-US", to: "pt-PT" },
          ].map((x) => (
            <Reveal key={x.to} delay={r(284.4)} x={-20} y={0}>
              <div
                style={{
                  ...pill(flip ? C.neon : C.gray, 38),
                  color: flip ? C.neon : C.white,
                  translate: `0px ${(1 - flipBump) * (flip ? -6 : 0)}px`,
                }}
              >
                <Icon name={x.icon} size={38} color={flip ? C.neon : C.gray} />
                {flip ? x.to : x.from}
              </div>
            </Reveal>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            left: 790,
            top: 660,
            ...pill(C.neon, 40),
            opacity: match,
            translate: `0px ${(1 - match) * 20}px`,
          }}
        >
          <Icon name="check" size={40} color={C.neon} strokeWidth={2.6} />
          location = identity
        </div>
      </Phase>

      <Phase from={r(289.39)} to={D + 10}>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          {visit("yesterday", r(289.5))}
          <span style={{ fontFamily: F.display, fontSize: 90, color: C.neon, opacity: same }}>=</span>
          {visit("today", r(290.2))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The confession list from act 2, brought back row for row and flipped clean
 * on each line. The final chip closes the page's search with nothing found.
 */
export const NothingToFind: SceneComponent = ({ start }) => {
  const r = rel(start);
  const clean = [293.1, 294.6, 296.3];
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 190,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 44,
        }}
      >
        {TELLS.map((t, i) => (
          <ProbeRow
            key={t.name}
            name={t.name}
            probe={t.probe}
            found={t.found}
            clean={t.clean}
            at={r(292.95) + i * 3}
            cleanAt={r(clean[i])}
            width={1600}
          />
        ))}
        <Reveal delay={r(297.8)} y={20}>
          <div style={{ ...pill(C.neon, 46), boxShadow: glow(C.neon, 0.6) }}>
            <Icon name="eye" size={48} color={C.neon} />
            0 tells found
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
