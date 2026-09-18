import { AbsoluteFill } from "remotion";
import { Waveform } from "../../shared/Waveform";
import { C, F, useEnter } from "../../shared/theme";
import type { SceneComponent } from "../timeline";

/**
 * End card: channel logo, subscribe prompt, and waveform.
 * Lands after narration ends; music fade syncs to here.
 */
export const Outro: SceneComponent = () => {
  const logoEnter = useEnter(0);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        gap: 40,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 96,
          color: C.neon,
          opacity: logoEnter,
          transform: `scale(${0.9 + logoEnter * 0.1})`,
        }}
      >
        ▶
      </div>

      {/* Subscribe prompt pulses */}
      <div
        style={{
          opacity: logoEnter,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 48,
            color: C.neon,
            marginBottom: 12,
            letterSpacing: 1,
          }}
        >
          SUBSCRIBE
        </div>
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 20,
            color: C.gray,
          }}
        >
          for more on AI tools that matter
        </div>
      </div>

      {/* Waveform */}
      <Waveform
        bars={32}
        width={400}
        height={80}
        color={C.neon}
        seed="outro"
        speed={0.8}
      />
    </AbsoluteFill>
  );
};
