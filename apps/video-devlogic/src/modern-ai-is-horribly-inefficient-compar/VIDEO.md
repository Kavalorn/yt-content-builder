# Modern AI is Horribly Inefficient compared to a Bug

| | |
| --- | --- |
| Composition id | `ModernAiIsHorriblyInefficientCompar` |
| Resolution | 1920 × 1080 |
| FPS | 30 |
| Voice-over | 915.16 s (`public/audio/modern-ai-is-horribly-inefficient-compar-voice.wav`) |
| End card | 7 s after the narration → `TOTAL_DURATION` = 922.16 s = 27 665 frames |
| Music bed | `public/audio/modern-ai-is-horribly-inefficient-compar-bed.mp3`, `volume={0.1}` |
| Timeline | `src/modern-ai-is-horribly-inefficient-compar/timeline.ts` |
| Scenes | `scenes/ActN*.tsx`, one file per act, plus `scenes/Outro.tsx` |
| Video-only components | `components/FlyBrainMap.tsx`, `components/NeuronArbor.tsx`, `components/SpikeTrace.tsx`, `components/Micrograph.tsx` |
| Source transcript | `base_assets/yt-video-31/` (script, `timeline.csv`, `.toon`) |

Act boundaries are the chunk boundaries of the recording and cannot move. Every scene
boundary inside an act sits on the start of a spoken sentence, and every beat is keyed to
seconds **from the top of its own scene** through `off` — subtract the scene's `start`
from the transcript timestamp and that is the number written in the code. `rel(start)` is
the wrong helper here and the mistake is invisible to the type checker: fed an offset it
returns a frame thousands of frames in the past, reveals snap in already finished, and a
`Phase` window that has expired before frame 0 renders the whole scene as an empty
screen. Multi-state scenes use `Phase`, which keeps the scene clock; `Beat` is not used
anywhere in this film, because it would silently re-base those same offsets.

## Downloaded assets: none

There is no `public/resources/yt-video-31/`. Everything on screen is drawn in code, so
`Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock` and `VramFormula` are off limits in this
film — they read files that do not exist here. The only file read from disk is the channel
mark in `Overlay` and on the end card, out of `public/brand/`.

## New shared components this film added

| File | Why it exists |
| --- | --- |
| `src/shared/MagnitudeScale.tsx` | The spine of the whole video: µW against GW, 302 cells against 86 billion. `BarCompare` renders those as one full bar and a hairline, which reads as a bug. |
| `src/shared/SpikeRaster.tsx` | Dense-versus-sparse activity, and the clock coming out (`clock` + `asyncAt`). Used in acts 3, 4 and 10 with three different arguments. |
| `src/shared/CircuitGraph.tsx` | A route through a wiring diagram with the alternatives still visible — `FlowChain` asserts the path is the only path, which is exactly the claim a connectome does not make. |

## Colour logic

The subject is *what a computation costs on the hardware that runs it*, so colour encodes
which side of that comparison a thing is on:

| Colour | Meaning |
| --- | --- |
| `C.neon` | biology, and the efficient answer — spikes, the connectome, neuromorphic silicon |
| `C.danger` | the bill: gigawatts, dense activation, $48B, the aggression branch, the closed road |
| `C.qwen` | human labour and human-scale data — proofreading years, synthetic shapes, the female map |
| `C.teal` | supporting structure the frame is not arguing about (secondary nodes, edges, minor stats) |
| `C.minimax` | chemistry — the neuromodulator wash in act 10, and only there |
| `C.gray` | present but idle, or context that is deliberately unlit |

Act 9 is the one place where `C.qwen` and `C.neon` mean "female" and "male" rather than
cost and efficiency. That is safe because the act never puts a power figure on screen, so
the two readings never share a frame.

## Act map

| Act | Span (s) | What it does |
| --- | --- | --- |
| 1 | 0 – 36.75 | A rack and a reactor, the fly's task list, both on one log axis (14 decades), 166,000 neurons counted up |
| 2 | 36.75 – 131.42 | MaleCNS v1, coverage, the 1986 worm traced by hand, the four-dataset ladder, 44 years of proofreading, the verified schematic |
| 3 | 131.42 – 232.51 | `MemoryWall`, dense activation, the spike trace against its threshold, < 1 mW, synapse vs logic gate, the fork |
| 4 | 232.51 – 320.81 | The die floorplan, Loihi 130k vs fly 166k, FPGA + the quadratic neuron curve, the clock removed, **subscribe at 288.45**, the wiring as algorithm |
| 5 | 320.81 – 417.48 | Terminal → game viewports, R1–R6 and PPL101, the route to DNg13 and the key press, MuJoCo, days of training against none |
| 6 | 417.48 – 524.39 | The 1 mm³ cube, H01, 1.4 PB as 14,000 films, 302 → 166k → 86B on the log axis, 1.6 ZB against the internet, the ledger |
| 7 | 524.39 – 617.86 | $48B of bare drives, 100 football fields, the grid ceiling, 6 × 10²⁰ FLOP/s, $4,700–$170,000/h against 20 W, struck-out GPUs |
| 8 | 617.86 – 720.89 | Stitched tiles, merge and split faults on real arbors, the circular dependency, MoGen's invented cells, −4.4 % → 157 years |
| 9 | 720.89 – 822.20 | Two maps, 114 of 7,319 types marked in the grid, 262/69, AOTU008's two extra branches, the railway switch, one input two routes |
| 10 | 822.20 – 915.16 | The Dynome, the street map with no traffic, the neuromodulator wash, smeared timing, the philosophical zombie, the open fork |
| Outro | 915.16 – 922.16 | Channel mark, "The hardware, taken apart", subscribe |

## Things a later pass should not quietly break

- **The log axis is taught once and re-used.** Act 1 establishes `MagnitudeScale` on watts;
  act 6 reuses the identical picture on neuron counts. Replacing either with a bar chart
  breaks the other one's payoff.
- **The fly brain is the same object all film.** `FlyBrainMap` appears in acts 1, 2 and 9.
  It is drawn, not photographed, so its regions can be lit independently — do not swap it
  for a picture, there is no image to swap in. The anatomy inside it is named, not
  decorative — layered optic lobes with their retinotopic columns, mushroom bodies, central
  complex, antennal lobes, three leg neuromeres on the cord — and `fill` is the
  reconstruction itself: the cell rind filling in and the long tracts drawing themselves.
  Do not simplify it back to plain ellipses; at act 9 the two maps are the evidence.
- **`NeuronArbor` carries two different arguments with one drawing.** In act 8 the faults
  (`merge` / `split`) are the claim; in act 9 the same component with `extra={2}` and a
  shared `seed` is what makes "the same cell, two extra branches" legible. Both instances
  in act 9 must keep `seed={6}`, or the comparison stops being a comparison.
- **Numbers on screen are written the way a human writes them.** The narration spells them
  for the mouth ("one hundred sixty six thousand", "six times ten to the twentieth"); every
  rendered string is `166,000` and `6 × 10²⁰`.
- **The two large `UnitGrid` instances are deliberate.** 14,000 cells in act 6's *PetabyteSpeck*
  and 7,320 in act 9's *NotCellCounts* are the actual counts being claimed; shrinking the
  grid to save render time would turn a measurement back into an adjective.
