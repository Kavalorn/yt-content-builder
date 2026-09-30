import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, F } from "../../shared/theme";
import type { SceneComponent } from "../timeline";
import { JevMark, LayaMark } from "../components/Marks";
import { Caps, ramp } from "../components/ui";

/** End card: the two marks on the line that divided them all film. The voice
 * is done, so the one line of type here is the film's answer, not a repeat. */
export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();
  const line = ramp(frame, 10, 24);
  const word = ramp(frame, 30, 16);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <JevMark size={96} delay={4} />
          <div
            style={{
              width: 4,
              height: 150,
              borderRadius: 2,
              background: C.neon,
              boxShadow: `0 0 18px ${C.neon}`,
              opacity: line,
              translate: `0px ${(1 - line) * 20}px`,
            }}
          />
          <LayaMark height={92} delay={8} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: word }}>
          <div style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>Your data decides.</div>
          <Caps size={20}>DevLogic · AI & software development</Caps>
        </div>
      </div>
    </AbsoluteFill>
  );
};
