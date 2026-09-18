# The Truth About Trillion Parameter Models

| | |
| --- | --- |
| Composition id | `TheTruthAboutTrillionParameterModel` |
| Resolution | 1920 × 1080 |
| FPS | 30 |
| Voice-over | 926.72 s (`public/audio/the-truth-about-trillion-parameter-model-voice.wav`) |
| End card | 7 s after the narration → `TOTAL_DURATION` = 933.72 s = 28 012 frames |
| Music bed | `public/audio/the-truth-about-trillion-parameter-model-bed.mp3`, `volume={0.1}` |
| Timeline | `src/the-truth-about-trillion-parameter-model/timeline.ts` |
| Scenes | `src/the-truth-about-trillion-parameter-model/scenes/ActN*.tsx`, one file per act |
| Video-only components | `src/the-truth-about-trillion-parameter-model/components/` |
| Source transcript | `base_assets/yt-video-29/` (script, `timeline.csv`, `.toon`) |

`volume={0.1}` is the house default. The 0.16 in `tts-storytelling` belongs to that film's
high-passed bed and does not apply here.

Every beat in a scene is keyed to an **absolute** voice-over timestamp through
`rel(start)`, so a delay in the source is the same number you read in the script. A scene
that needs several states uses `Phase` rather than `Beat`, because `Beat` restarts the
clock and would silently break that convention.

## Downloaded assets: none

There is no `public/resources/yt-video-29/`. Everything on screen is drawn in code, so
`Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock` and `VramFormula` are off limits in this
film — they read files from `public/resources/` and would fail at render. The only file
loaded from disk is the channel mark in `Overlay` and on the end card, which lives in
`public/brand/`.

## Colour logic

The film has one mechanical subject — which parts of a network are switched on — so
colour encodes *state*, not topic, and the rule is set in the first thirty seconds:

| Colour | Meaning | Where it comes from |
| --- | --- | --- |
| `C.neon` | awake, chosen, working right now | lit cells in every grid, picked rows in `TopKGate`, the fix in acts 6 and 9 |
| `C.panel` / `C.gray` | present but asleep, or merely held in memory | unlit experts, "parameters held" against "parameters run" |
| `C.danger` red | the thing that does not scale — a wall, a collapse, a bill | act 1's grid limit, expert collapse, the interconnect, 1.34 TB against 24 GB |
| `C.qwen` amber | a compromise that works and costs something | the balance penalty, the router bias, the marketing stamp in act 10 |

Because "asleep" is the same grey everywhere, the act 10 callback lands without a caption:
the block from act 1 comes back with the same colours and only the lit fraction differs.

## New shared components

Three drawings this film needed that `src/shared/` did not have. Each carries its argument
for existing in its own JSDoc:

- `src/shared/TopKGate.tsx` — score many, take `k`, and leave the losers on screen. Acts
  3, 4, 5 and 6 are all the same gate under different rules, which is exactly why it is one
  component: the viewer learns the picture once and then reads changes to it.
- `src/shared/LoadBalance.tsx` — the distribution across experts as a shape that moves.
  Act 5 collapses it, act 6 pulls it back flat, and it has to be the *same bars* both times.
- `src/shared/AllToAll.tsx` — every device exchanging with every device, twice per layer.

## Video-only components

- `components/RouteMosaic.tsx` — the pool of 256 experts with a different eight lighting up
  per token. Used in act 4 (the claim) and act 8 (its consequence: nothing is cacheable).
- `components/MonolithBreak.tsx` — one block coming apart into the pieces it was made of,
  same square count before and after. Act 1 states the substitution with it; act 10 closes
  on it.

## Acts

Boundaries come from the chunk boundaries of the recording and are fixed. Every scene cut
inside an act lands on the start of a spoken sentence, and each act ends on a chapter card
answering the question the narration just asked.

| Act | Span | Title | Scenes |
| --- | --- | --- | --- |
| 1 | 0.00–81.03 | The illusion | `Illusion` (the number counted out), `Monolith`, `GridFails`, `Asleep`, `Necessity`, `Swarm`, `HiveMind`, `ActTwoCard` |
| 2 | 81.78–172.42 | The dense wall | `EveryToken`, `LinearCost`, `VillageDoctor`, `BandwidthBound`, `TheWall`, `ActThreeCard` |
| 3 | 173.17–260.83 | Conditional computation | `Conditional`, `Triage`, `TopK`, `Mixtral`, `Subscribe` (the one CTA), `Duplication`, `ActFourCard` |
| 4 | 261.58–354.94 | Fine-grained experts | `FineGrained`, `Combinatorics`, `TwoFiftySix`, `Bespoke`, `SharedExpert`, `FatalDanger`, `ActFiveCard` |
| 5 | 355.69–450.18 | Expert collapse | `Collapse`, `RichGetRicher`, `NinetyPercent`, `AuxLoss`, `QuotaRouting`, `Stuck`, `ActSixCard` |
| 6 | 450.93–546.45 | Loss-free balancing | `LossFree`, `BiasDown`, `BiasUp`, `SelectionOnly`, `ZLoss`, `Balanced`, `ActSevenCard` |
| 7 | 547.20–637.83 | The interconnect | `ExpertParallel`, `TwoExchanges`, `Irregular`, `EightyFour`, `Fabric`, `ActEightCard` |
| 8 | 638.58–738.50 | The paradox at home | `Paradox`, `ComputeIsEasy`, `NoCache`, `Terabyte`, `Ceiling`, `Unified`, `ActNineCard` |
| 9 | 739.25–835.09 | Compression | `SubOneBit`, `Ternary`, `SwitchShrunk`, `FitsWorkstation`, `Upcycling`, `CutCost`, `ActTenCard` |
| 10 | 835.84–926.72 | What it actually means | `AwayFromBrute`, `Precision`, `MicroTeam`, `BrainRegions`, `EraOver`, `YourCall` |
| — | 926.72–933.72 | End card | `Outro` |

## Figures on screen, and where they come from

Every number drawn in this film is one the narration states, in the form a reader writes
it rather than the form the voice says it: 671B and 37B for DeepSeek-V3, 47B/13B for
Mixtral 8×7B, 16 experts and 4 active for DBRX, 28 against 1,820 routing combinations,
409 trillion combinations for 8 of 256, 84% of a forward pass in communication, 1.34 TB of
fp16 weights against a 24 GB card, 3 TB compressed to 160 GB at 0.8 bits per weight, and a
75% cut in training compute from upcycling. `MemoryStack` is used twice on purpose — once
in act 8 where the bar runs off the end of the card, and once in act 9 where the same track
finally fits inside the line.
