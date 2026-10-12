# Pi 1.0: What's Actually New in the Minimal Agent Harness

- **Composition id:** `Pi10WhatSActuallyNewInTheMinima`
- **Resolution / fps:** 1920×1080 · 30 fps
- **Voice-over:** 359.50 s (`AUDIO_DURATION`) + 7 s end card (`OUTRO_DURATION`) = 366.50 s
- **Voice:** `public/audio/pi-1-0-what-s-actually-new-in-the-minima-voice.wav`
- **Music bed:** `public/audio/pi-1-0-what-s-actually-new-in-the-minima-bed.mp3` at `volume={0.1}`
- **Logos:** `public/resources/yt-video-44/logos/anthropic.svg` (dark mark — always on `plate`), `claude.svg`.
  On screen with the cache-warming row in Act 1 (54.5 s) and through the whole `PromptCache` scene (218.8 s →).
- **Timeline:** `timeline.ts` — every scene boundary on a sentence start, act boundaries on the audio chunks.
- **Video-specific component:** `components/FeatureLog.tsx` — the Pi 1.0 changelog as the film's scoreboard
  (`FEATURES`, and `WALL_KEEP` for where the seven sit on the idea wall).

## Acts

| Act | Span | Scenes | Spine |
| --- | --- | --- | --- |
| 1 · Seven stuck to the wall | 0.00–69.23 | Hook, TheWall, MeetPi, ItWaits, TheFilter, TheList | Session field → `1.0` + the release-notes line that is an admission → `IdeaWall` (7 stick, the rest fall) → Pi / Earendil / minimal → bolt-on stack vs a core that waits → filtered changelog → `FeatureLog` lit per sentence, the misfit goes to its own box → chapter rail |
| 2 · What Pi was, and why it waits | 69.23–143.74 | AlreadyWas, Trust, DeadWeight, TheScale, StillPi | Three role cards + “supermalleable” → `1.0 = trust`, feedback hardening the core → hype weeks, one chip sinks into the core as dead weight → wait/prove/weigh + `BalanceScale` → pile struck, seven toggles on, capability up / simplicity flat |
| 3 · MCP through Codemode, tools on demand | 143.74–218.21 | HeldOff, CodeMode, BeyondText, Deferred, SideBySide, Subscribe | MCP badge on every tool but Pi → `BranchFork` to Codemode → `RoundTrips` batched vs sequential → code sketch calling an image model, virtual model in `/model` → `ContextBudget` up front vs deferred → MCP + deferred, context tax grows then shrinks → `SubscribeCard` |
| 4 · Cache, live instructions, the TUI | 218.21–289.74 | PromptCache, GoesCold, Resend, MidConversation, NewTui, SevenTested | Anthropic + Claude marks, cacheable prefix, 1× vs 0.1× input price → `CacheTTL` with keep-alive → `ResendLadder` → `Transcript` with a system row at turn 4 → `AgentTui` theme + full-screen → seven checks, then the one kept out |
| 5 · Pi Durable and the word no | 289.74–359.50 | Mismatch, DidntCram, PiDurable, GetIt, TheLesson | Wishes straddling Pi's outline → surfaces + long-running bar → fork: cram vs separate package, name reveal → builders and users steer one intelligence, Pi stays lean while Durable stretches → install / npm / MIT → wall reprise, two homes, `❯ no` |
| End card | 359.50–366.50 | Outro | Channel mark, the seven chips + Pi Durable, Subscribe |

## Colour logic

- **Neon `#15F2D6`** — Pi and everything that made it in: lit changelog rows, kept wall cards, cache hits, the conversation in the context bar.
- **Dark teal `#0F8A83`** — structure: dividers, lifelines, tool results, keep-alive pings.
- **Amber (`C.qwen`)** — cost and clutter: bolted-on features, tool descriptions eating context, “full price” cache misses, the complexity pan, wishes that do not fit Pi's shape.
- **Gray** — what was tried and dropped: fallen wall cards, faded hype, the obvious route not taken.
- **Violet (`C.minimax`)** — Pi Durable only, from the first “separate product” box in Act 1 to the end card; it never appears on anything that is inside Pi.
- **Red (`C.danger`)** — strike-throughs only (“feature”, the pile, “fixed at start”, “cram it into Pi”).
