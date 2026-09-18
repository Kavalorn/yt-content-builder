import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Beat } from "../../shared/Scene";
import { SourceFrame } from "../../shared/SourceFrame";
import { CountUp, StatCard } from "../../shared/Stat";
import { Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** METR's own methodology diagram — the study design is the credibility, so
 * show the real thing rather than describing it. */
export const MetrSetup: SceneComponent = () => {
  const at = off;
  const cut = at(9.5);

  return (
    <AbsoluteFill name="MetrSetup">
      <Beat from={0} duration={cut}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <Title delay={at(0.4)} size={96}>
            We can’t measure this.
          </Title>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(22.8) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
        >
          <SourceFrame
            src="resources/yt-video-2/charts/metr-2025-methodology.png"
            source="METR · randomised controlled trial · July 2025"
            accent={C.neon}
            width={1180}
            height={420}
            delay={at(10.2) - cut}
          />
          <div style={{ display: "flex", gap: 90 }}>
            {[
              { v: "16", l: "experienced OSS developers", d: 10.5 },
              { v: "246", l: "real tasks in their own repos", d: 14.5 },
              { v: "22k+", l: "average stars", d: 17.4 },
            ].map((s) => (
              <StatCard
                key={s.l}
                delay={at(s.d) - cut}
                accent={C.white}
                size={68}
                label={s.l}
                value={s.v}
              />
            ))}
          </div>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/**
 * The famous result, twice: my own three-bar reading synced to the narration,
 * then METR's published chart so nobody has to take my version on trust.
 */
export const MetrResult: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();
  const cut = at(11.0);

  const bars = [
    { k: "they predicted", v: 24, c: C.ai, d: 0.4 },
    { k: "what happened", v: -19, c: C.danger, d: 4.9 },
    { k: "what they believed after", v: 20, c: C.ai, d: 7.2 },
  ];

  const MID = 190;

  return (
    <AbsoluteFill name="MetrResult">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <div
            style={{
              display: "flex",
              gap: 90,
              alignItems: "center",
              height: 460,
            }}
          >
            {bars.map((b) => {
              const h = interpolate(
                frame,
                [at(b.d), at(b.d + 1.2)],
                [0, (Math.abs(b.v) / 24) * 160],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
              );
              const up = b.v > 0;
              return (
                <div
                  key={b.k}
                  style={{ width: 330, height: MID * 2, position: "relative" }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: MID,
                      left: 0,
                      right: 0,
                      height: 1,
                      background: "rgba(255,255,255,0.14)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: up ? MID - h : MID,
                      left: 40,
                      right: 40,
                      height: h,
                      borderRadius: 8,
                      background: `${b.c}2e`,
                      border: `1px solid ${b.c}88`,
                      boxShadow: glow(b.c, 0.7),
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: up ? MID - h - 62 : MID + h + 14,
                      left: 0,
                      right: 0,
                      textAlign: "center",
                      fontFamily: F.bold,
                      fontSize: 52,
                      color: b.c,
                      textShadow: textGlow(b.c, 1),
                      opacity: interpolate(frame, [at(b.d), at(b.d + 0.6)], [0, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      }),
                    }}
                  >
                    {b.v > 0 ? "+" : ""}
                    {b.v}%
                  </div>
                  <div
                    style={{
                      position: "absolute",
                      bottom: -78,
                      left: 0,
                      right: 0,
                      textAlign: "center",
                      fontFamily: F.mono,
                      fontSize: 20,
                      letterSpacing: 2,
                      textTransform: "uppercase",
                      color: C.gray,
                    }}
                  >
                    {b.k}
                  </div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(16.6) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 30 }}
        >
          <SourceFrame
            src="resources/yt-video-2/charts/metr-2025-forecast-vs-observed.png"
            source="METR · forecast vs observed"
            accent={C.danger}
            width={1080}
            height={430}
            delay={0}
          />
          <StatCard
            delay={at(12.8) - cut}
            accent={C.danger}
            size={92}
            label="points between what they felt and what was measured"
            value={<CountUp to={39} delay={at(12.8) - cut} duration={34} />}
          />
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/**
 * The follow-up. Note the sign: still a slowdown — see FACT-CHECK.md §1, the
 * research dossier had this backwards. METR's own timeline chart carries it.
 */
export const MetrFollowup: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="MetrFollowup"
      style={{ alignItems: "center", justifyContent: "center", gap: 36 }}
    >
      <SourceFrame
        src="resources/yt-video-2/charts/metr-2026-uplift-timeline.png"
        source="METR · February 2026 update"
        accent={C.danger}
        width={1140}
        height={420}
        delay={at(0.6)}
      />

      <div style={{ display: "flex", gap: 80 }}>
        <StatCard
          delay={at(2.6)}
          accent={C.white}
          size={76}
          label="developers · 800+ tasks"
          value="57"
        />
        <StatCard
          delay={at(5.1)}
          accent={C.danger}
          size={76}
          label="original cohort · still slower"
          value={<CountUp to={18} prefix="−" suffix="%" delay={at(5.1)} duration={28} />}
        />
      </div>

      {/* METR arguing against its own headline — that is the point */}
      <div
        style={{
          display: "flex",
          gap: 20,
          opacity: interpolate(frame, [at(9.2), at(10.0)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        {["selection effects", "30–50% withheld tasks", "a likely lower bound"].map(
          (t) => (
            <div
              key={t}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 24px",
                borderRadius: 999,
                border: `1px solid ${C.neon}44`,
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                color: C.neon,
              }}
            >
              <Icon name="check" size={20} color={C.neon} />
              {t}
            </div>
          ),
        )}
      </div>
    </AbsoluteFill>
  );
};

/** One question, three incompatible answers, plotted on one axis. */
export const Spread: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  // −30 … +60 axis
  const W = 1400;
  const pos = (v: number) => ((v + 30) / 90) * W;

  const marks = [
    { k: "controlled studies", lo: 20, hi: 56, c: C.ai, d: 3.8 },
    { k: "the most rigorous RCT", lo: -19, hi: -19, c: C.danger, d: 6.9 },
    { k: "telemetry · 10,000 devs", lo: 0, hi: 0, c: C.gray, d: 10.2 },
  ];

  return (
    <AbsoluteFill
      name="Spread"
      style={{ alignItems: "center", justifyContent: "center", gap: 50 }}
    >
      <Sub delay={at(0.4)} size={28}>
        published estimates · “how much faster does AI make a developer?”
      </Sub>

      <div style={{ position: "relative", width: W, height: 280 }}>
        {/* axis */}
        <div
          style={{
            position: "absolute",
            top: 128,
            left: 0,
            width: W,
            height: 2,
            background: "rgba(255,255,255,0.16)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 100,
            left: pos(0) - 1,
            width: 2,
            height: 58,
            background: "rgba(255,255,255,0.4)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 168,
            left: pos(0) - 20,
            fontFamily: F.mono,
            fontSize: 20,
            color: C.gray,
          }}
        >
          0%
        </div>

        {marks.map((m, i) => {
          const e = interpolate(frame, [at(m.d), at(m.d + 0.7)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const y = 40 + i * 30;
          return (
            <div key={m.k} style={{ opacity: e }}>
              <div
                style={{
                  position: "absolute",
                  top: y + 60,
                  left: pos(m.lo),
                  width: Math.max(12, pos(m.hi) - pos(m.lo)),
                  height: 12,
                  borderRadius: 8,
                  background: m.c,
                  boxShadow: glow(m.c, 0.9),
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: y + 24,
                  left: pos(m.lo),
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: m.c,
                  whiteSpace: "nowrap",
                }}
              >
                {m.k}
              </div>
            </div>
          );
        })}
      </div>

      <Title delay={at(18.7)} size={78} accent={C.danger}>
        They can’t agree on the sign.
      </Title>
    </AbsoluteFill>
  );
};

/** The landing. One line only — the narration carries the rest. */
export const WhereILand: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="WhereILand"
      style={{ alignItems: "center", justifyContent: "center", gap: 48 }}
    >
      {/* the job splitting apart, visually */}
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <div
          style={{
            padding: "34px 56px",
            borderRadius: 16,
            border: `1px solid ${C.ai}44`,
            background: `${C.ai}0c`,
            opacity: interpolate(frame, [at(6.4), at(7.2)], [0, 0.4], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
            position: "relative",
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 46, color: C.ai }}>
            Figma → markup
          </div>
          <div
            style={{
              position: "absolute",
              left: 20,
              right: 20,
              top: "52%",
              height: 4,
              borderRadius: 4,
              background: C.danger,
              boxShadow: glow(C.danger, 0.8),
              transformOrigin: "left center",
              scale: `${interpolate(frame, [at(7.4), at(8.2)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              })} 1`,
            }}
          />
        </div>

        <div
          style={{
            padding: "34px 56px",
            borderRadius: 16,
            border: `1px solid ${C.neon}66`,
            background: `${C.neon}12`,
            boxShadow: glow(C.neon, 0.6),
            opacity: interpolate(frame, [at(9.8), at(10.6)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 46, color: C.neon }}>
            owning what ships
          </div>
        </div>
      </div>

      <Title delay={at(1.8)} size={82}>
        Frontend isn’t dying.
      </Title>
    </AbsoluteFill>
  );
};

/**
 * What is left. Each item gets an icon and a concrete failure it prevents —
 * the narration already says the sentence, so the screen adds the specifics
 * it does not have time for.
 */
export const WhatsLeft: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const rows = [
    { icon: "target" as const, k: "what should exist", v: "before a line is generated", d: 1.2 },
    { icon: "layers" as const, k: "what breaks at 10,000 rows", v: "bad network · RTL · offline", d: 2.7 },
    { icon: "shield" as const, k: "a div with an onClick", v: "is a lawsuit", d: 7.4 },
    { icon: "check" as const, k: "plausible ≠ correct", v: "the whole era in one line", d: 10.5 },
  ];

  return (
    <AbsoluteFill
      name="WhatsLeft"
      style={{ alignItems: "center", justifyContent: "center", gap: 22 }}
    >
      {rows.map((r) => (
        <div
          key={r.k}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            width: 1280,
            padding: "22px 34px",
            borderRadius: 14,
            background: C.panelSoft,
            border: `1px solid ${C.neon}2e`,
            opacity: interpolate(frame, [at(r.d), at(r.d + 0.7)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
            translate: `0px ${interpolate(frame, [at(r.d), at(r.d + 0.9)], [16, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            })}px`,
          }}
        >
          <Icon name={r.icon} size={40} color={C.neon} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
              {r.k}
            </div>
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.gray,
            }}
          >
            {r.v}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

/** Close + outro CTA. */
export const Close: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();
  const cut = at(7.0);

  return (
    <AbsoluteFill name="Close">
      <Beat from={0} duration={cut}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <Title delay={at(1.9)} size={82} accent={C.neon}>
            Be accountable for what the machine produced.
          </Title>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(22.28) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
        >
          <div
            style={{
              padding: "24px 60px",
              borderRadius: 999,
              background: C.neon,
              boxShadow: glow(C.neon, 1.8),
              fontFamily: F.bold,
              fontSize: 50,
              color: "#08211E",
              opacity: interpolate(frame, [6, 20], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            Subscribe
          </div>

          {/* the receipts, named — this is the credibility play, not a subtitle */}
          <div
            style={{
              display: "flex",
              gap: 14,
              flexWrap: "wrap",
              justifyContent: "center",
              maxWidth: 1400,
              opacity: interpolate(
                frame,
                [at(12.4) - cut, at(13.4) - cut],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
              ),
            }}
          >
            {[
              "WebAIM Million 2026",
              "DORA 2026",
              "Faros AI",
              "GitClear",
              "Veracode",
              "METR",
              "arXiv:2603.13036",
              "Stack Overflow 2025",
              "UsableNet",
              "BLS",
            ].map((s) => (
              <div
                key={s}
                style={{
                  padding: "10px 22px",
                  borderRadius: 999,
                  border: `1px solid ${C.neon}33`,
                  fontFamily: F.mono,
                  fontSize: 21,
                  letterSpacing: 1.5,
                  color: C.gray,
                }}
              >
                {s}
              </div>
            ))}
          </div>
          <Sub delay={at(13.0) - cut} size={26}>
            all linked in the description
          </Sub>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};
