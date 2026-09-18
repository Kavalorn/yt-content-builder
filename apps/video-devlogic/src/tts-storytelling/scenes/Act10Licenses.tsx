import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The whole block in one line: two licences, only one of which ships. */
export const Minefield: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)} accent={C.danger}>
      Licenses
    </Kicker>
    <div style={{ height: 46 }} />
    <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
      <Reveal delay={off(4.0)} y={20}>
        <div
          style={{
            padding: "26px 34px",
            borderRadius: 12,
            border: `1px solid ${C.panel}`,
            fontFamily: F.mono,
            fontSize: 34,
            color: C.gray,
          }}
        >
          code license
        </div>
      </Reveal>
      <Icon name="cross" size={36} color={C.danger} />
      <Reveal delay={off(5.2)} y={20}>
        <div
          style={{
            padding: "26px 34px",
            borderRadius: 12,
            border: `1px solid ${C.neon}66`,
            background: `${C.neon}10`,
            fontFamily: F.mono,
            fontSize: 34,
            color: C.neon,
          }}
        >
          weights license
        </div>
      </Reveal>
    </div>
    <div style={{ height: 46 }} />
    <Reveal delay={off(6.4)}>
      <Sub size={36} color={C.white}>
        Frequently different. The weights are the ones you ship.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** Failure one: the badge lies by omission. */
export const F5Trap: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Title delay={off(0.2)} size={54} align="left">
      F5-TTS
    </Title>
    <div style={{ height: 44 }} />
    <div style={{ display: "flex", gap: 30, flexDirection: "column" }}>
      <Reveal delay={off(2.2)} y={16} style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <span style={{ fontFamily: F.mono, fontSize: 32, color: C.gray, width: 150 }}>code</span>
        <Chip accent={C.neon} solid size={28}>
          MIT
        </Chip>
      </Reveal>
      <Reveal delay={off(4.0)} y={16} style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <span style={{ fontFamily: F.mono, fontSize: 32, color: C.gray, width: 150 }}>weights</span>
        <Chip accent={C.danger} solid size={28}>
          CC-BY-NC · non-commercial
        </Chip>
      </Reveal>
    </div>
    <div style={{ height: 50 }} />
    <Reveal delay={off(8.8)}>
      <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
        The MIT badge on the repository is not a defense.
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** Failure two: the licence moves under you, in both directions. */
export const LicenseMoves: SceneComponent = () => {
  const moves = [
    { name: "Higgs Audio", from: "v2 · open", to: "v3 · non-commercial", at: 2.6 },
    { name: "Piper", from: "MIT", to: "GPL-3.0", at: 15.0 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        Second failure · the license moves
      </Kicker>
      <div style={{ height: 50 }} />
      {moves.map((m) => (
        <Reveal key={m.name} delay={off(m.at)} y={20} style={{ marginBottom: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white, width: 300 }}>
              {m.name}
            </span>
            <span style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>{m.from}</span>
            <Icon name="bolt" size={30} color={C.danger} />
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 32,
                color: C.danger,
                textShadow: textGlow(C.danger, 0.6),
              }}
            >
              {m.to}
            </span>
          </div>
        </Reveal>
      ))}
      <div style={{ height: 24 }} />
      <Reveal delay={off(21.4)}>
        <Sub size={34} color={C.white}>
          Same project. One version apart. Opposite answer.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Failure three, and the on-camera correction. */
export const NoLicenseAtAll: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)} accent={C.danger}>
      Third failure · no weights license at all
    </Kicker>
    <div style={{ height: 44 }} />
    <Reveal delay={off(4.4)} y={20}>
      <div
        style={{
          padding: 36,
          borderRadius: 14,
          background: C.panelSoft,
          border: `1px solid ${C.panel}`,
          fontFamily: F.mono,
          fontSize: 32,
          color: C.white,
          lineHeight: 1.6,
        }}
      >
        “The <span style={{ color: C.qwen }}>code</span> in this open-source repository is
        licensed under the Apache 2.0 License.”
      </div>
    </Reveal>
    <div style={{ height: 40 }} />
    <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
      <Reveal delay={off(12.2)} y={18}>
        <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>
          readme → <span style={{ color: C.danger }}>no weights license</span>
        </div>
      </Reveal>
      <Reveal delay={off(13.4)} y={18}>
        <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>
          model card metadata → <span style={{ color: C.danger }}>empty</span>
        </div>
      </Reveal>
    </div>
    <div style={{ height: 48 }} />
    <Reveal delay={off(21.4)}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 58,
          color: C.danger,
          textShadow: textGlow(C.danger, 1),
        }}
      >
        That is not permission. That is silence.
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The short, verified list — and the instruction that outlives it. */
export const ThreeModels: SceneComponent = () => {
  const safe = [
    { name: "Kokoro", lic: "Apache 2.0", at: 5.4 },
    { name: "Chatterbox", lic: "MIT", at: 6.8 },
    { name: "Qwen 3 TTS", lic: "Apache 2.0", at: 8.2 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Title delay={off(0.3)} size={48} align="left">
        Verified clear for a monetized channel
      </Title>
      <div style={{ height: 46 }} />
      <div style={{ display: "flex", gap: 30 }}>
        {safe.map((s) => (
          <Reveal key={s.name} delay={off(s.at)} y={22}>
            <div
              style={{
                width: 370,
                padding: 36,
                borderRadius: 16,
                background: `${C.neon}12`,
                border: `1px solid ${C.neon}66`,
                boxShadow: glow(C.neon, 0.5),
              }}
            >
              <Icon name="check" size={34} color={C.neon} />
              <div style={{ height: 16 }} />
              <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{s.name}</div>
              <div style={{ height: 10 }} />
              <div style={{ fontFamily: F.mono, fontSize: 28, color: C.neon }}>{s.lic}</div>
            </div>
          </Reveal>
        ))}
      </div>
      <div style={{ height: 52 }} />
      <Reveal delay={off(12.2)}>
        <Title delay={0} size={44} align="left">
          Everything else — open the license{" "}
          <Highlight delay={off(14.6)} accent={C.qwen}>
            file
          </Highlight>{" "}
          yourself.
        </Title>
        <div style={{ height: 20 }} />
        <Sub size={30} color={C.gray}>
          Not the readme, not the badge, not a blog post, and not this video.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
