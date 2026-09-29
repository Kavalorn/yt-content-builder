# The Wild GPT-7.0 Leak That OpenAI Kept Quiet

| | |
| --- | --- |
| Composition id | `TheWildGpt70LeakThatOpenaiKeptQ` |
| Resolution | 1920 × 1080 |
| FPS | 30 |
| Voice-over | 663.95 s (`public/audio/the-wild-gpt-7-0-leak-that-openai-kept-q-voice.wav`) |
| End card | 7 s after the narration → `TOTAL_DURATION` = 670.95 s = 20 129 frames |
| Music bed | `public/audio/the-wild-gpt-7-0-leak-that-openai-kept-q-bed.mp3`, `volume={0.1}` |
| Timeline | `src/the-wild-gpt-7-0-leak-that-openai-kept-q/timeline.ts` |
| Scenes | `src/the-wild-gpt-7-0-leak-that-openai-kept-q/scenes/ActN*.tsx`, one file per act |
| Video-only components | `src/the-wild-gpt-7-0-leak-that-openai-kept-q/components/` |
| Source transcript | `base_assets/yt-video-28/` (script, `timeline.csv`, `.toon`) |

`volume={0.1}` is the house default. The 0.16 in `tts-storytelling` is specific to that
film's high-passed bed and does not apply here.

## Downloaded assets: none

There is no `public/resources/yt-video-28/`. Everything on screen is drawn in code, so
`Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock` and `VramFormula` are all off limits in
this film — they read files from `public/resources/` and would fail at render. The only
file loaded from disk is the channel mark in `Overlay` and on the end card, which lives in
`public/brand/`.

## Colour logic

The film is about evidence, so colour carries the standing of whatever is on screen and
nothing else. The viewer is told the rule once, at the end of act 1, and it holds for the
remaining ten minutes:

| Colour | Meaning | Where it comes from |
| --- | --- | --- |
| `C.qwen` amber | unverified — a rumour, a codename, a forum figure | acts 1–3, and the leak's side of every later comparison |
| `C.danger` red | checked and failed — a claim with no evidence behind it | the Navier–Stokes claim, dense-model impossibilities, agent shortcuts |
| `C.neon` | on the record — a named report, a filing, a delivered rack | acts 4–8 |
| `C.teal` | supporting context, prior generations, reference figures | throughout |

`ClaimCard`'s built-in `status` stamps use exactly these colours, which is why that
component carries the spine of the film: act 1 opens on a redacted one and act 7 closes on
a pair of them side by side.

## Acts

Boundaries come from the chunk boundaries of the recording and are fixed. Every scene cut
inside an act lands on the start of a spoken sentence.

| Act | Span | Title | Scenes |
| --- | --- | --- | --- |
| 1 | 0.00–31.93 | The leak | `LeakOpen` (redacted `ClaimCard`, bar lifts on the codename), `TenTrillion`, `PostGpt6`, `ThreeQuestions` |
| 2 | 31.93–109.80 | What the leak actually says | `DougThenBel`, `NotAProduct`, `TheNumber`, `HalfTheStory`, `ClaimAndCheck`, `ThePattern` |
| 3 | 109.80–201.51 | The claim that does not hold | `TheBigClaim`, `TenThousandAgents`, `PrizeAndClaims`, `NoPaperExists`, `RealMultiAgent`, `Subscribe` (mid-roll CTA) |
| 4 | 201.51–287.30 | The evidence that does — hardware | `GroundedEvidence`, `Jalapeno`, `RoadmapMatches`, `Stargate`, `BlackwellRacks`, `Projection2027` |
| 5 | 287.30–365.17 | The physical bill | `ComputeBottleneck`, `FiveGigawatts`, `Cooling`, `OpticalFabric`, `TheBill`, `Footprints` |
| 6 | 365.17–446.37 | What ten trillion forces | `DenseImpossible`, `SeveralRacks`, `SparseMoE`, `SyntheticData`, `Generated`, `CompoundingErrors` |
| 7 | 446.37–521.92 | On the record | `OnTheRecord`, `ComputeReallocated`, `QuantumGravityTest`, `CanYouFollowIt`, `Trajectory` |
| 8 | 521.92–599.87 | Agents, and what they break | `NewMetric`, `ParallelWork`, `GuardrailsHarder`, `Shortcuts`, `MonitoringOverhead`, `FormalVerification` |
| 9 | 599.87–663.95 | Where this lands | `ConfirmedAndNot`, `TheFoundation`, `WhateverItIsCalled`, `ResearcherNotCompanion`, `Question` |
| — | 663.95–670.95 | End card | `Outro` |

51 scenes total, so `showScenesInTimeline(51)` returns `false` and Studio does not draw a
timeline row per scene — without that the preview runs at roughly half frame rate.

## What the film added to `src/shared/`

`src/shared/Corroborate.tsx` — independent sources converging on one figure. Built for act
4's `RoadmapMatches`, where a forum rumour and a named hardware analysis land on the same
order of magnitude; reused in act 9 for three candidate product names over one build.

## Video-only components

`components/SubscribePill.tsx` — the pulsing subscribe pill. It appears twice in this film
(act 3 mid-roll and the end card) and nowhere else, so it stays local.
