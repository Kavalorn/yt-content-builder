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
    <AbsoluteFill name="The End of GPUs">
      <Audio src={staticFile("audio/the-end-of-gpus-why-1-58-bit-ai-is-the-f-voice.wav")} />
      {/* Untouched encode of the bed, so the usual 0.1 holds: the narration is
          dense and technical for the whole eleven minutes and never gets a
          silent stretch the music could fill. */}
      <BackgroundMusic
        src="audio/the-end-of-gpus-why-1-58-bit-ai-is-the-f-bed.mp3"
        volume={0.1}
      />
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
