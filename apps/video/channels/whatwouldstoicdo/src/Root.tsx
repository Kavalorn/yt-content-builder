import { Composition } from "remotion";
import type React from "react";
import "./index.css";
import "./shared/fonts";
import { MyBossIsABastardMain as MBIBMain } from "./my-boss-is-a-bastard/Main";
import { FPS as MBIB_FPS, sec as MBIB_sec, TOTAL_DURATION as MBIB_TOTAL } from "./my-boss-is-a-bastard/timeline";

/**
 * Реєстр композицій каналу.
 * Кожне нове відео додає сюди свою <Composition> — це робить крок «Сцени Remotion».
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MyBossIsABastard"
        component={MBIBMain}
        width={1920}
        height={1080}
        fps={MBIB_FPS}
        durationInFrames={MBIB_sec(MBIB_TOTAL)}
      />
    </>
  );
};
