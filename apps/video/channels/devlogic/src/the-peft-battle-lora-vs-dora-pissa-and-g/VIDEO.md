# The PEFT Battle: LoRA vs. DoRA, PiSSA, and GaLore Explained

- Composition id: `ThePeftBattleLoraVsDoraPissaAndG`
- Resolution: 1920×1080, 30 fps
- Voice-over duration: 771.94s (`AUDIO_DURATION` in `timeline.ts`)
- Outro: +7s → total `TOTAL_DURATION` = 778.94s
- Timeline: `src/the-peft-battle-lora-vs-dora-pissa-and-g/timeline.ts`
- Audio: `public/audio/the-peft-battle-lora-vs-dora-pissa-and-g-voice.wav` (voice),
  `public/audio/the-peft-battle-lora-vs-dora-pissa-and-g-bed.mp3` (music bed, `volume={0.1}`)
- Base assets / transcript source: `base_assets/yt-video-22/`

No downloaded resources: every visual is drawn in code (shapes, SVG, shared
components). `Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock` and
`VramFormula` are not used — this video has no `public/resources/yt-video-22/`
folder.

## Acts

1. The memory wall — full fine-tuning's cost, AdamW as the specific culprit, the pivot to PEFT.
2. LoRA — low-rank hypothesis, the A/B pair, merge-at-inference, and its accuracy/geometry flaws.
3. DoRA — magnitude/direction decomposition, why standard LoRA couples them, DoRA's two independent training paths.
4. DoRA results — half the accuracy gap, reasoning benchmarks, the small VRAM cost, the verdict.
5. The warmup problem — noise-and-zeros initialization, why the optimizer starts blind, wasted convergence time.
6. PiSSA — SVD on the frozen weights, principal components seed the adapters, 30–50% faster convergence.
7. Cloud economics — PiSSA's convergence speed as a billing argument, QPiSSA vs standard QLoRA quantization error.
8. The adapter ceiling — why DoRA/PiSSA are still adapter-based, capacity collapse on a real domain shift.
9. GaLore — full-parameter updates, gradient projected into a low-rank subspace before AdamW touches it.
10. Subspace switching — periodic SVD recompute, the speed/step-count trade-off, why it matters for solo devs.
11. VeRA — one shared frozen pair across every layer, <2M trainable params, its accuracy trade-off.
12. Choosing a method — a criteria × method decision grid (DoRA / PiSSA / GaLore), then the close and comment CTA.

## New shared component

- `src/shared/MatrixFactor.tsx` — a frozen matrix next to its small trainable
  factor(s). Carries the LoRA-family picture through acts 2, 3, 6, and 11
  (down/up pair, magnitude vector, VeRA's shared frozen pair).

## Colour logic

Standard channel palette (`C.neon` for the primary accent, `C.danger` for
failure states). Per-method accents used only in Act 12's comparison grid:
DoRA = `C.neon`, PiSSA = `C.teal`, GaLore = `C.qwen`. VeRA's frozen/shared
matrices are drawn in `C.gray` to read as inert, not as a fourth method
competing for the same accent space.
