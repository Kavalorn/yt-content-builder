# OpenAI Jalapeño: Better than Nvidia Blackwell

- **Composition id:** `OpenaiJalapeOBetterThanNvidiaBlack`
- **Resolution:** 1920×1080, 30 fps
- **Voice-over duration:** 1085.51s (`AUDIO_DURATION` in `timeline.ts`)
- **Outro:** 7s end card, `TOTAL_DURATION = 1092.51s`
- **Timeline file:** `timeline.ts` — 69 scenes across 12 acts + outro
- **Assets:**
  - `public/audio/openai-jalape-o-better-than-nvidia-black-voice.wav` (narration)
  - `public/audio/openai-jalape-o-better-than-nvidia-black-bed.mp3` (background bed, volume 0.1 — unmodified bed, no reason to deviate from the channel default)
  - No downloaded imagery: this video has no `public/resources/<slug>/` folder.
    Everything on screen is drawn in code from `src/shared/` components — no
    `Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock`, or `VramFormula`, since
    all five read from disk.

## Acts

1. **The story of one company** (0–91.6s) — cold open / retention gate. Nvidia's dominance, the provocation, Jalapeño's reveal, SemiAnalysis's headline claim, the episode map, the undecided billion-dollar question.
2. **What Jalapeño actually is** (92–188s) — training vs inference, why Jalapeño is an inference-only ASIC, the cost bottleneck it targets.
3. **The benchmarks** (189–287s) — InferenceX methodology, the three test models, the 1.5–1.9× work-per-watt headline, DeepSeek R1 token throughput, SemiAnalysis's verdict.
4. **Power efficiency** (288–381s) — 700W vs 1400W TDP, the 550W measured draw, what the saved power budget buys.
5. **Latency** (382–470s) — the throughput/latency trade-off, Jalapeño breaking it, the Kimi K2.5 3.4× case, the "marathon and sprinter" close.
6. **Architecture: memory** (471–566s) — prefill vs decode, the local KV cache, 216GB of HBM4 at 15.4TB/s, the co-design thesis.
7. **Designed by AI, in nine months** (566–657s) — the compressed tapeout timeline, Richard Ho's confirmation, Codex/GPT-Astra-generated attention blocks outperforming humans, the AI-hardware feedback loop.
8. **Broadcom, the partner that built it** (657–735s) — the hyperscaler ASIC pattern, division of labor, what Broadcom actually supplied.
9. **The fine print** (735–829s) — caveats: no comparison to Vera Rubin, the narrower all-in-utility-power gap, the MTP-adjusted 1.5× lead.
10. **Not a GPU funeral** (830–912s) — Jalapeño is inference-only, the gigawatt Vera Rubin commitment, the negotiating-leverage argument.
11. **The roadmap** (913–992s) — Gen 1 deployment timeline, Gen 2/3 already underway, the Apple M-series analogy.
12. **A fracturing hardware market** (992–1086s) — the industry-level thesis, recap, what it means for viewers, the CTA (subscribe ask lands once, here, per CLAUDE.md rule 14).

## Colour logic

Standard channel palette (`C` in `src/shared/theme.ts`). `C.neon` marks
Jalapeño/OpenAI's claims throughout; `C.gray` marks Nvidia's baseline numbers
in every comparison chart, so a bar's colour alone tells you which company it
belongs to without a legend. Act 9 (the fine print) shifts its accent to
`C.qwen` (amber) instead of neon — the one section of the video where the
claims are qualifications rather than wins, so the palette itself signals the
tonal drop without needing a caption to say "caveat."
