# Dario Amodei Admits Anthropic Sat on Mythos for 4 Months

- **Composition id:** `DarioAmodeiAdmitsAnthropicSatOnMyt` (registered in `src/Root.tsx`)
- **Resolution / fps:** 1920×1080, 30 fps
- **Voice-over:** 363.57 s, then a 7 s end card → 370.57 s total
- **Voice:** `public/audio/dario-amodei-admits-anthropic-sat-on-myt-voice.wav`
- **Music bed:** `public/audio/dario-amodei-admits-anthropic-sat-on-myt-bed.mp3`, `volume={0.1}`
- **Logos:** `public/resources/yt-video-65/logos/` — anthropic, claude, apple, google, linux, microsoft. Anthropic, Apple and Microsoft are dark marks and sit on the `Logo` light plate. Amazon and CrowdStrike have no file and are written as wordmark tiles (`components/Brand.tsx` → `WordTile`).
- **Timeline:** `timeline.ts` — every scene boundary sits on a sentence start of the narration; act boundaries are the recording's chunk boundaries.

## Acts

| # | Span | Scenes | Picture |
| --- | --- | --- | --- |
| 1 | 0.00–70.67 | Ahead, Held, FourMonths, OnRecord, HeadStart, Cyber, RealQuestion | Anthropic far ahead on `LeadRace`, the gate drops; `AccessMap` locks developers / customers / public, partners only; 4 months on a calendar; the reference model sliding into the pack; the X post with both quotes; head start left on the table, "on purpose" stamp; `DualUse` — the same holes to defenders and attackers |
| 2 | 70.67–144.28 | Rollout, Disclosure, Trade, Deluge | Feb → Apr → Jun calendar with in-house / partners / Glasswing partner logos / GA phases; coordinated disclosure mirrored by the Mythos rollout (`FlowChain` ×2); head start handed over; `Deluge` onto mostly secured systems with the "deluge" quote |
| 3 | 144.28–214.20 | Melt, ClockRuns, Closer, Phrasing, Leverage | `LeadRace` melting; ship vs hold calendars; the gap closing behind the gate Feb → Jun with "already gone"; the "likely … significant chunk" quote over a lead bar with a fuzzy boundary; `Lever` — lead lifts the safety bar, then gets shorter |
| 4 | 214.20–289.97 | Defense, NineDecisions, Subscribe, Skeptic, NotClean, Restraint | Calvin's list vs Amodei's nine (`ListCard`); `NumberedTiles` with #3 Mythos lit and the three other named items beside it; `SubscribeCard`; `StringBoard` "hidden scheme" whose strings drop; "could have gone better" quote; `BalanceScale` with neither pan empty |
| 5 | 289.97–363.57 | Pacing, Template, Veto, TwoClocks, Habit, Record | acceleration vs safety curves with "nearing"; the template chain; the June essay and a release toggle the government can flip; exists vs launch-date pins; lab vs API lanes with the 4-month band; the "in the lab since: ?" card; principle or positioning, "on the record", and the lead with a part spent by choice |
| — | 363.57–370.57 | Outro | `EndCard` |

Acts 2–5 open on a `ChapterCard` (02 The timeline, 03 The cost, 04 The defense, 05 Pacing).

## Colour logic

- **Neon `#15F2D6`** — Anthropic's lead and Mythos itself: the leader on every `LeadRace`, the lever arm, the lit #3 tile, the defenders' side of `DualUse`.
- **Teal `#0F8A83`** — defenders and safeguards: partners, secured systems, "stronger cyber safeguards", the "also on the list" cards.
- **Grey `#A0AAB2`** — rivals, the pack, and everyone waiting outside.
- **Danger red** — attackers, the incoming deluge, the critic's list, the "hidden scheme" strings.
- **Amber (`C.qwen`)** — what was spent: the hatched part of the lead, "worth?", "on purpose", "neither pan is empty". Used only for cost.

## Video-only components

- `components/Brand.tsx` — `AnthropicMark`, `ClaudeMark`, `WordTile`, `Lit` (timed highlight inside a quote), `Stamp`.
- `components/ListCard.tsx` — a person's published list with the wording withheld: author, list title, placeholder rows, optional "agreed" checks.
