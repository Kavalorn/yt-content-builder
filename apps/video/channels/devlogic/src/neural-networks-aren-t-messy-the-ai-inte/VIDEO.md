# Neural Networks Aren't Messy: The AI Interpretability Myth, Debunked

- **Composition id:** `NeuralNetworksArenTMessyTheAiInte`
- **Resolution / fps:** 1920×1080 · 30 fps
- **Voice-over:** 1203.48 s · outro card 7 s · total 1210.48 s
- **Timeline:** `timeline.ts` (scene boundaries on sentence starts; act boundaries fixed by the audio chunks; the last scene of each act runs through the ~0.75 s breath to the next act)
- **Assets:**
  - `public/audio/neural-networks-aren-t-messy-the-ai-inte-voice.wav` — narration
  - `public/audio/neural-networks-aren-t-messy-the-ai-inte-bed.mp3` — music bed, `volume={0.1}`
  - `public/resources/yt-video-58/logos/javascript.svg` — act 13 `LanguageToo`, beside "Cesium"
  - `public/resources/yt-video-58/logos/anthropic.svg` (light plate) — act 14 `Grim2023` (0 / 14 card), act 15 `FeltRight` (Softmax Linear Units quote)
  - `public/resources/yt-video-58/logos/openai.svg` (light plate) — act 14 `Grim2023` (1.7% card)
  - `public/resources/yt-video-58/logos/qwen.svg` — act 14 `QwenAudit`, beside "Qwen3-32B"
  - `claude.svg` is in the folder but unused: the narration names Anthropic, never Claude
- **No photos.** The real 4e:55 grid is not on disk, so every subject is line art (`components/Glyphs.tsx`) and the V is a separate stroke laid over it (`components/Marks.tsx`), never traced along a feature — the source does not say where the V sits.

## Acts

| Act | Span | Scenes | File |
| --- | --- | --- | --- |
| 1 · The cat-and-car neuron | 0–77.31 | TheGrid, Unrelated, Famous, OpenedAgain, AV, AlreadyClean | `scenes/Act1ColdOpen.tsx` |
| 2 · What a neuron is | 77.31–159.74 | WhatIsANeuron, LayerClimb, CircuitDream, LabMouse, CurveFamily, Polysemantic | `scenes/Act2Neurons.tsx` |
| 3 · Superposition | 159.74–230.01 | OutOfRoom, Folding, TheKnot, TheCopy, BelievedIt | `scenes/Act3Superposition.tsx` |
| 4 · Exhibit A | 230.01–300.28 | ExhibitA, ThreePapers, SoClose, ThePicture, HowMade | `scenes/Act4ExhibitA.tsx` |
| 5 · Feature visualization | 300.28–370.31 | FeatureViz, Recipe, WhatItOptimizes, MurkyToCrisp, BetterMicroscope | `scenes/Act5FeatureViz.tsx` |
| 6 · The whiskers | 370.31–451.13 | Votes, ClimbRoute, Witch, Inputs, FaintCat | `scenes/Act6Whiskers.tsx` |
| 7 · Seeing the V | 451.13–530.67 | LanguageModels, Reopen, Testing, Predictions | `scenes/Act7TheV.tsx` |
| 8 · The negative pole | 530.67–613.05 | NegativePole, Giveaway, NounsVerb, SaeSplit, Tokyo | `scenes/Act8NegativePole.tsx` |
| 9 · The dog circuit | 613.05–690.20 | Subscribe, SecondExhibit, SecretStorage, Pose | `scenes/Act9DogCircuit.tsx` |
| 10 · The dog basin | 690.20–771.03 | DogBasin, RewardHacking, FourReaders, Dinov2 | `scenes/Act10DogBasin.tsx` |
| 11 · The last layer | 771.03–846.25 | Chaos, Microscope, Architecture, NotALaw | `scenes/Act11LastLayer.tsx` |
| 12 · Forcing the pack | 846.25–922.03 | Skeptic, Crush, Coarser, ThreeSizes | `scenes/Act12Crush.tsx` |
| 13 · Recursive generalization | 922.03–1010.46 | TreeBranch, Conjoined, FlowerNeuron, LanguageToo, Opposite | `scenes/Act13Generalization.tsx` |
| 14 · Language models | 1010.46–1112.93 | Grim2023, QwenAudit, PrNeuron, Colorado, CanLose | `scenes/Act14LanguageModels.tsx` |
| 15 · In plain sight | 1112.93–1203.48 | FeltRight, SelfProtecting, TwoMistakes, Laboratory, PlainSight, NotAKnot | `scenes/Act15PlainSight.tsx` |
| Outro | 1203.48–1210.48 | Outro | `scenes/Outro.tsx` |

## Colour logic (`components/palette.ts`)

Two labels, one shape.

- **Amber `C.qwen`** — animals: cats, dogs, foxes, the dog basin, the faint whiff of cat.
- **Violet `C.minimax`** — vehicles: cars, trains, the car neuron 4c:447 and its readers.
- **Neon `#15F2D6`** — what a neuron actually tracks: the V, pose, the clean explanation, the better microscope, readable units. When the V lands, both amber and violet drain into it (`Tile` `neonAt`).
- **Red `C.danger`** — only the wrong verdict: the knot, "polysemantic", "OR(cat, car)", "secret storage", the negative pole's O, superposition in the ranking.
- **Gray / teal** — structure and populations: inputs, layers, other people, struck tools.

## Recurring motifs

- **The grid** (`components/PhotoGrid.tsx`) opens the film, is reopened in act 1 and act 7, and closes act 15 — each time with the V laid over it.
- **The knot** (`shared/Tangle`) is the "mess": faint behind the cold-open grid, tied in act 3, hopping ahead of clean results in act 15, and untied into parallel threads in the last scene.
- **The microscope** (`components/Microscope.tsx`) is every tool: blurred in act 1 and act 10, focusing in act 5, ranked first in act 15.
- **The neuron ring** (`components/Neuron.tsx`) is "a number that goes up" everywhere a unit fires.
