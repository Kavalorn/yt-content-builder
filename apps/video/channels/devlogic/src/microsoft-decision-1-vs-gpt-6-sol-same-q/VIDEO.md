# Microsoft-Decision-1 vs GPT-6 Sol: Same Quality, 200x Cheaper

- Composition id: `MicrosoftDecision1VsGpt6SolSameQ`
- 1920×1080, 30 fps
- Voice-over: 381.07 s, plus a 7 s end card → 388.07 s total
- Voice: `public/audio/microsoft-decision-1-vs-gpt-6-sol-same-q-voice.wav`
- Music bed: `public/audio/microsoft-decision-1-vs-gpt-6-sol-same-q-bed.mp3` at `volume={0.1}`
- Logos: `public/resources/yt-video-50/logos/` — microsoft, qwen, githubcopilot, openai, openrouter
  (all through `components/Brand.tsx` → `Mark`; the three black marks get the light tile)
- Source pipeline assets: `base_assets/yt-video-50/`
- Timeline: `src/microsoft-decision-1-vs-gpt-6-sol-same-q/timeline.ts`

## Acts

| # | Span | Scenes | File |
| --- | --- | --- | --- |
| 1 | 0.00–70.75 | FeedbackFlood, ObviousMove, SomethingElse, TheResult, TwoHundred, DoingLess, PicksOne | `scenes/Act1ColdOpen.tsx` |
| 2 | 70.75–152.70 | WhatIsIt, BaseModel, Formats, NoParagraph, UseCases, PriceTag, XboxFit | `scenes/Act2DecisionModel.tsx` |
| 3 | 152.70–228.40 | UsableOrBroken, TwentyDecisions, LatencyRace, InternalTeams, Subscribe, TrustTurn | `scenes/Act3Speed.tsx` |
| 4 | 228.40–300.75 | SameWords, EightWays, FlipRate, Calibration, Safety, Caveat | `scenes/Act4Trust.tsx` |
| 5 | 300.75–381.07 | InsideApp, AllToBig, SplitJob, UsesList, RightJob, Available, CheapestToken | `scenes/Act5Products.tsx` |
| — | 381.07–388.07 | Outro | `scenes/Outro.tsx` |

Subscribe beat: `Subscribe` scene, 220.58 s (Act 3).

## Colour logic

- **Neon `#15F2D6`** — Microsoft-Decision-1 and everything it returns: picks, probabilities,
  "done" lanes, zero output cost.
- **Amber (`C.qwen`)** — the big generative LLM / GPT-6 Sol: token streams, billed tokens,
  the 200-unit cost grid, the slow lane. One hue for "the expensive way" across all acts.
- **Teal `#0F8A83`** — unpicked options, flight paths, secondary runners (H2O-Lightning-4B).
- **Danger** — strikes and failures only: "not a discount", struck LLM habits, the one miss
  in ten, the harmful-request chips, format drift.

## Video-local components (`components/`)

- `Brand.tsx` — `Mark`: logos from this video's resource folder, plate for dark marks
- `FeedbackWall.tsx` — frame-filling wall of illustrative feedback cards, `focus` by source
- `StreamText.tsx` — prose streaming word by word with an optional billing meter
- `StrikeChip.tsx` — pill that gets struck through
- `UseCard.tsx` — icon-over-label use-case tile
- `Arrow.tsx` — self-drawing horizontal connector
- `themes.ts` — example themes and reviews for the Xbox sorting job (labelled as examples on screen)
