import React from "react";
import { Chip } from "./Chip";
import { C } from "./theme";
import { Mono } from "./Type";

/** "Who takes this round" bar — the winner's chip is filled. */
export const RoundVerdict: React.FC<{
  label: string;
  winner: "qwen" | "chatterbox" | "draw";
  delay?: number;
}> = ({ label, winner, delay = 0 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
    <Mono delay={delay} size={22} color={C.gray}>
      {label}
    </Mono>
    <Chip delay={delay + 6} accent={C.qwen} solid={winner === "qwen"} size={24}>
      QWEN 3 TTS
    </Chip>
    <Chip
      delay={delay + 10}
      accent={C.neon}
      solid={winner === "chatterbox"}
      size={24}
    >
      CHATTERBOX
    </Chip>
  </div>
);
