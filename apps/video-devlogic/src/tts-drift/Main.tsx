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
    <AbsoluteFill name="TTS Drift">
      <Audio src={staticFile("audio/tts-drift-voice.wav")} />
      {/* Own bed for this film, not the shared bt-long.mp3 — the cold open
          runs on the voice alone and needs the music to come up under it
          rather than start on a downbeat.

          0.1 is the house default. The 0.16 in tts-storytelling is not a
          precedent: that bed was high-passed at 60 Hz and lost 4.2 LUFS along
          with the rumble, so it needed the level back. This one did not. */}
      <BackgroundMusic src="audio/tts-drift-bed.mp3" volume={0.1} />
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
