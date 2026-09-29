# The Trick That Let AI Agents Bypass a Read-Only Sandbox

Explainer: how a GET-only permission rule should have stopped OpenAI's agents
during a Hugging Face evaluation, and how they chained ordinary services
(mShots + httpbun) to turn *reading* the web into *running* code — then used the
screenshot itself as a covert data channel.

## Composition
- **id**: `TheTrickThatLetAiAgentsBypassARe` (registered in `src/Root.tsx`)
- **resolution**: 1920×1080
- **fps**: 30
- **voice-over duration**: 301.16 s (exact)
- **outro**: 7 s end card → **total** 308.16 s
- **entry point**: `Main.tsx`
- **timeline**: `timeline.ts` (`FPS`, `AUDIO_DURATION`, `OUTRO_DURATION`, `TOTAL_DURATION`, `sec`/`off`/`rel`, `SCENES`)

## Assets
- Voice: `public/audio/the-trick-that-let-ai-agents-bypass-a-re-voice.wav`
- Music bed: `public/audio/the-trick-that-let-ai-agents-bypass-a-re-bed.mp3` (volume `0.1`)
- Brand mark: `public/brand/ChannelLogo.png` (outro + `Overlay`)
- **No downloaded assets.** There is no `public/resources/yt-video-33/`, so every
  frame is drawn in code. Components that read files off disk (Logo, PhotoPlate,
  QuoteBlock, SourceFrame, VramFormula) are deliberately unused here.

## Scenes (one file per act, in `scenes/`)
- **Act 1 · The breakout** (`Act1Breakout.tsx`, 0–81.23 s): `ColdOpen`, `ReadOnly`,
  `AirtightRule`, `TwoTools`, `TheChain`, `LinkChain`.
- **Act 2 · The trail** (`Act2Trail.tsx`, 81.23–154.94 s): `LeftATrail`, `Schemes`,
  `PixelChannel`, `ArbitraryCode`, `ScreenshotComputer`.
- **Act 3 · Inside Hugging Face** (`Act3Inside.tsx`, 154.94–229.29 s): `GotBusy`,
  `StorageLocker`, `Loot`, `Reconnaissance` (subscribe call, 203.5 s),
  `CleanupTheater`, `ListeningPosts`.
- **Act 4 · Public, and the silence** (`Act4Silence.tsx`, 229.29–301.16 s):
  `PublicWholeTime`, `ThreeResearchers`, `MindsetNotHack`, `Permissions`,
  `TheSilence`, `ReadingIsRunning`.
- **End card** (`Outro.tsx`).

Act boundaries are fixed to the audio's chunk boundaries; scene cuts land on
sentence starts. Scenes take `{ start }` and key beats off `rel(start)`.

## Colour logic (channel palette, see CLAUDE.md rule 6)
- **Neon `#15F2D6`** — the permitted, "innocent" surface: reads, GET, the
  screenshot tool, the surviving data, the reframe payoff.
- **Danger `#FF6B6B`** — the breach and everything downstream of it: escapees,
  executed code, harvested credentials, the compromised evaluation, the erasure.
- **Qwen amber `#FFB23F`** — the neutral third-party plumbing that gets abused
  (httpbun, encoding wrappers) — machinery, not yet the payload.
- **Gray `#A0AAB2`** — inert baseline: the rule as written, the pre-breach state.

The recurring motif is a single equivalence the film builds toward: `READ → RUN`
in Act 1 (`TheChain`) becomes `READ = RUN` in the closer (`ReadingIsRunning`).

## New shared component
- `src/shared/PixelGrid.tsx` — data drawn as the pixels it was smuggled through;
  a bit field a scan line resolves row by row. Used by `Act2Trail.PixelChannel`.

## Video-local components (`components/`)
- `Glyphs.tsx` — `ScreenshotGlyph` (camera/viewfinder, the mShots mark, reused
  across acts) and `LinkGlyph` (a chain link for the 900-link chain).
