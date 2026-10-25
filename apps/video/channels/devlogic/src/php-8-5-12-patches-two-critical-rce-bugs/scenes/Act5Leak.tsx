import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { DayStrip } from "../../shared/DayStrip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { VersionBoard } from "../components/VersionBoard";
import { rel, type SceneComponent } from "../timeline";

/** The leak: IDs circulating two days early, with a wrong severity score. */
export const Leak: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const score = interpolate(frame, [r(315.87), r(315.87) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const clock = interpolate(frame, [r(317.91), r(317.91) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Kicker delay={r(302.69)} accent={C.danger}>
        And then came the leak
      </Kicker>
      <div style={{ height: 40 }} />
      <DayStrip
        days={24}
        month="October 2026"
        marks={[
          { day: 20, label: "IDs leaked", sub: "wrong time", color: C.danger, at: r(304.63) },
          { day: 22, label: "planned release", sub: "14:00 UTC", color: C.gray, at: r(304.63) },
        ]}
      />
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 28, opacity: score }}>
        <div style={{ position: "relative" }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 56,
              color: C.gray,
              textDecoration: "line-through",
              textDecorationColor: C.danger,
            }}
          >
            10.0
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray, textAlign: "center" }}>
            leaked score
          </div>
        </div>
        <Icon name="repeat" size={32} color={C.gray} />
        <div>
          <div style={{ fontFamily: F.bold, fontSize: 56, color: C.neon, textShadow: textGlow(C.neon, 0.5) }}>
            9.2
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 16, color: C.neon, textAlign: "center" }}>
            real score
          </div>
        </div>
      </div>
      <div style={{ height: 30 }} />
      <div style={{ opacity: clock }}>
        <Mono delay={0} size={24} color={C.gray}>
          No technical details got out — but the clock had started
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/** The release pulled forward by a full day, because a patch must be installable. */
export const PulledForward: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const why = interpolate(frame, [r(328.59), r(328.59) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Title delay={r(321.39)} size={42}>
        Release <Highlight delay={r(321.9)}>pulled forward</Highlight> a full day
      </Title>
      <div style={{ height: 44 }} />
      <DayStrip
        days={24}
        month="October 2026"
        marks={[
          { day: 22, label: "planned", sub: "dropped", color: C.gray, at: r(321.39) },
          { day: 21, label: "moved here", sub: "14:00 UTC", color: C.neon, at: r(322.5) },
        ]}
      />
      <div style={{ height: 50 }} />
      <div
        style={{
          opacity: why,
          translate: `0px ${interpolate(why, [0, 1], [16, 0])}px`,
          display: "flex",
          alignItems: "center",
          gap: 16,
          borderRadius: 14,
          border: `1px solid ${C.neon}55`,
          background: C.panelSoft,
          padding: "20px 30px",
        }}
      >
        <Icon name="download" size={32} color={C.neon} />
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>
          A patch nobody can install protects nobody
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The accidentally published exploit video, deleted but copied. */
export const ExploitVideo: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const del = interpolate(frame, [r(339.53), r(339.53) + 14], [0, 1], { ...clamp, easing: EASE });
  const copies = interpolate(frame, [r(340.95), r(340.95) + 20], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Kicker delay={r(334.23)} accent={C.danger}>
        That evening · Calif
      </Kicker>
      <div style={{ height: 40 }} />
      <div style={{ position: "relative", width: 520, height: 300 }}>
        {/* spreading copies behind */}
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 40 + (i + 1) * 36 * copies,
              top: 20 + (i + 1) * 20 * copies,
              width: 440,
              height: 250,
              borderRadius: 16,
              border: `1px solid ${C.danger}55`,
              background: C.bg,
              opacity: copies * (0.6 - i * 0.15),
            }}
          />
        ))}
        {/* the original video card */}
        <div
          style={{
            position: "absolute",
            left: 40,
            top: 20,
            width: 440,
            height: 250,
            borderRadius: 16,
            border: `1px solid ${C.danger}aa`,
            background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
            boxShadow: glow(C.danger, 0.4),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
          }}
        >
          <div
            style={{
              width: 0,
              height: 0,
              borderTop: "26px solid transparent",
              borderBottom: "26px solid transparent",
              borderLeft: `40px solid ${del > 0.5 ? C.gray : C.danger}`,
              marginLeft: 10,
            }}
          />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 26,
              color: del > 0.5 ? C.gray : C.white,
              textDecoration: del > 0.5 ? "line-through" : "none",
              textDecorationColor: C.danger,
            }}
          >
            Exploit video
          </div>
          {del > 0.5 ? (
            <div style={{ fontFamily: F.mono, fontSize: 20, color: C.danger }}>deleted</div>
          ) : null}
        </div>
      </div>
      <div style={{ height: 30 }} />
      <div style={{ opacity: copies }}>
        <Sub delay={0} size={26}>
          Copies spread anyway — public exploits sped up
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

/** Chainguard shipped patched images more than six hours early. */
export const EarlyImages: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const binary = interpolate(frame, [r(352.67), r(352.67) + 16], [0, 1], { ...clamp, easing: EASE });
  const noExp = interpolate(frame, [r(357.87), r(357.87) + 16], [0, 1], { ...clamp, easing: EASE });

  const timePlate = (label: string, time: string, color: string, at: number) => {
    const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
    return (
      <div style={{ opacity: e, translate: `0px ${interpolate(e, [0, 1], [18, 0])}px`, textAlign: "center" }}>
        <div style={{ fontFamily: F.bold, fontSize: 52, color, textShadow: textGlow(color, 0.4) }}>{time}</div>
        <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, marginTop: 6 }}>{label}</div>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Reveal delay={r(344.95)}>
        <Kicker delay={0} accent={C.danger}>
          Release morning · Chainguard broke the embargo
        </Kicker>
      </Reveal>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        {timePlate("Chainguard images", "07:41 UTC", C.danger, r(345.5))}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>6h+ early</div>
          <Icon name="clock" size={34} color={C.gray} />
        </div>
        {timePlate("coordinated release", "14:00 UTC", C.gray, r(345.5))}
      </div>
      <div style={{ height: 44 }} />
      <div style={{ opacity: binary }}>
        <Mono delay={0} size={24} color={C.gray}>
          The fix was now readable in binary form
        </Mono>
      </div>
      <div style={{ height: 16 }} />
      <div style={{ opacity: noExp }}>
        <Sub delay={0} size={24} color={C.white}>
          No working public exploit at release — don't count on that lasting
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

/** The lesson: tools find bugs, people choose the fix — and PHP has too few. */
export const Lesson: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const few = interpolate(frame, [r(374.53), r(374.53) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 70 }}>
      <Kicker delay={r(363.83)} accent={C.neon}>
        The bigger lesson
      </Kicker>
      <div style={{ height: 24 }} />
      <BalanceScale
        width={960}
        height={340}
        from={r(365.53)}
        weightEvery={9}
        tilt={1}
        tiltAt={r(370.15)}
        verdict="Tools find bugs. People choose the fix."
        verdictAt={r(370.15)}
        left={{
          label: "Tools",
          sub: "defenders & attackers alike",
          icon: "cpu",
          weights: ["find bugs", "fast", "at scale"],
          at: r(365.53),
        }}
        right={{
          label: "People",
          sub: "know the whole codebase",
          icon: "users",
          accent: C.neon,
          weights: ["choose the fix"],
          at: r(367.0),
        }}
      />
      <div style={{ height: 24 }} />
      <div style={{ opacity: few }}>
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.danger, textShadow: textGlow(C.danger, 0.4) }}>
          And right now, PHP has too few of them
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Close: check your version, update today. */
export const UpdateNow: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 70 }}>
      <Title delay={r(379.73)} size={58}>
        Check your version. <Highlight delay={r(380.65)}>Update today.</Highlight>
      </Title>
      <div style={{ height: 44 }} />
      <VersionBoard delay={r(379.9)} stagger={4} compact />
    </AbsoluteFill>
  );
};
