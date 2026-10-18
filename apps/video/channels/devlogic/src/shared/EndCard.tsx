import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Reveal } from "./Reveal";
import {
  ClickCursor,
  COMMENT_W,
  CommentButton,
  LIKE_W,
  LikeButton,
  PILL_H,
  SUBSCRIBE_W,
  SubscribeButton,
} from "./SubscribeCard";
import { C, F, textGlow } from "./theme";

const GAP = 32;
const LIKE_AT = 72;
const COMMENT_AT = 102;
const SUBSCRIBE_AT = 132;

/**
 * The card every DevLogic film ends on, after the narration stops: the channel
 * mark, its name, and the three things to do now — like, comment, subscribe —
 * pressed one after another by the same cursor as the mid-film SubscribeCard.
 *
 * It is the same in every film on purpose (constitution rule 16), which is why
 * it takes no props: scenes/Outro.tsx renders <EndCard /> and nothing else. To
 * change how films end, change this file — that changes all of them at once.
 *
 * Timed for the 7-second outro. The pipeline's outro still is taken 2 s in,
 * when the card is up and the cursor is on its way to Like.
 */
export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55]);
  const mid = PILL_H / 2 + 4;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={4} y={26}>
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 190,
            height: 190,
            objectFit: "contain",
            filter: `drop-shadow(0 0 ${24 + pulse * 16}px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 30 }} />

      <Reveal delay={12} y={22}>
        <div style={{ fontFamily: F.bold, fontSize: 88, color: C.white, lineHeight: 1, textShadow: textGlow(C.neon, 0.9) }}>
          DevLogic
        </div>
      </Reveal>

      <div style={{ height: 18 }} />

      <Reveal delay={18} y={16}>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>AI · software development</div>
      </Reveal>

      <div style={{ height: 76 }} />

      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: GAP }}>
        <Reveal delay={28} y={20}>
          <LikeButton pressAt={LIKE_AT} />
        </Reveal>
        <Reveal delay={34} y={20}>
          <CommentButton pressAt={COMMENT_AT} />
        </Reveal>
        <Reveal delay={40} y={20}>
          <SubscribeButton pressAt={SUBSCRIBE_AT} />
        </Reveal>
        <ClickCursor
          from={[-180, 200]}
          clicks={[
            { x: LIKE_W * 0.45, y: mid, at: LIKE_AT },
            { x: LIKE_W + GAP + COMMENT_W * 0.45, y: mid, at: COMMENT_AT },
            { x: LIKE_W + GAP + COMMENT_W + GAP + SUBSCRIBE_W * 0.45, y: mid, at: SUBSCRIBE_AT },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};
