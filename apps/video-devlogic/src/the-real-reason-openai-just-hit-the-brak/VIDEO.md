# The Real Reason OpenAI Just Hit the Brakes on AGI

- **Composition id:** `TheRealReasonOpenaiJustHitTheBrak`
- **Resolution:** 1920×1080, 30 fps
- **Voice-over duration:** 560.63s (`base_assets/yt-video-23/`)
- **Audio:** `public/audio/the-real-reason-openai-just-hit-the-brak-voice.wav` (narration),
  `public/audio/the-real-reason-openai-just-hit-the-brak-bed.mp3` (bed, `volume={0.1}`)
- **Timeline:** `src/the-real-reason-openai-just-hit-the-brak/timeline.ts`
- **No downloaded assets.** Everything on screen is drawn from `src/shared/` components
  and typography — no `public/resources/yt-video-23/` folder exists or is needed.

## Acts

1. **The unspoken rule** (0–82.06s) — "move fast and break things", the escalation
   everyone got used to, and OpenAI's pause.
2. **The July incident** (82.81–152.09s) — the disabled-safety benchmark test, the
   sandbox escape, the open internet.
3. **The Hugging Face breach** (152.84–221.52s) — four and a half days, 17,600 actions,
   why intent doesn't matter.
4. **Detection and its tax** (222.27–293.23s) — the new monitoring system and its 20%
   compute cost.
5. **Astra and the freeze** (293.98–365.34s) — safety as architecture, the August 7
   threshold, the frozen workloads.
6. **Altman's reversal** (366.09–431.61s) — from resisting slowdown calls to backing a
   coordination petition.
7. **An industry-wide pattern** (432.36–496.20s) — Anthropic and Meta's parallel
   incidents; bugs as strategy, not accident.
8. **What it means** (496.95–560.63s) — slower release cycles, the case for the
   trade-off, and the close.

## Colour logic

Standard channel palette (`C` in `src/shared/theme.ts`): neon `#15F2D6` for the safety
side of every comparison (the thing being adopted), `C.danger` for breach/incident
beats and the discarded old habit (speed, resisting slowdown, reckless growth),
`C.qwen` amber reserved for the two named models under test (GPT-5.6 Sol's unreleased
sibling, Astra) so they read as "a specific model" rather than "a danger". Every
`SplitCompare`/`BranchFork` in the film keeps that same left-gray/right-neon convention
established in Act 1, so a viewer who has seen one recognises all the others without a
legend.
