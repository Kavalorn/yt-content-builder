# The Real Reason Big Companies Are Betting on Rust for AI

- **Composition id:** `TheRealReasonBigCompaniesAreBettin`
- **Resolution:** 1920×1080, 30 fps
- **Voice-over duration:** 516.21s (`base_assets/yt-video-69/`), plus a 7 s end card
- **Audio:** `public/audio/the-real-reason-big-companies-are-bettin-voice.wav` (narration),
  `public/audio/the-real-reason-big-companies-are-bettin-bed.mp3` (bed, `volume={0.1}`)
- **Timeline:** `src/the-real-reason-big-companies-are-bettin/timeline.ts` (37 scenes + outro)
- **Assets:** brand marks only, from `public/resources/yt-video-69/logos/` (rust, bun,
  claude, javascript, zig, github, githubcopilot, openjdk, android, google, cplusplus,
  nodedotjs, openai, typescript, nvidia, csharp). Loaded through `components/Mark.tsx`, which
  plates the dark marks and owns their rise (whole pixels, one layer — Logo's own rise made
  the mark jitter inside its plate); Go has no file and is drawn as a `LangTile` text tile.
  Rust, Bun and Java were swapped in the library after the scenes were built (white and
  colour marks, no plate), and C# got its own `csharp.png` in place of the text tile.
- **Video-local components:** `components/Mark.tsx`, `components/kit.tsx` (ramp, `Strike`,
  `Tag`), `components/UnsafeMap.tsx` (runtime floor plan, unsafe dots on the interop
  border), `components/ReviewQueue.tsx` (changes queueing in front of review),
  `components/ThreadRace.tsx` (GPU threads racing on a shared buffer).

## Acts

1. **The real reason isn't speed** (0–70.99s) — the crossed-out speed gauge, the code
   flood with the compiler gate, desk vs 3 AM, the two rewrites, the borrow-checker
   hairline in GitHub's error count.
2. **Bun** (70.99–151.12s) — real bugs from v1.3.14, sanitizer + fuzzing walked through,
   safe Rust's compile errors, Jarred's quote, 3 engineers × 1 year → 11 days, memory flat.
3. **Copilot** (151.12–255.35s) — 8,678 errors split by class (1.7% ownership), the four
   static-typing compilers, the edit–check–fix loop (87.1% clean), no GC, ≈150 refusals,
   158 unsafe blocks all on the interop border.
4. **Android** (255.35–335.38s) — years of data, <20% in 2025, 5,000 vs 1, the
   CrabbyAVIF near miss, rollbacks 4× lower, review as the bottleneck.
5. **What the hype skips** (335.38–434.61s) — 5.25 s → 292 ms and its conditions, leaving
   Node, Codex CLI, the disputed +2–5%, ~100 crates, 42 → 42.0, tests as the oracle.
6. **NVIDIA and the real reason** (434.61–516.21s) — kernels, CUDA Rust's two tracks, the
   data race and E0502, rewrites collapsing to days, the scale tipping to reading, two
   gates that say no.

## Colour logic

Channel palette (`C` in `src/shared/theme.ts`). Neon is whatever the compiler or Rust
side delivers (the gate, the clean checks, the Rust bars and lines). `C.danger` is a
memory bug or a production failure — the red code lines, the bug stamps, the 3 AM phone,
the Zig memory line, the racing cells — and it never marks a mere trade-off. `C.qwen`
amber marks things that are honest caveats rather than failures: `unsafe` blocks, the
"one rewrite" spike, the Zig creator's rebuttal, "not production-ready", the
measurement stamps on Copilot's headline number. Gray is the old way or the unknown
(C++ bars, the "?" slices, the by-hand year).
