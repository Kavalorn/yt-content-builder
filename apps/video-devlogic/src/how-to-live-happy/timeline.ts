import type React from "react";
import * as A1 from "./scenes/Act1Principles";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
export const AUDIO_DURATION = 74.32;
export const OUTRO_DURATION = 7;
export const TOTAL_DURATION = AUDIO_DURATION + OUTRO_DURATION;

export const sec = (s: number) => Math.round(s * FPS);

export type SceneProps = { start: number };
export type SceneComponent = React.FC<SceneProps>;

export const off = (t: number) => Math.round(t * FPS);
export const rel = (start: number) => (t: number) => Math.round((t - start) * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

export const SCENES: SceneDef[] = [
  { id: "Destination", start: 0.2, end: 18.68, Component: A1.Destination },
  { id: "StopComparing", start: 19.5, end: 29.44, Component: A1.StopComparing },
  { id: "TinyRoutine", start: 30.32, end: 41.38, Component: A1.TinyRoutine },
  { id: "LowerExpectations", start: 42.48, end: 55.6, Component: A1.LowerExpectations },
  { id: "HelpSomeone", start: 56.64, end: 74.18, Component: A1.HelpSomeone },
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
