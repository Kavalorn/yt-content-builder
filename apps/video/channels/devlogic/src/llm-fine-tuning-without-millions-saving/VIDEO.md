# LLM Fine-Tuning Without Millions: Saving on VRAM, QLoRA, and Cloud GPUs

- **Composition id:** `LlmFineTuningWithoutMillionsSaving`
- **Resolution / fps:** 1920×1080, 30fps
- **Voice-over duration:** 840.84s (`AUDIO_DURATION` in `timeline.ts`), + 7s outro = 847.84s total
- **Timeline file:** `src/llm-fine-tuning-without-millions-saving/timeline.ts`
- **Audio assets (expected at render time, not yet present):**
  - `public/audio/llm-fine-tuning-without-millions-saving-voice.wav`
  - `public/audio/llm-fine-tuning-without-millions-saving-bed.mp3`

No downloaded visual assets — this video has no `public/resources/<slug>/` folder.
Everything on screen is drawn in code with `src/shared/` components, plain SVG,
and styled `div`s. `Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock`, and
`VramFormula` are off limits for this reason.

## Acts

1. **RAG vs. fine-tuning** (0.58–89.71s) — the retention-gate hook; corrects the
   most common misconception before any math starts.
2. **The VRAM math** (89.71–180.06s) — weights, gradients, activations,
   optimizer states; FP16/INT8/INT4 storage; why AdamW is the real bottleneck.
3. **PEFT and LoRA** (180.06–254.96s) — freezing most of the network; the
   rank-decomposition mechanism; adapter size; merge-back with zero latency.
4. **QLoRA** (254.96–336.34s) — NF4, double quantization, paged optimizers;
   65B on a single 48GB card; consumer GPUs.
5. **LoRA variants** (336.34–428.96s) — DoRA, PiSSA, GaLore, VeRA, each as its
   own trade-off against standard LoRA.
6. **GRPO and reasoning distillation** (428.96–512.03s) — SFT vs. RL, PPO's
   critic cost, GRPO's group sampling and reward rules, the 90% memory cut.
7. **Unsloth** (512.03–585.50s) — the software layer under the hardware
   numbers: Triton kernels, 2–5× speed, VRAM cut, zero approximation.
8. **Data engineering** (585.50–662.49s) — LIMA, AlpaGasus, and the four
   dataset formats (Alpaca, ShareGPT, ChatML, reasoning thought-tags).
9. **Cloud economics** (662.49–748.20s) — GPU rental rates, per-run cost for
   8B and 70B models, and the real $200–300 iteration budget.
10. **Multi-adapter serving** (748.20–840.84s) — the B2B payoff: one base
    model, one adapter per client, and the close.

## Colour logic

Standard channel palette (`C` from `src/shared/theme.ts`) throughout — `C.neon`
for the load-bearing numbers and current technique, `C.gray` for the
superseded/baseline option in a comparison, `C.danger` for costs, failures, and
things that don't fit. No video-specific palette additions were needed.
