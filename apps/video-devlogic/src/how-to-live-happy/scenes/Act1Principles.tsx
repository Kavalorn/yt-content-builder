import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Highlight, Sub, Title } from "../../shared/Type";
import { C, EASE } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * Destination (0.2s → 18.68s)
 * "Most people chase happiness like it's a destination."
 * Establishes the central problem: people treat happiness as an endpoint.
 * Sentence timings from .toon:
 *   0.2-3.52: "Most people chase happiness like it's a destination."
 *   4.32-9.46: "They think it's waiting at the end of some achievement, some salary, some relationship."
 *   10.3-10.72: "It's not."
 *   11.48-16.34: "Happiness is a skill, and like any skill, it improves with practice."
 */
export const Destination: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  // Main title enters at 0.2s, holds until ~10s
  const titleOpacity = interpolate(frame, [r(0.2), r(1.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Pivot to "It's not" at ~10.3s
  const pivot = interpolate(frame, [r(10.3), r(11.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Shift to "Happiness is a skill" at ~11.48s
  const skillEnter = interpolate(frame, [r(11.48), r(12.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 100,
      }}
    >
      {/* First part: Destination problem */}
      {pivot < 0.5 && (
        <div
          style={{
            opacity: titleOpacity,
            transform: `translateY(${interpolate(titleOpacity, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
          }}
        >
          <Title size={68} style={{ lineHeight: 1.2 }}>
            Most people chase happiness like it's a{" "}
            <Highlight>destination</Highlight>.
          </Title>
          <div style={{ height: 60 }} />
          <Sub size={28} style={{ color: C.gray }}>
            Achievement. Salary. Relationship.
          </Sub>
        </div>
      )}

      {/* Transition: It's not */}
      {pivot > 0.3 && pivot < 0.7 && (
        <div
          style={{
            opacity: interpolate(pivot, [0.3, 0.7], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            textAlign: "center",
          }}
        >
          <Title size={56} style={{ color: C.danger }}>
            It's not.
          </Title>
        </div>
      )}

      {/* Second part: Skill mindset */}
      {pivot > 0.5 && (
        <div
          style={{
            opacity: skillEnter,
            transform: `translateY(${interpolate(skillEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
          }}
        >
          <Title size={68} style={{ lineHeight: 1.2 }}>
            Happiness is a <Highlight>skill</Highlight>.
          </Title>
          <div style={{ height: 40 }} />
          <Sub size={28} style={{ color: C.neon }}>
            Like any skill, it improves with practice.
          </Sub>
        </div>
      )}
    </AbsoluteFill>
  );
};

/**
 * StopComparing (19.5s → 29.44s)
 * "Stop comparing your insides to everyone else's outsides."
 * Addresses the social comparison trap with evidence: social media is a highlight reel.
 * Sentence timings:
 *   19.5-23.86: "First: stop comparing your insides to everyone else's outsides."
 *   24.82-26.78: "Social media is a highlight reel."
 *   27.24-29.44: "You're not seeing anyone's real struggle."
 */
export const StopComparing: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  const enterA = interpolate(frame, [r(19.5), r(20.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const enterB = interpolate(frame, [r(24.82), r(26)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 100,
      }}
    >
      {enterA > 0 && (
        <div
          style={{
            opacity: enterA,
            transform: `translateY(${interpolate(enterA, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
          }}
        >
          <Title size={64} style={{ lineHeight: 1.2 }}>
            Stop comparing your <Highlight>insides</Highlight> to everyone's{" "}
            <Highlight>outsides</Highlight>.
          </Title>
          <div style={{ height: 80 }} />
        </div>
      )}

      {enterB > 0 && enterA > 0.7 && (
        <div
          style={{
            opacity: enterB,
            transform: `translateY(${interpolate(enterB, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
          }}
        >
          <Sub size={32} style={{ color: C.neon, fontWeight: 600 }}>
            Social media is a highlight reel.
          </Sub>
          <div style={{ height: 40 }} />
          <Sub size={26} style={{ color: C.gray }}>
            You're seeing a curated version, not real struggle.
          </Sub>
        </div>
      )}
    </AbsoluteFill>
  );
};

/**
 * TinyRoutine (30.32s → 41.38s)
 * "Build a tiny routine. Just 15 minutes a day."
 * Introduces the first actionable habit stack: gratitude, walk, call.
 * Sentence timings:
 *   30.32-32.52: "Second: build a tiny routine."
 *   33.08-34.38: "Not a complete overhaul."
 *   34.8-36.22: "Just fifteen minutes a day."
 *   36.68-38.62: "Write three things you're grateful for."
 *   39.18-39.42: "Walk."
 *   39.9-41.38: "Call someone you care about."
 */
export const TinyRoutine: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  const titleEnter = interpolate(frame, [r(30.32), r(31.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const gratitudeEnter = interpolate(frame, [r(36.68), r(37.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const walkEnter = interpolate(frame, [r(39.18), r(39.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const callEnter = interpolate(frame, [r(39.9), r(41)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const habits = [
    { label: "Gratitude", opacity: gratitudeEnter, delay: 0 },
    { label: "Walk", opacity: walkEnter, delay: 40 },
    { label: "Connect", opacity: callEnter, delay: 80 },
  ];

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 100,
      }}
    >
      {titleEnter > 0 && (
        <div
          style={{
            opacity: titleEnter,
            transform: `translateY(${interpolate(titleEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
            marginBottom: 80,
          }}
        >
          <Title size={64} style={{ lineHeight: 1.2 }}>
            Build a <Highlight>tiny</Highlight> routine.
          </Title>
          <div style={{ height: 40 }} />
          <Sub size={28} style={{ color: C.gray }}>
            Just 15 minutes a day.
          </Sub>
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 80,
          maxWidth: 1200,
        }}
      >
        {habits.map((habit, i) => (
          <div
            key={i}
            style={{
              textAlign: "center",
              opacity: habit.opacity,
              transform: `translateY(${interpolate(habit.opacity, [0, 1], [60, 0], {
                easing: EASE,
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px)`,
            }}
          >
            <div
              style={{
                fontSize: 72,
                fontWeight: 700,
                color: C.neon,
                marginBottom: 20,
              }}
            >
              {String(i + 1)}
            </div>
            <Sub size={32} style={{ color: C.neon, fontWeight: 600 }}>
              {habit.label}
            </Sub>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * LowerExpectations (42.48s → 55.6s)
 * "Lower your expectations. When you expect less, everything becomes a small win."
 * Reframes disappointment as an expectation management problem.
 * Sentence timings:
 *   42.48-46.16: "Small, repeated actions matter more than motivation ever will."
 *   46.92-49.02: "Third: lower your expectations."
 *   49.58-52.06: "You can't be happy if you're always disappointed."
 *   52.5-55.6: "When you expect less, everything becomes a small win."
 */
export const LowerExpectations: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  const titleEnter = interpolate(frame, [r(46.92), r(48)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const bodyEnter = interpolate(frame, [r(52.5), r(53.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 100,
      }}
    >
      {titleEnter > 0 && (
        <div
          style={{
            opacity: titleEnter,
            transform: `translateY(${interpolate(titleEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
            marginBottom: 80,
          }}
        >
          <Title size={72} style={{ lineHeight: 1.2 }}>
            <Highlight>Lower</Highlight> your expectations.
          </Title>
        </div>
      )}

      {bodyEnter > 0 && (
        <div
          style={{
            opacity: bodyEnter,
            transform: `translateY(${interpolate(bodyEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1000,
          }}
        >
          <Sub size={32} style={{ color: C.neon }}>
            When you expect less,
          </Sub>
          <div style={{ height: 20 }} />
          <Sub size={32} style={{ color: C.neon, fontWeight: 600 }}>
            everything becomes a small win.
          </Sub>
        </div>
      )}
    </AbsoluteFill>
  );
};

/**
 * HelpSomeone (56.64s → 74.18s)
 * "Help someone. Purpose comes from service. The happiest people matter to someone else."
 * Concludes with the counterintuitive insight: purpose comes from serving others.
 * Sentence timings:
 *   56.64-58.04: "Finally: help someone."
 *   58.28-58.82: "Seriously."
 *   59.24-60.56: "Purpose comes from service."
 *   61.3-63.72: "The happiest people I know aren't the richest."
 *   64.18-65.98: "They're the ones who matter to someone else."
 *   66.52-68.6: "This is simpler than any self-help book."
 *   69.2-74.18: "If you want more ways to hack your actual life, not just your mindset, subscribe."
 */
export const HelpSomeone: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  const helpEnter = interpolate(frame, [r(56.64), r(57.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const purposeEnter = interpolate(frame, [r(59.24), r(60.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const happyEnter = interpolate(frame, [r(61.3), r(62.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const matterEnter = interpolate(frame, [r(64.18), r(65.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const ctaEnter = interpolate(frame, [r(69.2), r(70.3)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 100,
      }}
    >
      {helpEnter > 0 && (
        <div
          style={{
            opacity: helpEnter,
            transform: `translateY(${interpolate(helpEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
          }}
        >
          <Title size={68} style={{ lineHeight: 1.2 }}>
            <Highlight>Help</Highlight> someone.
          </Title>
        </div>
      )}

      {purposeEnter > 0 && helpEnter > 0.6 && (
        <div
          style={{
            opacity: purposeEnter,
            transform: `translateY(${interpolate(purposeEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1000,
            marginTop: 60,
          }}
        >
          <Sub size={32} style={{ color: C.neon, fontWeight: 600 }}>
            Purpose comes from service.
          </Sub>
        </div>
      )}

      {happyEnter > 0 && (
        <div
          style={{
            opacity: happyEnter,
            transform: `translateY(${interpolate(happyEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
            marginTop: 80,
          }}
        >
          <Title size={56} style={{ lineHeight: 1.3 }}>
            The happiest people aren't the{" "}
            <Highlight>richest</Highlight>.
          </Title>
        </div>
      )}

      {matterEnter > 0 && (
        <div
          style={{
            opacity: matterEnter,
            transform: `translateY(${interpolate(matterEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1100,
            marginTop: 40,
          }}
        >
          <Sub size={32} style={{ color: C.neon, fontWeight: 600 }}>
            They're the ones who matter to someone else.
          </Sub>
        </div>
      )}

      {ctaEnter > 0 && (
        <div
          style={{
            opacity: ctaEnter,
            transform: `translateY(${interpolate(ctaEnter, [0, 1], [40, 0], {
              easing: EASE,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textAlign: "center",
            maxWidth: 1000,
            marginTop: 100,
          }}
        >
          <Title size={48} style={{ color: C.neon }}>
            Subscribe
          </Title>
        </div>
      )}
    </AbsoluteFill>
  );
};
