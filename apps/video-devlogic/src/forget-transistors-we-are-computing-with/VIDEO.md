# Forget Transistors — We Are Computing With Light

- **Composition id:** `ForgetTransistorsWeAreComputingWith`
- **Resolution:** 1920×1080, 30 fps
- **Voice-over duration:** 548.14s (`base_assets/yt-video-26/`)
- **Total composition:** 555.14s — 548.14s narration + a 7s end card (`OUTRO_DURATION`)
- **Audio:** `public/audio/forget-transistors-we-are-computing-with-voice.wav` (narration),
  `public/audio/forget-transistors-we-are-computing-with-bed.mp3` (bed, `volume={0.1}`)
- **Timeline:** `src/forget-transistors-we-are-computing-with/timeline.ts` — 40 scenes + outro
- **Video-only components:** `components/CarrierLane`-adjacent work lives in `src/shared/`;
  the four that are specific to this film are
  `components/Interferometer.tsx` (two arms sliding out of phase, output brightness is
  the result), `components/Prism.tsx` (white light fanning out, plus the `LAMBDAS`
  palette every act-4 scene reads from), `components/LaneField.tsx` (lane count inside a
  fixed outline) and `components/FresnelLens.tsx` (a lens profile collapsing from bulk
  glass into flat zones while the focus stays put).
- **No downloaded assets.** Everything on screen is drawn in code from `src/shared/` and
  typography; no `public/resources/yt-video-26/` folder exists, so `Logo`, `PhotoPlate`
  and `SourceFrame` are out of bounds here. The only file the film loads is
  `public/brand/ChannelLogo.png`, which `Overlay` keeps on screen anyway.

## Acts

Act boundaries are the chunk boundaries of the recording and are fixed. Scene boundaries
inside an act always sit on the start of a sentence, so a cut lands in the gap between
phrases. The sub-second silences between acts belong to the scene that runs into them.

1. **Copper has run out** (0–30.91s) — the wire with carriers hammering into it, the
   thermal wall as a saturating curve, the electromigration limit, cold glass beside hot
   copper, and the five-stop map of the film.
2. **The power problem** (30.91–121.31s) — 700 W on one card, a rack, 17.5 MW for a
   cluster; resistance as collisions; the coolant loop and the ~30% of grid power that
   never computes anything; then photons, 1.6 Tb/s on one fibre, and silicon photonics on
   the same lithography line.
3. **What a photonic chip does** (121.31–208.94s) — the one call to action, the transistor
   gate emitting bits, the photonic floorplan, waveguide against copper trace, the
   Mach-Zehnder interferometer, brightness as a number, and the store-and-fetch loop the
   optical path never runs.
4. **One tunnel, many colours** (208.94–299.45s) — one wire one signal, WDM, the prism,
   six wavelengths merging into one waveguide, 96 channels on a strand, one operation per
   colour, and the same die area drawn twice with twenty lanes in it.
5. **Glass that does the arithmetic** (299.45–387.72s) — Fresnel lenses etched into the
   die, the curve folded into zones, the convolution walked on a GPU (576 multiplies) and
   then done in one optical pass, ending on the circuit-for-a-shape trade.
6. **The thing light cannot do** (387.72–467.43s) — the training memory budget against an
   80 GB card, the read-compute-write round trip, the same cell offered an electron and
   then a photon, the four-line ledger training fails, and the handover to inference.
7. **Inference, and the hybrid rack** (467.43–548.14s) — one prompt through one pass,
   the optical chain that already is a forward pass, Lightmatter's 10× in test, €4.5M of
   public money in Germany, the grid ceiling, and the two racks side by side.

## Colour logic

The same two-hue system as the rest of the channel, with one deliberate exception:

- **Neon `#15F2D6`** — light, glass, and anything the optical path does. Every payoff in
  the film is this colour.
- **Amber `C.qwen`** — electronics: copper, transistors, GPUs, training. Never a failure
  colour; act 6 and act 7 both end with amber hardware still in the rack.
- **Danger `C.danger`** — heat and cost only: the melting wire, cooling overhead, the
  optimiser state that does not fit, the grid shortfall.
- **`components/Prism.tsx` `LAMBDAS`** — act 4 is the one place where a colour means a
  *colour*, because the narration talks about red and blue crossing in the same tunnel.
  Every act-4 scene reads the palette from that one file so a stream keeps its identity
  from the prism through to the multiplexed waveguide.

Three shapes carry the argument by recurring rather than by being explained.
`CarrierLane` is drawn in both modes in almost every act, so "electrons collide, photons
do not" never needs restating. `LimitCurve` appears in act 1 (thermal wall), act 2
(headroom above it) and act 7 (grid capacity) — the same chart with a different ceiling.
`ConvKernel` is drawn twice in act 5 with only the walk deleted, which is the entire
optical-convolution claim.

## Notes on claims

- The act-6 memory budget (14 / 14 / 84 / 10 GB against 80 GB) is computed for a 7B model
  in mixed precision with Adam, and `MemoryStack`'s `schematic` line says so on screen.
- The 576 multiplies in act 5 are derived from the diagram actually on screen — a 3 × 3
  window over a 10 × 10 input, 64 positions, one filter — rather than from a benchmark.
- The Lightmatter figure is captioned as test silicon, not a shipping product.
