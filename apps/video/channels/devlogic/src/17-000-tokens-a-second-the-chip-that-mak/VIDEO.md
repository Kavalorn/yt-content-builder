# 17,000 Tokens a Second: The Chip That Makes GPUs Obsolete

- **Composition id:** `17000TokensASecondTheChipThatMak`
- **Resolution:** 1920×1080, 30 fps
- **Voice-over duration:** 366.58s (`base_assets/yt-video-25/`)
- **Total composition:** 373.58s — 366.58s narration + a 7s end card (`OUTRO_DURATION`)
- **Audio:** `public/audio/17-000-tokens-a-second-the-chip-that-mak-voice.wav` (narration),
  `public/audio/17-000-tokens-a-second-the-chip-that-mak-bed.mp3` (bed, `volume={0.1}`)
- **Timeline:** `src/17-000-tokens-a-second-the-chip-that-mak/timeline.ts` — 40 scenes + outro
- **Video-only component:** `components/PowerSplit.tsx` — the energy-budget bar that
  recurs four times with the majority segment named later than it is drawn
- **No downloaded assets.** Everything on screen is drawn in code from `src/shared/`
  and typography. No `public/resources/yt-video-25/` folder exists or is needed, so
  `Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock` and `VramFormula` are all out of
  bounds here. The only file the film loads is `public/brand/ChannelLogo.png`, which
  `Overlay` keeps on screen anyway.

## Acts

Act boundaries are the chunk boundaries of the recording and are fixed. Scene
boundaries inside an act always sit on the start of a sentence.

1. **The memory wall** (0–57.31s) — 17,000 tokens per second, the rack it is not running
   on, Nvidia's grip, and the 80–90% of a GPU's energy that only moves data.
2. **The model is the computer** (57.31–110.38s) — hardware and software as two things
   with a line between them, Llama 3.1 etched into Mask-ROM, and the cross-section
   showing which metal layers hold the weights.
3. **What hardwiring buys** (110.38–167.13s) — the same energy bar inverted, the HC1 test
   chip, ~50× at a fraction of the power, no coolant loop, no HBM queue, 1000× claimed.
4. **Why AMD bought it** (167.13–223.96s) — the press release, the asymmetric bet, the
   Helios rack with three kinds of silicon, train-once-serve-forever, and $40,000 GPUs
   against one mask set.
5. **The catch** (223.96–274.79s) — speed maxed and flexibility gone, a locked die, a
   failed model swap, a new fab run as the only patch, the SRAM sliver, and the codec
   precedent the whole bet rests on.
6. **What it means for you** (274.79–321.70s) — do not cancel the RTX order; who still
   needs a general-purpose chip; what an enterprise play actually looks like.
7. **Two paths** (321.70–366.58s) — universal trainers beside hardwired executors, the
   foundry-for-models pipeline, the tiles that leave the GPU, and the call to action.

## Colour logic

One three-colour system, learned in Act 1 and never broken:

- **Neon `#15F2D6`** — the hardwired path: Taalas, Mask-ROM, the new die, and anything
  the chip does instead of fetching. Every payoff moment in the film is this colour.
- **Amber `C.qwen`** — the general-purpose path: any GPU, Nvidia's and AMD's Instinct
  alike, plus the developer/gamer/researcher who needs one. It is deliberately never a
  failure colour. Act 6 ends on amber ("Default, not obsolete") precisely so the film
  cannot be read as anti-GPU.
- **Danger `C.danger`** — cost only: the memory wall, wasted watts, a locked die, a
  cancelled order, a $40,000 line item. Never used for a competitor.

Two shapes carry the argument by recurring rather than by being explained. `PowerSplit`
is drawn four times in the same place on screen — question mark, then named, then with
numbers, then inverted for the hardwired chip — so Act 3 lands without a sentence.
`SiliconDie` appears in every act from 1 through 7, and the story is told entirely by
what fraction of its area the weights occupy.

## New shared components introduced here

- `src/shared/SiliconDie.tsx` — chip floorplan; area is the claim.
- `src/shared/LayerStack.tsx` — side-on cross-section; physical order is the claim.
- `src/shared/ServerRack.tsx` — rack with slots and a coolant loop; scale is the claim.
- `Phase` in `src/shared/Scene.tsx` — a cross-fade that does not reset the scene clock,
  so absolute voice-over timestamps keep meaning the same thing inside a sub-beat.
