import { Audio } from "@remotion/media";
import React from "react";
import { interpolate, staticFile, useVideoConfig } from "remotion";

/**
 * Фонова доріжка під усе відео, що згасає наприкінці.
 *
 * Обрізати трек окремо не треба: довжина композиції задана в `Root.tsx`, і
 * рендер зупиняється на ній сам. Проблема саме в тому, що без затухання
 * музика уривається на півноті — рівно на фінальній фразі.
 */

type Props = {
  /** Шлях відносно `public/`. */
  src: string;
  /** Гучність на «плато», між затуханнями. */
  volume?: number;
  /** Секунди наростання на початку. `0` — почати одразу на повній. */
  fadeIn?: number;
  /** Секунди згасання в кінці. */
  fadeOut?: number;
  loop?: boolean;
};

/**
 * Два незалежні пандуси, помножені один на одного. Так вони не заважають
 * одне одному навіть коли перекриваються на короткому відео — а один
 * `interpolate` на чотири точки в такому разі впав би на невпорядкованому
 * діапазоні.
 */
export const musicVolume = (
  frame: number,
  { total, volume, fadeInFrames, fadeOutFrames }: {
    total: number;
    volume: number;
    fadeInFrames: number;
    fadeOutFrames: number;
  },
) => {
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  const rise =
    fadeInFrames > 0 ? interpolate(frame, [0, fadeInFrames], [0, 1], clamp) : 1;
  const fall =
    fadeOutFrames > 0
      ? interpolate(frame, [total - fadeOutFrames, total], [1, 0], clamp)
      : 1;

  return volume * rise * fall;
};

export const BackgroundMusic: React.FC<Props> = ({
  src,
  volume = 0.1,
  fadeIn = 2,
  fadeOut = 6,
  loop = false,
}) => {
  const { durationInFrames, fps } = useVideoConfig();

  const fadeInFrames = Math.round(fadeIn * fps);
  const fadeOutFrames = Math.round(fadeOut * fps);

  return (
    <Audio
      src={staticFile(src)}
      loop={loop}
      volume={(frame) =>
        musicVolume(frame, {
          total: durationInFrames,
          volume,
          fadeInFrames,
          fadeOutFrames,
        })
      }
    />
  );
};
