import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { BackgroundMusic } from "../shared/BackgroundMusic";
import { Bg } from "../shared/Bg";
import { Overlay } from "../shared/Overlay";
import { Scene } from "../shared/Scene";
import { showScenesInTimeline } from "../shared/studio";
import { SCENES, sec } from "./timeline";

export const Main: React.FC = () => {
  return (
    <AbsoluteFill name="Qwen 27B">
      <Audio src={staticFile("audio/qwen-27b-voice.mp3")} />
      {/* `bt-long.mp3` is 1111 s against this film's 651 s, so the bed covers
          the whole runtime without looping and `BackgroundMusic` trims it at
          the composition end. No new bed was encoded: an unlooped reuse costs
          nothing here (CLAUDE.md rule 2), and the fade still lands on the end
          card because the fade is keyed to the composition, not to the track.

          0.1 is the house level — the same correction note as in
          `pending-clarification/Main.tsx` applies: only the high-passed
          storytelling bed needs make-up gain. */}
      <BackgroundMusic src="audio/bt-long.mp3" volume={0.1} />
      <Bg />
      {SCENES.map((scene) => {
        const from = sec(scene.start);
        const duration = sec(scene.end) - from;
        return (
          <Sequence
            key={scene.id}
            name={scene.id}
            from={from}
            durationInFrames={duration}
            layout="none"
            showInTimeline={showScenesInTimeline(SCENES.length)}
          >
            <Scene durationInFrames={duration} style={{ padding: 0 }}>
              <scene.Component start={scene.start} />
            </Scene>
          </Sequence>
        );
      })}
      <Overlay />
    </AbsoluteFill>
  );
};
