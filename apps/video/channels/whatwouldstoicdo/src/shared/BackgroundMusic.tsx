/**
 * Підкладне музичне «ложе» для відео каналу: тихий об'єм, короткий fade-in на
 * старті та fade-out, що падає точно в кінець усієї стрічки (за глобальним
 * таймлайном), тому трек не обривається на ноті. Кожен наступний відео-проєкт
 * бере цей компонент і передає лише шлях до сирого файлу.
 */
import { Audio } from "@remotion/media";
import React from "react";
import { interpolate, useVideoConfig } from "remotion";

export const BackgroundMusic: React.FC<{
  src: string;
  volume?: number;
  fadeInSeconds?: number;
  fadeOutSeconds?: number;
}> = ({ src, volume = 0.1, fadeInSeconds = 1.5, fadeOutSeconds = 2.5 }) => {
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <Audio
      src={src}
      volume={(f) =>
        volume *
        Math.min(
          interpolate(f, [0, fadeInSeconds * fps], [0, 1], { extrapolateRight: "clamp" }),
          interpolate(f, [durationInFrames - fadeOutSeconds * fps, durationInFrames - 1], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        )
      }
    />
  );
};
