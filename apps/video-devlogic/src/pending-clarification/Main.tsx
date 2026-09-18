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
    <AbsoluteFill name="Pending Clarification">
      <Audio src={staticFile("audio/pending-clarification-voice.wav")} />
      {/* Own bed rather than a shared one: the narration is 60 s, so the fade
          out has to land on the end card of a one-minute piece, not somewhere
          in the middle of a 1111 s track.

          0.1 is the house level. The 0.16 in tts-storytelling is a correction
          for that bed's 60 Hz high-pass, which took 4.2 LUFS of perceived level
          out with the rumble; this encode was not high-passed, so it needs no
          make-up gain. */}
      <BackgroundMusic src="audio/pending-clarification-bed.mp3" volume={0.1} />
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
