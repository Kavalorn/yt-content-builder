import { AbsoluteFill } from "remotion";
import { Kicker, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/**
 * "Five tools now decide whether you own your AI, or rent it forever."
 * (0.66 – 5.74s). The retention gate (CLAUDE.md rule 4): a single hard cut
 * between two words, no chart, no logos yet — the five tools get named one
 * at a time starting in Act 2. `own` lands in neon (the local, kept side),
 * `rent` lands in amber (the paid, given-up side) — the same own/rent split
 * every tool and every model reuses for the rest of the film.
 */
export const FiveTools: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0)} accent={C.neon}>
        Five tools. One decision.
      </Kicker>

      <div style={{ height: 46 }} />

      <Title delay={r(2.54)} size={92} accent={C.neon} style={{ maxWidth: 1300 }}>
        Own your AI.
      </Title>

      <div style={{ height: 8 }} />

      <Title delay={r(3.86)} size={92} accent={C.qwen} style={{ maxWidth: 1300 }}>
        Or rent it forever.
      </Title>
    </AbsoluteFill>
  );
};
