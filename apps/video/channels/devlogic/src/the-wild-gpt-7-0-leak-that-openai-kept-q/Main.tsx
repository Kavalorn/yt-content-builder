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
    <AbsoluteFill name="The Wild GPT-7 Leak">
      <Audio src={staticFile("audio/the-wild-gpt-7-0-leak-that-openai-kept-q-voice.wav")} />
      <BackgroundMusic
        src="audio/the-wild-gpt-7-0-leak-that-openai-kept-q-bed.mp3"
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
            // Studio-only: fifty-one scene rows cost the preview about half its
            // frame rate, and the render never reads this prop.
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
