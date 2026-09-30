/**
 * Композиція «My Boss is a Bastard»: голос → музичне ложе → постійний фон
 * каналу → сцени (Sequence на кожну) → каналовий оверлей.
 */
import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { BackgroundMusic } from "../shared/BackgroundMusic";
import { ChannelBackground } from "../shared/Background";
import { ChannelOverlay } from "../shared/Overlay";
import { SCENES, sec } from "./timeline";

export const MyBossIsABastardMain: React.FC = () => {
  return (
    <AbsoluteFill>
      <Audio src={staticFile("audio/my-boss-is-a-bastard-voice.wav")} />
      <BackgroundMusic src={staticFile("audio/my-boss-is-a-bastard-bed.mp3")} volume={0.1} />
      <ChannelBackground />
      {SCENES.map((scene) => (
        <Sequence
          key={scene.id}
          from={sec(scene.start)}
          durationInFrames={sec(scene.end) - sec(scene.start)}
          layout="none"
          showInTimeline={SCENES.length <= 20}
        >
          <scene.Component start={scene.start} />
        </Sequence>
      ))}
      <ChannelOverlay />
    </AbsoluteFill>
  );
};
