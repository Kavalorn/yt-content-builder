# How To Run A $300,000 AI Model On Your GPU

| | |
| --- | --- |
| Composition id | `HowToRunA300000AiModelOnYourGa` |
| Resolution | 1920 × 1080 |
| FPS | 30 |
| Voice-over | 740.84 s (`public/audio/how-to-run-a-300-000-ai-model-on-your-ga-voice.wav`) |
| End card | 7 s after the narration → `TOTAL_DURATION` = 747.84 s = 22 435 frames |
| Music bed | `public/audio/how-to-run-a-300-000-ai-model-on-your-ga-bed.mp3`, `volume={0.1}` |
| Timeline | `src/how-to-run-a-300-000-ai-model-on-your-ga/timeline.ts` |
| Scenes | `scenes/ActN*.tsx`, one file per act, plus `scenes/Outro.tsx` |
| Video-only components | `components/MachineSplit.tsx` |
| Source transcript | `base_assets/yt-video-30/` (script, `timeline.csv`, `.toon`) |

Every beat is keyed to an **absolute** voice-over timestamp through `rel(start)`, so a
delay in a scene is the same number you read in the `.toon`. A scene with several states
uses `Phase`, which keeps the scene clock; `Beat` is used exactly once — the chapter card
at the tail of `EarlyDays` — because `ChapterCard` has self-contained choreography that
has to start from its own frame 0.

## Downloaded assets: none

There is no `public/resources/yt-video-30/`. Everything on screen is drawn in code, so
`Logo`, `PhotoPlate` and `SourceFrame` are off limits in this film — they load files that
do not exist here. The only file read from disk is the channel mark in `Overlay` and on
the end card, out of `public/brand/`.

## Colour logic

The subject is *where a byte is and what moving it costs*, so colour encodes the verdict
on a path, not the topic:

| Colour | Meaning |
| --- | --- |
| `C.neon` | on the card, working, the thing that fixed it |
| `C.qwen` | parked in system memory, the slower path, the price you pay |
| `C.danger` | the failure itself — the cluster, the stall, the bill, the trap |
| `C.gray` | present but idle, or context the frame is not arguing about |
| `C.teal` | the drive, and secondary community work in act 9 |

## Act map

| Act | Span (s) | What it does |
| --- | --- | --- |
| 1 | 0 – 34.27 | $300,000 rack, FreeToken, one desktop, "the bottleneck was never the card" |
| 2 | 34.27 – 125.57 | Dense vs sparse, 6 of 256, 13B active, 140 GB parked, the traffic jam → chapter 01 |
| 3 | 125.57 – 218.92 | Static splits, miss rates, the unified cache, the binary choice |
| 4 | 218.92 – 301.11 | Measured bandwidth, three machines through `MachineSplit`, subscribe beat at 279.04 → chapter 02 |
| 5 | 301.11 – 382.34 | Prefill turns it dense again, transfer times, double buffering |
| 6 | 382.34 – 476.37 | Agents rewrite history, 946 s to first token, anchors, 44 s → chapter 03 |
| 7 | 476.37 – 568.8 | Token burn, the bill, breakeven, privacy, one desk → chapter 04 |
| 8 | 568.8 – 652.67 | The trap: nothing is compressed, 32 → 192 → 512 GB of RAM, the support list, v0.1.2 → chapter 05 |
| 9 | 652.67 – 740.84 | Colibri streams off NVMe, the pull-request dispute, the 15 % counter-benchmark, the open question |
| Outro | 740.84 – 747.84 | Channel mark, "More local AI, taken apart", subscribe |

## Things a later pass should not quietly break

- **The rig is a recurring picture.** `DeskRig` carries acts 1, 2, 8 and 9 with the same
  four parts; only what is lit changes. Swapping one instance for a different diagram
  costs the rhyme that makes act 9 legible.
- **Numbers are written for the eye, not the mouth.** The narration spells "five hundred
  twelve gigabytes" and "CUDA thirteen"; the screen says `512 GB` and `CUDA 13`.
- **Act 9 never resolves.** `BranchFork` in `YourCall` is deliberately `active={null}`,
  and `ClaimCard` in `Attribution` is stamped *contested*, not *debunked* — the film ends
  on an argument it does not settle.
- **FlashML** is named once in the narration at 715.35 s and nowhere on screen: a fourth
  product name, introduced and dropped in half a second, would read as an error. The
  frame carries the claim instead.
