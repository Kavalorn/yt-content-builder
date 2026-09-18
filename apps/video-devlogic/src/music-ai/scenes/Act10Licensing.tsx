import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { TileField } from "../../shared/TileField";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { ALL, LOGO_DIR, MINIMAX, SUNO, UDIO } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Act 10 is the only act where all three platforms agree, so it is also the
   only act where the three accents appear together without competing. The
   colour system goes quiet here and `C.danger` carries the act — which is
   what makes the last scene, a warning aimed at the viewer rather than at a
   vendor, land harder than any of the comparisons did.
   ──────────────────────────────────────────────────────────────────────── */

export const TreacherousGround: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Icon name="shield" size={150} color={C.danger} />
    <div style={{ height: 30 }} />
    <Kicker delay={off(0.4)} accent={C.danger}>
      The legal landscape
    </Kicker>
    <div style={{ height: 34 }} />
    {/* Lands on the word itself, so the shield is not left holding the frame
        alone for four seconds waiting for the consequences to be named. */}
    <Reveal delay={off(1.9)} duration={16} y={24}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 118,
          letterSpacing: 10,
          color: C.white,
          textShadow: textGlow(C.danger, 1.1),
        }}
      >
        TREACHEROUS
      </div>
    </Reveal>
    <div style={{ height: 46 }} />
    <div style={{ display: "flex", gap: 34 }}>
      {["copyright strikes", "legal action"].map((t, i) => (
        <Reveal key={t} delay={off(5.0 + i * 1.1)} duration={14} y={22}>
          <div
            style={{
              padding: "24px 46px",
              borderRadius: 14,
              border: `2px solid ${C.danger}`,
              background: `${C.danger}12`,
              fontFamily: F.bold,
              fontSize: 40,
              letterSpacing: 3,
              color: C.danger,
              textShadow: textGlow(C.danger, 0.9),
            }}
          >
            {t.toUpperCase()}
          </div>
        </Reveal>
      ))}
    </div>
  </AbsoluteFill>
);

/** All three, together, for the first time since act 1 — and the reason they
 * are together is that on this point there is nothing to choose between them. */
export const FreeTierNoOwnership: SceneComponent = () => {
  const frame = useCurrentFrame();
  const band = interpolate(frame, [off(4.0), off(4.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Mono delay={off(0.2)} size={24} color={C.gray} style={{ letterSpacing: 5 }}>
        ON THE FREE TIERS
      </Mono>
      <div style={{ height: 50 }} />
      <div style={{ position: "relative" }}>
        <div style={{ display: "flex", gap: 100 }}>
          {ALL.map((p, i) => (
            <Mark key={p.name} platform={p} delay={off(1.0 + i * 0.7)} size={84} />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            inset: "-30px -70px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `${C.bg}cc`,
            border: `2px solid ${C.danger}`,
            borderRadius: 16,
            opacity: band,
            fontFamily: F.bold,
            fontSize: 68,
            letterSpacing: 6,
            color: C.danger,
            textShadow: textGlow(C.danger, 1),
          }}
        >
          YOU DO NOT OWN IT
        </div>
      </div>
      <div style={{ height: 54 }} />
      <div style={{ display: "flex", gap: 30 }}>
        <Chip delay={off(6.2)} accent={C.danger} size={30}>
          the platform retains the rights
        </Chip>
        <Chip delay={off(7.6)} accent={C.danger} size={30}>
          personal, non-commercial use only
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** 5.6 s. Three destinations, three crosses — this is the one moment in the
 * film where a logo is the fastest possible way to name a place. */
export const CannotUpload: SceneComponent = () => {
  const frame = useCurrentFrame();
  const dests = [
    { logo: "spotify", label: "Spotify", at: 0.6 },
    { logo: "applemusic", label: "Apple Music", at: 1.5 },
    { logo: "youtube", label: "YouTube", at: 2.4 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 120 }}>
        {dests.map((d) => {
          const at = off(d.at);
          const cross = off(d.at + 0.8);
          return (
            <div
              key={d.label}
              style={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 20,
                opacity: interpolate(frame, [at, at + 12], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                }),
              }}
            >
              <Img
                src={staticFile(`resources/${LOGO_DIR}/logos/${d.logo}.svg`)}
                style={{ width: 130, height: 130 }}
              />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  letterSpacing: 2,
                  color: C.white,
                }}
              >
                {d.label}
              </div>
              <div
                style={{
                  position: "absolute",
                  top: 10,
                  opacity: frame >= cross ? 1 : 0,
                }}
              >
                <Icon name="cross" size={140} color={C.danger} strokeWidth={4} />
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ height: 60 }} />
      <Mono delay={off(3.6)} size={30} color={C.danger} style={{ letterSpacing: 4 }}>
        NOT ON A FREE GENERATION
      </Mono>
    </AbsoluteFill>
  );
};

/** The switch, drawn as a switch: one row of rights, two states. */
export const PaidChangesTerms: SceneComponent = () => {
  const frame = useCurrentFrame();
  const paid = frame >= off(5.2);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 40, marginBottom: 50 }}>
        <Chip delay={off(0.4)} accent={paid ? C.gray : C.danger} size={32}>
          free tier
        </Chip>
        <div style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>→</div>
        <Chip delay={off(1.4)} accent={paid ? C.neon : C.gray} solid={paid} size={32}>
          paid tier · paid API usage
        </Chip>
      </div>

      <div
        style={{
          padding: "44px 90px",
          borderRadius: 20,
          border: `2px solid ${paid ? C.neon : C.danger}`,
          background: `${paid ? C.neon : C.danger}12`,
          boxShadow: glow(paid ? C.neon : C.danger, 1),
          fontFamily: F.bold,
          fontSize: 64,
          letterSpacing: 5,
          color: paid ? C.neon : C.danger,
          textAlign: "center",
        }}
      >
        {paid ? "FULL COMMERCIAL RIGHTS" : "NO COMMERCIAL RIGHTS"}
      </div>

      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 60 }}>
        {ALL.map((p, i) => (
          <Mark key={p.name} platform={p} delay={off(2.4 + i * 0.5)} size={54} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const CommercialRights: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <BulletList
      items={[
        { text: "Distribute the tracks", icon: <Icon name="check" size={30} color={C.neon} /> },
        { text: "Sell them to clients", icon: <Icon name="check" size={30} color={C.neon} /> },
        { text: "Use them in monetised media", icon: <Icon name="check" size={30} color={C.neon} /> },
      ]}
      delays={[off(0.4), off(1.6), off(2.8)]}
      accent={C.neon}
      size={44}
      gap={30}
      style={{ width: 1100 }}
    />
    <div style={{ height: 60 }} />
    <Reveal delay={off(5.0)} duration={14} y={22}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "24px 48px",
          borderRadius: 14,
          border: `1px solid ${C.qwen}66`,
          background: `${C.qwen}10`,
        }}
      >
        <Icon name="fingerprint" size={40} color={C.qwen} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 38,
            letterSpacing: 2,
            color: C.qwen,
          }}
        >
          NOW LEARN HOW CONTENT ID WORKS
        </div>
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** "Microscopic" is a proportion, and a proportion is the one thing
 * `TileField` states better than any sentence: one lit tile in a field you
 * cannot count. No percentage is printed, because the narration gives none. */
export const ProbabilityCollision: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mono delay={off(0.2)} size={24} color={C.gray} style={{ letterSpacing: 5 }}>
      GENERATION IS PROBABILITY
    </Mono>
    <div style={{ height: 40 }} />
    <TileField
      cols={66}
      rows={22}
      ratio={0.0014}
      from={off(2.6)}
      to={off(4.2)}
      failColor={C.danger}
      passColor={C.teal}
      gap={5}
      seed={12}
      style={{ width: 1440 }}
    />
    <div style={{ height: 44 }} />
    <Reveal delay={off(5.4)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 44,
          letterSpacing: 3,
          color: C.danger,
          textAlign: "center",
        }}
      >
        A MICROSCOPIC CHANCE OF RESEMBLING SOMETHING REAL
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The film's colour system doing actual work: each defence is the platform's
 * own signature strength, so the viewer reads three answers without a legend. */
export const AlwaysModify: SceneComponent = () => {
  const moves = [
    { p: UDIO, action: "INPAINT\nTHE MELODY", at: 3.0 },
    { p: MINIMAX, action: "ENFORCE YOUR OWN\nCHORD PROGRESSION", at: 5.6 },
    { p: SUNO, action: "SPLIT THE STEMS,\nREMIX THE VOCAL", at: 8.2 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)} accent={C.neon}>
        Always modify the generated track
      </Kicker>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", gap: 50 }}>
        {moves.map((m) => (
          <Reveal key={m.p.name} delay={off(m.at)} duration={16} y={26}>
            <div
              style={{
                width: 480,
                padding: "42px 26px",
                borderRadius: 20,
                border: `1px solid ${m.p.accent}55`,
                background: `${m.p.accent}0E`,
                boxShadow: glow(m.p.accent, 0.7),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 26,
              }}
            >
              <Mark platform={m.p} delay={off(m.at)} size={60} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  lineHeight: 1.3,
                  letterSpacing: 2,
                  textAlign: "center",
                  color: m.p.accent,
                  whiteSpace: "pre-line",
                }}
              >
                {m.action}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** The last beat of the act points away from the viewer's own risk and toward
 * the damage they can do to other people — which is the stronger reason. */
export const NeverRegisterRaw: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Panel delay={off(0.3)} accent={C.danger} width={1300} padding={40}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 52,
          letterSpacing: 3,
          color: C.danger,
          textAlign: "center",
        }}
      >
        NEVER REGISTER A RAW GENERATION
      </div>
    </Panel>
    <div style={{ height: 20 }} />
    <Mono delay={off(1.4)} size={24} color={C.gray} style={{ letterSpacing: 3 }}>
      CONTENT ID · PERFORMANCE RIGHTS ORGANISATIONS
    </Mono>

    <div style={{ height: 54 }} />
    <FlowChain
      nodes={[
        { label: "RAW AI TRACK" },
        { label: "REGISTERED" },
        { label: "POLLUTED DATABASE" },
        { label: "FALSE CLAIMS", sub: "against other creators" },
      ]}
      accent={C.danger}
      lossy
      delay={off(4.6)}
      stagger={20}
      nodeWidth={290}
      compact
    />
  </AbsoluteFill>
);
