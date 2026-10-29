# AI Didn't Save Time. It Gave Us More Work: 6 Studies Agree

- **Composition id:** `AiDidnTSaveTimeItGaveUsMoreWork`
- **Resolution / fps:** 1920×1080, 30 fps
- **Voice-over:** 758.78 s (`AUDIO_DURATION`), plus a 7 s end card → 765.78 s total
- **Voice:** `public/audio/ai-didn-t-save-time-it-gave-us-more-work-voice.wav`
- **Music bed:** `public/audio/ai-didn-t-save-time-it-gave-us-more-work-bed.mp3`, `volume={0.1}`
- **Logos:** `public/resources/yt-video-70/logos/` — rendered only through
  `components/kit.tsx` → `BrandMark` (dark marks GitHub, Cursor, Copilot on a light plate;
  Harvard's 16:9 PNG cropped to the shield)
- **Timeline:** `timeline.ts` — every scene boundary on a sentence start
- **Scenes:** `scenes/Act1ColdOpen.tsx` … `scenes/Act9Limits.tsx`, `scenes/Outro.tsx` (`<EndCard />`)

## Acts

| # | Span (s) | Scenes | Picture |
| --- | --- | --- | --- |
| 1 | 0–73.95 | TimeDrain, NotInYourHead, ThreeSignals, SixSources, BrokenExperiment | Saved time drains from a clock past an empty "free time" slot onto a work pile; three signal panels; six source cards wire into one verdict; METR's card cracks |
| 2 | 73.95–169.34 | SampleOfOne, ContribHistory, TwentyTwentySix, HeavyDays, MoreOfIt, CheapCode | Orestis Ioannou: role plateaus of monthly contributions, 2026 totals and months against the Apr 2020 record, 24+ days tally, agent lanes pinging one person, the "worth starting" line dropping, quote |
| 3 | 169.34–255.75 | OneEngineer, NoMandate, WiderJob, PausesGone, ParallelThreads, Momentum, TheLoop | Berkeley Haas: 200-person company, no mandate with gauges rising, the three ways (StageRail), momentum vs strain, the ratchet, the loop ring |
| 4 | 255.75–341.54 | Timestamps, MultitudesData, PeateQuote, EmptyDays, GapsFilled | git log timestamps, Multitudes punch card spill, Peate quote + "not proven" diagram, the GitHub calendar's empty weekdays 40–46 → 18 |
| 5 | 341.54–424.91 | JellyfishData, CodeVsDone, AroundTheCode, ReviewQueue, BottleneckMoved | Harvard × Jellyfish scale and tools, assistants vs agents bars, time share, review queue pipe + figures, bottleneck ring moving to the reader |
| 6 | 424.91–501.52 | OversightCost, Fog, ToolCliff, BedardQuote, QuitIntent | BCG oversight columns, fog/buzz/errors, "AI brain fry", the 4+ tools cliff, Bedard quote, 34% vs 25% people grids |
| 7 | 501.52–596.91 | BackToTheLab, NineteenPercent, FellApart, TwoHours, NoStopwatch, WrongQuestion | METR coin split, +19% race, round 2 hollowing out, 2 h vs 20 h and the pay cut, the stopwatch failing over parallel lanes, "unreliable" |
| 8 | 596.91–681.90 | FasterButTired, SixProblems, SecondBill, Governor, RubberStamps | Siddhant Khare: record output vs empty tank, 3 h → 45 min, one block vs six with switches, the cost sheet, verdict grid, rev gauge losing its governor, APPROVED stamps |
| 9 | 681.90–758.78 | RebuildLimits, OneAssistant, AiPractice, ManagersMatter, SixTogether, KnowWhenToStop | Khare's rules as instruments, AI practice day lane, BCG manager notes with the 3-tool cap, the six again, the bill, the work pile with a stop line |

## Colour logic

- **Neon `#15F2D6`** — AI output and volume of work: agent lanes, code bars, the work pile, "more work".
- **Teal `#0F8A83`** — baselines and the human's ordinary work: role bands, earlier years, plain work blocks.
- **Danger** — the cost landing on the person: out-of-hours commits, review strain, brain fry, quitting, pings that need a human.
- **Amber (`C.qwen`)** — used sparingly for the human-side interruptions that are neither output nor harm: the unrelated task, pressure, "by hand", the pause.
- **White / gray** — neutral facts, the promise that never arrived (the dashed "free time" slot), dimmed or not-significant data.

## Video-specific components (`components/`)

- `kit.tsx` — `ramp`, `rise`, `BrandMark`, `Tag`, `Pill`, `Stage`
- `WorkStack.tsx` — the work pile of act 1 and act 9, with the `limit` stop line
- `SourceRow.tsx` — the six sources in a row, wired into one verdict (`compact` for the reprise)
- `Stopwatch.tsx` — METR's stopwatch, `breakAt` sends it to dashes
- `CoinSplit.tsx` — tasks randomised to AI allowed / disallowed, `hollowAt` empties the disallowed pile
- `ToolChart.tsx` — BCG productivity by number of tools, cliff at 4+, `capAt` ceiling

## Data honesty

Orestis's monthly chart uses only published figures: role averages as plateaus, the 2020
total, Apr 2020 = 319, Dec 2025 = 50, and the 2026 months the source names (May, Jul, Oct
are marked n/a). The calendar shading and the punch-card dots are seeded patterns; only the
empty-weekday counts (40–46, 18) and the stated percentages are figures.
