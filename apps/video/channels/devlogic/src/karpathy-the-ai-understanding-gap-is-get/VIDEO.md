# Karpathy: The AI Understanding Gap Is Getting Worse, Fast

| | |
| --- | --- |
| Composition | `KarpathyTheAiUnderstandingGapIsGet` (registered in `src/Root.tsx`) |
| Resolution / fps | 1920×1080 · 30 fps |
| Voice-over | 367.08 s + 7 s end card = 374.08 s (11 222 frames) |
| Voice | `public/audio/karpathy-the-ai-understanding-gap-is-get-voice.wav` |
| Music bed | `public/audio/karpathy-the-ai-understanding-gap-is-get-bed.mp3`, `volume={0.1}` |
| Timeline | `src/karpathy-the-ai-understanding-gap-is-get/timeline.ts` (scene boundaries on sentence starts) |
| Source assets | `base_assets/yt-video-51/` |
| Library files | `public/resources/yt-video-51/logos/` — openai, tesla, google (`.svg`) |

## Acts

| # | Span | File | Scenes |
| --- | --- | --- | --- |
| 1 | 0.00–78.83 | `scenes/Act1ColdOpen.tsx` | ByHand · OnePrompt · TheGap · TwoGroups · PlanetFunnel · Swarms |
| 2 | 78.83–155.09 | `scenes/Act2ShallowEnd.tsx` | TopOfFunnel · WhatTheySee · SecondHand · RecencyTier · ShallowEnd |
| 3 | 155.09–224.22 | `scenes/Act3NarrowEnd.tsx` | Tightens · FirstHand · HappenedFast · TheBottom · SwarmWork · ReviewFalls |
| 4 | 224.22–300.84 | `scenes/Act4ThreeFilters.tsx` | Subscribe · WhyFunnel · Ambition · Jagged · Verifiable · Access |
| 5 | 300.84–367.08 | `scenes/Act5Depths.tsx` | Weirdness · SameTech · Depths · WhichLayer · HowFarDown |
| — | 367.08–374.08 | `scenes/Outro.tsx` | Outro |

Act spans are the audio chunk boundaries; the short silences between chunks belong to the
last scene of the previous act, so scenes are contiguous.

## Colour logic

- **Depth is brightness.** The four funnel layers own one colour each for the whole film
  (`components/layers.ts`, `LAYER_COLORS`): slate-grey for the 6B who barely touched it,
  grey-teal for the free tier, dark teal for the 20M in math and code, neon for the 5,000
  inside the labs. Anything that belongs to a layer — people, panels, speakers, doors —
  takes that layer's colour, so the viewer always knows how deep a picture sits.
- **Neon** is also the frontier's output: swarms, finished projects, the prompt line, peaks
  of the jagged profile.
- **Danger red** is only for what is falling behind or failing: the review backlog, "months
  behind", the struck line between two camps, a failed check.
- **Amber (`C.qwen`)** marks the trap: the recency/tier picks, the wrong chatbot answer, the
  "?" before an opinion.

## Video-specific components (`components/`)

- `layers.ts` — `LAYERS` (the four counts), `LAYER_COLORS`, `layerBands()` with per-scene
  overrides, and `FUNNEL` — the shared geometry, so the funnel sits in the same place in
  every scene and cross-fades read as one object.
- `PromptCollapse.tsx` — weeks of calendar cells lighting up, folding into one prompt line
  (act 1 and act 3).
- `TalkPast.tsx` — two crowds whose speech bubbles curve away before landing.
- `ReviewLag.tsx` — produced vs reviewed bars with a hatched backlog.

## Notes

- Shared components added for this film: `Funnel`, `PeopleGrid` (+ `PersonGlyph`),
  `JaggedProfile`, `AgentSwarm`, `GateSequence`, `SocialPost`.
- The April and October posts are drawn with placeholder lines, not text: only the quotes in
  the scene notes are verbatim, and those appear as `QuoteBlock`s with attribution.
- `openai.svg` (plated) stands next to OpenAI in act 1 and next to ChatGPT in act 2;
  `tesla.svg` next to Tesla; `google.svg` on the "search" card at 100.71 s. No X logo exists
  in the library, so `SocialPost` draws no platform mark.
- The "incident from months ago" (act 3) is not named or depicted — the scene shows only
  review lagging behind "now".
- Field heights in the jagged profile and the training-mix widths are schematic: the source
  gives a shape, not figures, and nothing on screen prints a number for them.
