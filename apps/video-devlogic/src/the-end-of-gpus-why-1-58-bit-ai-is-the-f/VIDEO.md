# The End of GPUs? Why 1.58-Bit AI is the Future

- **Composition id:** `TheEndOfGpusWhy158BitAiIsTheF`
- **Resolution / fps:** 1920×1080, 30 fps
- **Voice-over duration:** 636.50s (`AUDIO_DURATION` in `timeline.ts`), + 7s outro
  = 643.50s total → `durationInFrames = 19305`
- **Timeline file:** `src/the-end-of-gpus-why-1-58-bit-ai-is-the-f/timeline.ts`
- **Audio assets:**
  - `public/audio/the-end-of-gpus-why-1-58-bit-ai-is-the-f-voice.wav`
  - `public/audio/the-end-of-gpus-why-1-58-bit-ai-is-the-f-bed.mp3` (`volume={0.1}`,
    untouched encode — no high-pass, so the default level holds)
- **Source narration:** `base_assets/yt-video-19/`

No downloaded visual assets — there is no `public/resources/<slug>/` folder for this
video. Everything on screen is drawn in code: `src/shared/` components, hand-written
SVG and styled `div`s. `Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock` and
`VramFormula` all read files from `public/resources/` and are therefore off limits
here. The single file that is loaded is `public/brand/ChannelLogo.png`, in `Overlay`,
in the Act 6 close and on the end card.

35 scenes + end card, so `showScenesInTimeline(SCENES.length)` is `false` and Studio
does not draw a timeline row per scene (see `src/shared/studio.ts`).

## Acts

Act boundaries are the chunk boundaries of the recording and cannot move. Every scene
boundary inside an act sits on the start of a sentence.

1. **The wall** (0–107.87s) — `scenes/Act1TheWall.tsx`. The retention gate: the
   parameter staircase (`StepLadder`, `openTop`), the three costs it runs up
   (`CostTile` ×3, curves rising), one weight counted out bit by bit (`BitWidth`
   FP32/FP16), the von Neumann bus (`MemoryWall`), then the name, the three symbols,
   `log₂ 3 = 1.5849…`, and the multiply-accumulate struck out in favour of `Σ ± xᵢ`.
2. **Rebuilding the block** (107.87–213.90s) — `scenes/Act2TheBlock.tsx`. Seven
   projections in a transformer block swapped to `BitLinear` (`components/BitBlock`),
   the bias term cut and the reason it cannot stay (a float that never settles on one
   of three legal levels), `W1.58 A8` as two `BitWidth` rows, the zero drawn as a
   deleted edge, and the accumulate rule walked column by column
   (`components/AccumulateRule`).
3. **Training the impossible** (213.90–309.36s) — `scenes/Act3Training.tsx`. The step
   function and its zero/undefined gradient (`FunctionPlot`), the run that halts on
   iteration one (`FlowChain lossy`), the STE as one extra lane under an unchanged
   forward pass (`ForwardBackward`, `detour`), forward-quantise against
   backward-identity/tanh on one set of axes, the master-weight pair that stays in
   sync, and the hack-to-proof status flip.
4. **Sparsity** (309.36–413.43s) — `scenes/Act4Sparsity.tsx`. GELU/SiLU against ReLU²
   with the same activation vector redrawn under each rule
   (`components/ActivationBars`), zero on either side of the multiply meaning the same
   thing, the sparsity threshold moving 45.58 % → 61.25 % (`Slider`), 80 % of a
   `TileField` going dark with the memory traffic that follows, and the a4.8 split
   (`RouteSplit`).
5. **The model that shipped** (413.43–512.26s) — `scenes/Act5TheModel.tsx`. 2B4T as a
   downloadable file, 4T tokens, the "high precision → high reasoning" assumption
   struck out, three benchmark cards, GSM8K 58.38 %, cognition flat while every
   physical cost falls, 0.4 GB against 4.8 GB (`BarCompare`) and 0.028 J per token
   with a 10–20× band drawn as a band.
6. **The silicon** (512.26–636.50s) — `scenes/Act6Silicon.tsx`. A die full of `×+`
   going dark (`components/MacArray`), `bitnet.cpp` in a `Terminal`, 29 ms per token
   with a `TokenStream` running at that rate, edge devices with the cloud round-trip
   struck out, the same die redrawn full of `±`, `MemoryWall` again with `fused` so
   the bus disappears, Act 1's three cost cards replayed with the curves inverted,
   then the subscribe ask and the comments question (`BranchFork`, deliberately with
   `active={null}` — the film does not answer it).

## Colour logic

Standard channel palette (`C` from `src/shared/theme.ts`), used as a fixed vocabulary
the viewer learns in Act 1 and never has to be told again:

- `C.neon` — `+1`, ternary, BitNet, and every "after" state. Load-bearing numbers.
- `C.teal` — `−1`, the second ternary sign; also the skipped/zeroed half of a field,
  because a skipped operand is the same family of thing as a subtracted one.
- `C.gray` — `0`, and superseded labels.
- `C.qwen` (amber) — floating point and everything built for it: FP32/FP16 rows, GELU,
  the fp32 master weights, the dense competitor, the GPU/TPU die. Never `C.danger`,
  because floats are not a failure, they are the thing being replaced.
- `C.minimax` (violet) — the activation path: 8-bit signal, the smooth non-linearities,
  the tiles that still get computed. Keeps weights and activations visually separate
  in Acts 2 and 4, where both are being quantised at once.
- `C.danger` — the memory wall, the cost curves in Act 1, and every strike-through.

Two structural callbacks depend on this: Act 6's `MacArray` is Act 1's argument in
silicon (`×+` amber → `±` neon), and Act 6's `EnergyCrisis` is literally Act 1's
`TheBill` — same three `CostTile`s, `direction="down"`, `C.neon` instead of
`C.danger`.
