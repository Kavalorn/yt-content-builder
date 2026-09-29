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
    <AbsoluteFill name="TTS Storytelling">
      <Audio src={staticFile("audio/tts-storytelling-voice.wav")} />
      {/* The Frontend AI bed, encoded from base_assets/yt-video-2/bt.wav (1111 s).
          Not audio/bt.mp3 — that is a different, shorter track from TTS Showdown.

          The source carries heavy sub-bass rumble, so the encode is high-passed
          at 60 Hz. That removed 4.2 LUFS of perceived level along with the hum,
          hence 0.16 rather than the usual 0.1 — the musical content sits where
          it did before, without the low end fighting the narration. */}
      <BackgroundMusic src="audio/bt-long.mp3" volume={0.16} />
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
