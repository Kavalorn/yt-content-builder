/**
 * Таймлайн «My Boss is a Bastard»: кордони сцен на початках речень диктора,
 * усі часи — у секундах аудіо. Сцени файлами актів у ./scenes/.
 */
import type React from "react";
import * as A1 from "./scenes/Act1TheMaze";
import * as A2 from "./scenes/Act2TheVerdict";
import * as A3 from "./scenes/Act3TheAsk";
import * as A4 from "./scenes/Act4TheCruel";
import * as A5 from "./scenes/Act5TheFold";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
export const AUDIO_DURATION = 353.95;
export const OUTRO_DURATION = 7;
export const TOTAL_DURATION = AUDIO_DURATION + OUTRO_DURATION;

export const sec = (s: number) => Math.round(s * FPS);

export type SceneProps = { start: number };
export type SceneComponent = React.FC<SceneProps>;

/** секунди від початку сцени → кадри */
export const off = (t: number) => Math.round(t * FPS);

/** абсолютна мітка диктора → кадр усередині сцени, що починається на `start` */
export const rel = (start: number) => (t: number) => Math.round((t - start) * FPS);

export type SceneDef = { id: string; start: number; end: number; Component: SceneComponent };

export const SCENES: SceneDef[] = [
  // ── Act 1 · The Maze ──
  { id: "a1-1", start: 0, end: 16.22, Component: A1.AllHands },
  { id: "a1-2", start: 16.22, end: 33.66, Component: A1.MazeAtNight },
  { id: "a1-3", start: 33.66, end: 40.9, Component: A1.Stay },
  { id: "a1-4", start: 40.9, end: 47.36, Component: A1.TheSystem },
  { id: "a1-5", start: 47.36, end: 58.82, Component: A1.Stillness },
  { id: "a1-6", start: 58.82, end: 61.92, Component: A1.OutsideTheMaze },

  // ── Act 2 · The Verdict ──
  { id: "a2-1", start: 63.33, end: 78.69, Component: A2.TwoKinds },
  { id: "a2-2", start: 78.69, end: 92.23, Component: A2.YourVerdicts },
  { id: "a2-3", start: 92.23, end: 102.85, Component: A2.RedoByNoon },
  { id: "a2-4", start: 102.85, end: 110.89, Component: A2.PraiseFearChaos },
  { id: "a2-5", start: 110.89, end: 123.17, Component: A2.OneMinute },
  { id: "a2-6", start: 123.17, end: 132.19, Component: A2.FireNotFact },

  // ── Act 3 · The Ask ──
  { id: "a3-1", start: 133.52, end: 152.36, Component: A3.TheAsk },
  { id: "a3-2", start: 152.36, end: 156.84, Component: A3.RefuseTheFrame },
  { id: "a3-3", start: 156.84, end: 168.52, Component: A3.TheLine },
  { id: "a3-4", start: 168.52, end: 186.6, Component: A3.HandMeTheFacts },
  { id: "a3-5", start: 186.6, end: 201.06, Component: A3.WhichHalf },
  { id: "a3-6", start: 201.06, end: 209.41, Component: A3.SubscribeNext },

  // ── Act 4 · The Cruel ──
  { id: "a4-1", start: 210.68, end: 225.88, Component: A4.NotJustChaotic },
  { id: "a4-2", start: 225.88, end: 239.38, Component: A4.WrittenToHimself },
  { id: "a4-3", start: 239.38, end: 248.42, Component: A4.TheQuote },
  { id: "a4-4", start: 248.42, end: 263.92, Component: A4.TheLedger },
  { id: "a4-5", start: 263.92, end: 275.98, Component: A4.OneSentence },
  { id: "a4-6", start: 275.98, end: 283.27, Component: A4.ThePause },

  // ── Act 5 · The Fold ──
  { id: "a5-1", start: 285.09, end: 295.61, Component: A5.FoldedUp },
  { id: "a5-2", start: 295.61, end: 309.59, Component: A5.MeetingAndCruelty },
  { id: "a5-3", start: 309.59, end: 322.71, Component: A5.TheHardQuestion },
  { id: "a5-4", start: 322.71, end: 343.15, Component: A5.TuitionOrCage },
  { id: "a5-5", start: 343.15, end: 353.95, Component: A5.TwoDoors },

  // ── Outro ──
  {
    id: "outro",
    start: AUDIO_DURATION,
    end: TOTAL_DURATION,
    Component: OutroScene.Outro,
  },
];
