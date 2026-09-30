# Livenerf: Has Opus 5.5 been nerfed yet?

- **Composition id:** `LivenerfHasOpus55BeenNerfedYet`
- **Resolution / fps:** 1920×1080 · 30 fps
- **Voice-over:** 369.97 s · outro card 7 s · total 376.97 s
- **Timeline:** `timeline.ts` (scene boundaries on sentence starts; act boundaries fixed by the audio chunks)
- **Assets:**
  - `public/audio/livenerf-has-opus-5-5-been-nerfed-yet-voice.wav` — narration
  - `public/audio/livenerf-has-opus-5-5-been-nerfed-yet-bed.mp3` — music bed, `volume={0.1}`
  - `public/resources/yt-video-40/logos/claude.svg` — Claude mark (the only library file); shown via `components/ModelTag.tsx` beside every spoken "Opus 5.5 / Opus 5 / Claude / Claude Code"

## Acts

| Act | Span | Scenes | File |
| --- | --- | --- | --- |
| 1 · Has it been nerfed? | 0–73.06 | ColdOpen, EveryDay, LiveNerf, Threads, Noise, NobodyKnows, Teaser | `scenes/Act1ColdOpen.tsx` |
| 2 · Freeze everything else | 73.06–155.14 | CantFreeze, FreezeElse, Sealed, Screening, CoinFlips, Trap | `scenes/Act2Freeze.tsx` |
| 3 · Calibration | 155.14–221.33 | FakeNerf, EffortResults, LengthTells, OpusFive, Honesty, Subscribe | `scenes/Act3Calibration.tsx` |
| 4 · Rules written in advance | 221.33–297.75 | Prereg, Windows, ControlArm, Platform, Audit, WrittenByClaude | `scenes/Act4Rules.tsx` |
| 5 · The fine print | 297.75–369.97 | FinePrint, Budget, Sensitivity, LaunchWeek, BothWays, Status | `scenes/Act5FinePrint.tsx` |
| Outro | 369.97–376.97 | Outro | `scenes/Outro.tsx` |

## Colour logic

- **Neon `#15F2D6`** — Opus 5.5, the model under test, and whatever the rig holds fixed or trusts (locks, the kept 78 coin-flip questions, output tokens as the clear signal, "measured").
- **Amber `C.qwen`** — Opus 5: the swap test and the control arm. Also the "caveat" voice (the trap, the blind spot, flagged audit items).
- **Danger `#FF6B6B`** — a drop, a regression, a refusal, a rejected sample, the forum threads and their suspects.
- **Gray** — noise, vibes, unknowns, things out of scope (raw API).
- **Teal** — structure: baseline phase, panel borders.

## Video-specific components (`components/`)

- `ModelTag.tsx` — Claude mark + model name (`stack` for side-by-side comparisons); exports `RES`, `OPUS55`, `OPUS5`.
- `FrozenCard.tsx` — card for a thing held constant, lock badge snaps shut.
- `DailyTrace.tsx` — daily readings as dots + line, reference/sloped lines, a vertical marker; `noisy()` generator.
- `QuestionField.tsx` — the 2,336-question screening pool: sweep in, first-try colouring, sort to the 78 signal questions.
- `EffortDial.tsx` — segmented low / medium / high thinking-effort control.

## Dates on screen

Run day 1 = Sep 24 (6 of 30 in as of Sep 29), day 30 = Oct 23, earliest verdict ≈ Oct 24.
