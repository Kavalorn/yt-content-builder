import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Bg } from "../shared/Bg";
import { Overlay } from "../shared/Overlay";
import { Scene } from "../shared/Scene";
import { showScenesInTimeline } from "../shared/studio";
import { SCENES, sec } from "./timeline";

export const Main: React.FC = () => {
  return (
    <AbsoluteFill name="TTS Showdown">
      <Audio src={staticFile("audio/voice.wav")} />
      {/* Encoded from base_assets/bt.wav — the 303 MB float WAV starved the
          font request during renders. Same track, same level. */}
      <Audio src={staticFile("audio/bt.mp3")} volume={() => 0.1} />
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
            <Scene durationInFrames={duration}>
              <scene.Component start={scene.start} />
            </Scene>
          </Sequence>
        );
      })}

      <Overlay />
    </AbsoluteFill>
  );
};
