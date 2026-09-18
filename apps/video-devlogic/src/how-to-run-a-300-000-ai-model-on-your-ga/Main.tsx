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
    <AbsoluteFill name="How To Run A $300,000 AI Model">
      <Audio src={staticFile("audio/how-to-run-a-300-000-ai-model-on-your-ga-voice.wav")} />
      {/* 0.1 is the house level for an untouched bed. The 0.16 in
          tts-storytelling pays back the 4.2 LUFS its high-pass took out with
          the rumble; this track was never filtered, so it does not apply. */}
      <BackgroundMusic
        src="audio/how-to-run-a-300-000-ai-model-on-your-ga-bed.mp3"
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
            /* Studio-only: on a film this long the per-scene timeline rows
               alone halve the preview frame rate. The render never sees it. */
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
