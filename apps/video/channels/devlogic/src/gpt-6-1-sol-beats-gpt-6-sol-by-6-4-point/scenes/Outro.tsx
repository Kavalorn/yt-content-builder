import { AbsoluteFill } from "remotion";
import { Mono, Title } from "../../shared/Type";
import { C, glow, useEnter } from "../../shared/theme";
import { ASTRA, ModelTag, SOL } from "../components/kit";
import type { SceneComponent } from "../timeline";

/** End card: the film's answer as the two models side by side, one line of
 * type, and the channel line. The voice is done, so nothing here repeats it. */
export const Outro: SceneComponent = () => {
  const line = useEnter(10, 20);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <ModelTag name="GPT-6.1 Sol" sub="by default" color={SOL} delay={4} size={60} glowing />
          <div
            style={{
              width: 4,
              height: 150,
              borderRadius: 2,
              background: C.neon,
              boxShadow: glow(C.neon, 0.8),
              opacity: line,
              translate: `0px ${(1 - line) * 20}px`,
            }}
          />
          <ModelTag name="GPT-6 Astra" sub="for the hardest" color={ASTRA} delay={10} size={60} />
        </div>
        <Title delay={30} size={72} align="center">
          Cheaper model first.
        </Title>
        <Mono delay={44} size={22} color={C.gray}>
          DevLogic · AI & software development
        </Mono>
      </div>
    </AbsoluteFill>
  );
};
