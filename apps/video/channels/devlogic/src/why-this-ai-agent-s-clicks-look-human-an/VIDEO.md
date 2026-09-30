# Why This AI Agent's Clicks Look Human (And Real Ones Don't)

- **Composition id:** `WhyThisAiAgentSClicksLookHumanAn`
- **Resolution / fps:** 1920×1080 · 30 fps
- **Voice-over:** 372.98 s · outro card 7 s · total 379.98 s
- **Timeline:** `timeline.ts` (scene boundaries on sentence starts; act boundaries fixed by the audio chunks)
- **Assets:**
  - `public/audio/why-this-ai-agent-s-clicks-look-human-an-voice.wav` — narration
  - `public/audio/why-this-ai-agent-s-clicks-look-human-an-bed.mp3` — music bed, `volume={0.1}`
  - `public/resources/yt-video-41/logos/javascript.svg` — act 4 `Disguise`, beside "JavaScript disguise" and the detector's "lie found"
  - `public/resources/yt-video-41/logos/openrouter.svg` — act 5 `AnyModel` (beside the name) and `LaunchIt` (the key step)
  - `public/resources/yt-video-41/logos/claude.svg`, `googlegemini.svg` — act 5 `McpServer`, logos above "Claude Code" / "Gemini CLI" in the client row
  - No Firefox, Codex or dots mark exists in the library: Firefox is type, Codex is a terminal icon, dots is `components/DotsMark.tsx`

## Acts

| Act | Span | Scenes | File |
| --- | --- | --- | --- |
| 1 · The note on every click | 0–72.03 | NoteOnClick, IsTrusted, CheapClick, Ghosts, MeetDots, WhereAgentsFail | `scenes/Act1ColdOpen.tsx` |
| 2 · What the website actually sees | 72.03–147.02 | TwoThings, EventStream, Journey, SiteSide, Confessions, Puppet | `scenes/Act2WhatSiteSees.tsx` |
| 3 · How the hands work | 147.02–221.13 | NoFinishedClick, PointerJourney, KeyByKey, BrowserMade, Slower, Subscribe | `scenes/Act3Hands.tsx` |
| 4 · Who it claims to be | 221.13–299.78 | WhoYouClaim, Disguise, Seed, Persistence, NothingToFind | `scenes/Act4Identity.tsx` |
| 5 · The model, the run, the hands | 299.78–372.98 | AnyModel, LaunchIt, StressTest, EveryFailure, McpServer, MeetsTheHands | `scenes/Act5Model.tsx` |
| Outro | 372.98–379.98 | Outro | `scenes/Outro.tsx` |

## Colour logic

- **Neon `#15F2D6`** — trusted: `isTrusted: true`, the human hand, dots, the travelling pointer, typed keys, the consistent fingerprint, clean probes.
- **Danger `#FF6B6B`** — the tells: `isTrusted: false`, the injected script, teleports, pastes, the confessions (webdriver / CDP / globals), conflicting fingerprint fields, the four failures when lit.
- **Teal `#0F8A83`** — the model and structure: the model orb, threads, wires, panel borders.
- **Gray** — the website's point of view and anything idle or not received (prompt, model smarts, the unreached model).
- **Amber `C.qwen` / blue `C.ai` / violet `C.minimax`** — only as "different models" in the swap and leaderboard orbs, and the painted-on JavaScript layer.

## Recurring motifs

- The shop page (`PageSkeleton` + one button) and the tag the browser hangs on a click (`NoteTag`) open act 1 and return in act 3 `BrowserMade`.
- `TELLS` (act 2 `Confessions`) come back row for row in act 4 `NothingToFind` and flip clean.
- The four `FailureTile`s of act 1 `WhereAgentsFail` return in act 5 `EveryFailure`, lit only for the three the flight task can hit.
- "Lisbon" is pasted by the ghost in act 1 and typed key by key in act 3; the flight task in act 5 goes to Lisbon.

## Video-specific components (`components/`)

- `DotsMark.tsx` — the project's name as a drawn wordmark with three lighting dots.
- `NoteTag.tsx` — the note on an event: event name, property name, the one-word slot (empty / flickering options / verdict), origin line.
- `PageSkeleton.tsx` — a generic page as grey placeholder blocks.
- `FailureTile.tsx` — one pre-model failure (load, challenge, login, missed click) with its own mini-visual; `lit` / `dim`.
- `ProbeRow.tsx` — one detector probe and its result; `cleanAt` flips it from found to clean.
- `Head.tsx` — small mono panel header (icon + word).
- `tells.ts` — the three automation tells shared by acts 2 and 4.

## Shared components added for this video

`PointerPath`, `Keystrokes`, `EventLog`, `FingerprintCard` — rows in the CLAUDE.md registry.
