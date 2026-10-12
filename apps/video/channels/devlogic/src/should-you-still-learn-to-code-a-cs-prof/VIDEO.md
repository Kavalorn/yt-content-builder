# Should You Still Learn to Code? A CS Professor's Answer

- **Composition id:** `ShouldYouStillLearnToCodeACsProf`
- **Resolution / fps:** 1920×1080, 30 fps
- **Voice-over:** 369.94 s (`AUDIO_DURATION`), plus a 7 s end card → 376.94 s total
- **Voice:** `public/audio/should-you-still-learn-to-code-a-cs-prof-voice.wav`
- **Music bed:** `public/audio/should-you-still-learn-to-code-a-cs-prof-bed.mp3`, `volume={0.1}`
- **Logos:** `public/resources/yt-video-48/logos/google.svg` (Act 5, `FourFs`, on 340.33 s)
- **Source assets:** `base_assets/yt-video-48/`
- **Timeline:** `timeline.ts` — every scene boundary on a sentence start; act boundaries from the audio chunks (the silence between two acts belongs to the scene that opens the next one)

## Acts

| Act | Span | Scenes | What it carries |
| --- | --- | --- | --- |
| 1 · The question | 0–68.27 s | GhostCode, Professor, NotABan, WhoHeIs, TheQuestion, YesAnd, Threads | Ghost suggestion dismissed with Esc, "you" caret typing; Carson Gross + 2026; ban withdrawn, fingerprint shielded; MSU / HTMX / three sons; the question from three directions, A-students with no offer; YES / AND lockup; five threads forked from AND |
| 2 · What programming is | 68.27–146.54 s | TwoThings, Ladder, Deterministic, Accidental, HowWouldYouTell | Problems + complexity with future ≥ today, YES viable career; the assembly → HLL → English ladder and its skip; compiler vs LLM as repeated runs; essential core shedding vs growing clutter; quote "If you can't read the code, how can you tell?" |
| 3 · Write it yourself | 146.54–214.32 s | ReadingSkill, Apprentice, NotAntiAI, StuckWall, Berkeley, AgentsMd, Subscribe | Reading meter per hand-written line; multiplying brooms and a dead STOP button; code machine vs teaching assistant; toolchain wall + environment quote; Berkeley → Unix → dropout → professor detour; AGENTS.md; subscribe |
| 4 · The and | 214.32–295.23 s | WillChange, SkillBoard, Business, Architecture, BrainRot, HisSplit | Dramatic vs fundamental change; skill gauges with "Too bad."; mirrored struck claims → the real problem; system on hand-built bricks that go hollow; senior, agent timer, endless feed, "Ask me how I know."; four uses vs the API quote |
| 5 · Juniors and the job hunt | 295.23–369.94 s | TwoRunners, BoomBust, Lottery, FourFs, Costco, Answer | Vibe-coding tangle snaps, deliberate runner wins; boom/bust with now in a trough; job-site drum, $0 vs time; four F's chain, Google aside, 100+ company with a dev group under other names; Costco corporate → analyst → programming; YES AND + typing editor, quote to companies |

## Colour logic

- **Neon `#15F2D6`** — the human side: hand-written code, the caret tagged "you", understanding, YES, the deliberate runner, the four F's.
- **Amber (`C.qwen`)** — AI output and AI-first habits: ghost suggestions, generated code, the LLM's varied runs, the brooms, the vibe-coding peer, job sites.
- **Teal `#0F8A83`** — supporting structure: the architecture tiers, value bars, thread numbers.
- **Gray** — the neutral and the declined: the other side's "dramatic" bar, raw coding on the skill board, the toolchain wall, "not required".
- **Danger red** — failure only: the withdrawn ban ring, the dead STOP button, the dropout segment, struck claims, the snapped tangle.

## Video-only components (`components/`)

- `YesAnd.tsx` — `YesAndMark`, the YES / AND lockup; recurs in acts 1, 3, 4, 5 and the end card, with `dimYesAt` / `wakeYesAt` / `dimAndAt` marking which half of the answer the film is in

The AGENTS.md contents in `AgentsMd` and the teaching-assistant hints in `NotAntiAI` are illustrations of the role the narration describes, not text from his file.
