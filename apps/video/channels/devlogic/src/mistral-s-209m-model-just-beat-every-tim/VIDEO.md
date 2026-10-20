# Mistral's 209M Model Just Beat Every Time-Series AI

- Composition id: `MistralS209mModelJustBeatEveryTim`
- 1920×1080, 30 fps
- Voice-over: 362.81 s, + 7 s outro → 369.81 s total
- Voice: `public/audio/mistral-s-209m-model-just-beat-every-tim-voice.wav`
- Music bed: `public/audio/mistral-s-209m-model-just-beat-every-tim-bed.mp3` at `volume={0.1}`
- Logos: `public/resources/yt-video-61/logos/` — mistralai, google, alibabadotcom, github (always plated). Use `components/Mark.tsx`, which binds `Logo` to this folder. Amazon, IBM, Huawei and LG have no file: their names are set in mono type where a logo would stand.
- Timeline: `timeline.ts`. Scene boundaries sit on sentence starts; act boundaries are the audio chunk boundaries. Every timestamp inside a scene is absolute voice-over time passed through `rel(start)`; word times inside sentences are syllable-rate estimates.

## Acts

| Act | Span | Scenes |
| --- | --- | --- |
| 1 · A language lab that forecasts numbers | 0–71.23 | WordsToNumbers, WhatItDecides, TinyOnCpu, ThreeBoards, WhosBehind, TwoThirds |
| 2 · What a zero-shot forecaster is | 71.23–145.10 | OneSeriesOneModel, FromScratch, PretrainOnce, TheFields, PointClear, NoPhotoFinish |
| 3 · A family of four, on a CPU | 145.10–216.24 | FamilyOfFour, ParetoFront, CpuRace, SweetSpot, LikeSubscribe |
| 4 · Three ideas worth stealing | 216.24–290.25 | ThreeIdeas, SyntheticWorld, LongContext, InputRoles, KeepTheHistory |
| 5 · A band of futures, and the fine print | 290.25–362.81 | TwentyOneQuantiles, PumpSensors, DiagnosisNotAlarm, HonestPart, RunItYourself, TopOfAllThree |

## Through-lines

- `ForecastFan` is the film's picture of the product: the chat bubble in the cold open breaks into dots that land as its history line, it returns small in every "what it decides" card, opens to the full 21-quantile band in act 5, and carries the expected-load and anomaly beats.
- `components/Boards.tsx` (three leaderboards, Timestral dropping into first) opens the claim in act 1 and closes the film; `components/Crown.tsx` flickers into a "?" at the end of act 1 and comes back in the fine print, scoped to "pre-trained · zero-shot".
- Margins are drawn with `DeltaScale` on thousandths, never a zero-based bar: fev-bench +1.0, GIFT-Eval 0.004, TIME 0.011 against 0.005.

## Colour logic

- `neon` #15F2D6: Timestral, its forecasts, first place, anything it is allowed to see.
- `teal` #0F8A83: covariates, training data, structure (brackets, pipes).
- `qwen` amber: rivals in focus (t0-gamma as runner-up, Toto 2.0, TimesFM-3, Chronos-2, Falcon-2.0) and the "?" on the crowns.
- `gray`: the rest of the field, previous state of the art, systems outside the comparison.
- `danger`: no GPU, no transfer, hidden future, alert lines, the anomaly and the bare alarm.

All benchmark figures are Mistral's own (announcement, 15 Oct 2026); the Pareto chart and the plant scenario are schematic.
