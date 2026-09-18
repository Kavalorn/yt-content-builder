import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { ScoreGrid } from "../../shared/ScoreGrid";
import { Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { ALL, COLUMNS, MINIMAX, SUNO, UDIO, type Platform } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Three verdict cards built from one component, so the differences between
   them are only the words. Any variation in layout here would read as one
   platform being favoured by the edit rather than by the argument.
   ──────────────────────────────────────────────────────────────────────── */

const Verdict: React.FC<{
  platform: Platform;
  criteria: string[];
  closing: string;
  delays: number[];
  closingAt: number;
}> = ({ platform, criteria, closing, delays, closingAt }) => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mono size={22} color={C.gray} style={{ letterSpacing: 5 }}>
      CHOOSE THIS IF
    </Mono>
    <div style={{ height: 34 }} />
    <BulletList
      items={criteria}
      delays={delays}
      accent={platform.accent}
      size={38}
      gap={24}
      style={{ width: 1320 }}
    />
    <div style={{ height: 52 }} />
    <Reveal delay={closingAt} duration={16} y={26}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 44,
          padding: "34px 70px",
          borderRadius: 22,
          border: `2px solid ${platform.accent}`,
          background: `${platform.accent}12`,
          boxShadow: glow(platform.accent, 1.2),
        }}
      >
        <Mark platform={platform} delay={closingAt} size={76} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 36,
            lineHeight: 1.3,
            letterSpacing: 2,
            color: platform.accent,
            whiteSpace: "pre-line",
            textShadow: textGlow(platform.accent, 0.9),
          }}
        >
          {closing}
        </div>
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** 2.6 s. The whole film as one grid, then straight into the three cards. */
export const ToSummarize: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <ScoreGrid
      columns={COLUMNS}
      rows={[
        { label: "Vocals and hooks", scores: [3, 2, 2] },
        { label: "Electronic and hip hop", scores: [1, 3, 1] },
        { label: "Orchestral and acoustic", scores: [1, 2, 3] },
        { label: "Editing control", scores: [1, 3, 2] },
        { label: "Files and fidelity", scores: [1, 3, 3] },
        { label: "API and automation", scores: [0, 0, 3] },
      ]}
      delay={0}
      stagger={4}
      width={1340}
      note="judgements from this video's listening notes — not a benchmark"
    />
  </AbsoluteFill>
);

export const ChooseSuno: SceneComponent = () => (
  <Verdict
    platform={SUNO}
    criteria={[
      "Fun, catchy, radio-style pop songs",
      "The least amount of effort",
      "Emotional vocal delivery over pristine mixing",
    ]}
    delays={[off(0.4), off(3.0), off(5.4)]}
    closing={"THE MOST ACCESSIBLE\nAND MUSICAL PLATFORM"}
    closingAt={off(10.6)}
  />
);

export const ChooseUdio: SceneComponent = () => (
  <Verdict
    platform={UDIO}
    criteria={[
      "You are an audio purist or a beatmaker",
      "You dictate every single hi-hat placement",
      "You control the stereo width yourself",
      "You regenerate one verse without losing the song",
    ]}
    delays={[off(0.6), off(3.4), off(6.0), off(8.6)]}
    closing={"A TRUE DIGITAL\nAUDIO WORKSTATION"}
    closingAt={off(13.4)}
  />
);

export const ChooseMiniMax: SceneComponent = () => (
  <Verdict
    platform={MINIMAX}
    criteria={[
      "You are a developer, an enterprise, or a film composer",
      "Hyper-realistic orchestral music from reference audio",
      "No consumer web interface in the loop",
    ]}
    delays={[off(0.6), off(4.2), off(8.0)]}
    closing={"CHAMPION OF INFRASTRUCTURE\nAND ACOUSTIC REALISM"}
    closingAt={off(12.4)}
  />
);

export const LandscapeChanged: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 92,
          lineHeight: 1.15,
          letterSpacing: 3,
          textAlign: "center",
          color: C.white,
          opacity: interpolate(frame, [off(0.2), off(1.2)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        THE LANDSCAPE
        <br />
        PERMANENTLY CHANGED
      </div>
      <div style={{ height: 50 }} />
      <Reveal delay={off(3.4)} duration={16} y={24}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 48,
            letterSpacing: 5,
            color: C.neon,
            textShadow: textGlow(C.neon, 1.1),
          }}
        >
          THESE TOOLS ARE NO LONGER OPTIONAL
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The one call to action in the film, at the only place it belongs — after
 * the argument is finished and while the voice is asking for it. */
export const Subscribe: SceneComponent = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={off(0.3)} y={26}>
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 180,
            height: 180,
            objectFit: "contain",
            filter: `drop-shadow(0 0 34px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
        <Reveal delay={off(1.4)} y={22}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "24px 46px",
              borderRadius: 999,
              border: `1px solid ${C.neon}66`,
              fontFamily: F.bold,
              fontSize: 42,
              color: C.neon,
            }}
          >
            <Icon name="check" size={34} color={C.neon} />
            Like
          </div>
        </Reveal>

        <Reveal delay={off(2.6)} y={22}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "26px 56px",
              borderRadius: 999,
              background: `${C.neon}18`,
              border: `1px solid ${C.neon}88`,
              boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
              fontFamily: F.bold,
              fontSize: 52,
              color: C.neon,
            }}
          >
            Subscribe
          </div>
        </Reveal>

        <Reveal delay={off(4.0)} y={22}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "24px 46px",
              borderRadius: 999,
              border: `1px solid ${C.neon}66`,
              fontFamily: F.bold,
              fontSize: 42,
              color: C.neon,
            }}
          >
            <Icon name="bolt" size={34} color={C.neon} />
            Notifications
          </div>
        </Reveal>
      </div>

      <div style={{ height: 54 }} />
      <Mono delay={off(7.6)} size={26} color={C.gray} style={{ letterSpacing: 4 }}>
        EVERYTHING ABOUT AI AND SOFTWARE DEVELOPMENT
      </Mono>
    </AbsoluteFill>
  );
};

/** Hands the question back. The three marks are the answer options, which is
 * a more useful comment prompt than an empty box. */
export const TellUsWhich: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mono delay={off(0.2)} size={28} color={C.white} style={{ letterSpacing: 4 }}>
      WHICH ONE GOES INTO YOUR WORKFLOW?
    </Mono>
    <div style={{ height: 56 }} />
    <div style={{ display: "flex", gap: 110 }}>
      {ALL.map((p, i) => (
        <Mark key={p.name} platform={p} delay={off(1.2 + i * 0.6)} size={104} />
      ))}
    </div>
    <div style={{ height: 60 }} />
    <Reveal delay={off(3.6)} duration={14} y={22}>
      <div
        style={{
          padding: "22px 54px",
          borderRadius: 14,
          border: `1px solid ${C.neon}55`,
          background: `${C.neon}0E`,
          fontFamily: F.mono,
          fontSize: 30,
          letterSpacing: 2,
          color: C.neon,
        }}
      >
        leave a comment ↓
      </div>
    </Reveal>
  </AbsoluteFill>
);
