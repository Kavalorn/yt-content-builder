# Jev or Laya? Which one to use

| | |
| --- | --- |
| Composition | `JevOrLayaWhichOneToUse` (registered in `src/Root.tsx`) |
| Resolution / fps | 1920×1080 · 30 fps |
| Voice-over | 376.96 s + 7 s end card = 383.96 s (11 519 frames) |
| Voice | `public/audio/jev-or-laya-which-one-to-use-voice.wav` |
| Music bed | `public/audio/jev-or-laya-which-one-to-use-bed.mp3`, `volume={0.1}` |
| Timeline | `src/jev-or-laya-which-one-to-use/timeline.ts` (scene boundaries on sentence starts) |
| Source assets | `base_assets/yt-video-35/` |
| Library files | `public/resources/yt-video-35/logos/` — `logo-lockup-dark-2.png` (Laya lockup, light on transparent, 1040×298), `apache.svg`, `tesla.svg` |

## Acts

| # | Span | File | Scenes |
| --- | --- | --- | --- |
| 1 | 0.00–73.70 | `scenes/Act1ColdOpen.tsx` | ColdScore · ItIsnt · MeetThem · Narrower · TypedCalls · YourLine |
| 2 | 73.70–141.08 | `scenes/Act2Scoreboard.tsx` | Scoreboard · Standings · Calibration · FinePrint |
| 3 | 141.08–220.07 | `scenes/Act3WhenJevWins.tsx` | ZeroShot · LongInputs · WholeFile · NoGpuTeam · Subscribe · NotAllowed |
| 4 | 220.07–297.46 | `scenes/Act4WhenLayaWins.tsx` | StaysInside · NotTheCeiling · Languages · TwoRaces · TrueCost |
| 5 | 297.46–376.96 | `scenes/Act5HowToChoose.tsx` | YourTraffic · EvalSetup · CoverageTrap · MeasureTails · ShadowMode · ShortVersion |
| — | 376.96–383.96 | `scenes/Outro.tsx` | Outro |

## Colour logic

- **Jev = amber** (`C.qwen`, exported as `JEV`): the hosted model, outside your line.
- **Laya = neon** (`C.neon`, exported as `LAYA`): the open-weight model, inside your line.
  The cold open already wears these colours while the two are still "Model A / B",
  so the reveal in MeetThem pays off.
- **The line** (`Perimeter`) is always neon, dashed; inside = left, outside = right.
- **Model-neutral process** (act 5 plan, typed-decision demos, calibration grid) is white;
  `C.danger` only for refusals, missed pages, the regex path and the coverage drop.

## Video-specific components (`components/`)

- `Marks.tsx` — `LayaMark` (the PNG lockup, unaltered), `JevMark` (typographic wordmark +
  cloud: no Jev/TypeSafe mark exists in the resources folder), `JEV`/`LAYA` colours, `APACHE_SRC`.
- `Scoreboard.tsx` — `DecisionSet` (534 cases by tier), `RankRail` (52 systems, pinned ranks),
  `MetricTable` (head-to-head figures with the marks above their columns).
- `ui.tsx` — `ramp`/`fadeOut` (non-hook entrance ramps) and `Caps` (mono caption).

## Notes

- `tesla.svg` is deliberately unused: "Tesla T4" in act 4 is NVIDIA's data-centre GPU, not
  Tesla, Inc. — the car-maker's mark next to it would be wrong. The GPU is shown as an icon + "T4 GPU".
- `TrueCost` stack heights are illustrative (labelled on screen); the script gives no prices.
