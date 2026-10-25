# PHP 8.5.12 Patches Two Critical RCE Bugs — Update Now!

- **Composition id:** `Php8512PatchesTwoCriticalRceBugs`
- **Resolution / fps:** 1920×1080 · 30 fps
- **Voice-over duration:** 381.38 s (`AUDIO_DURATION`), + 7 s end card = `TOTAL_DURATION`
- **Timeline:** `src/php-8-5-12-patches-two-critical-rce-bugs/timeline.ts`
- **Entry:** `src/php-8-5-12-patches-two-critical-rce-bugs/Main.tsx`

## Assets

- Voice: `public/audio/php-8-5-12-patches-two-critical-rce-bugs-voice.wav`
- Music bed: `public/audio/php-8-5-12-patches-two-critical-rce-bugs-bed.mp3` (volume 0.1)
- Logos: `public/resources/yt-video-67/logos/{apache,openai,anthropic,claude}.svg`
  - openai & anthropic are dark marks → rendered on a light plate (`Logo plate` / inline tile).
  - apache (red) & claude (orange) → rendered as-is.

## Acts (fixed audio-chunk boundaries)

1. **0.00–70.00** One request — the hook: a single unauthenticated request breaches the PHP engine on default Apache + mod_php while the app above never runs; teaser of the botched disclosure; the four patched versions.
2. **70.75–137.71** Bug #1 (CVE-2026-109618, OOM corruption) — a structure left half-built when `memory_limit` is hit, then trusted; mod_php vs PHP-FPM, same room.
3. **138.46–209.89** Bug #2 (CVE-2026-109619, use-after-free) — a worker following a dangling pointer into freed memory; both bugs in the hot path; like + subscribe beat.
4. **210.64–301.20** The stall — the 2024 audit (Sovereign Tech Agency → OSTIF → Quarkslab), three costly fixes and no consensus, the same-day August reports, and the AI-assisted report funnel with a person at the gate.
5. **301.95–381.38** The leak — leaked IDs with a wrong CVSS (10.0 vs real 9.2), release pulled a day forward, a deleted exploit video, Chainguard's early images, and the lesson: tools find, people decide.

## Colour logic

Channel palette from CLAUDE.md throughout. `C.neon` for the patched/safe/trusted state and brand accents; `C.danger` for the vulnerability, the breach, the leak and every "it fell apart" beat; `C.gray` for secondary captions. The hook turns a single layer red while the rest of the stack stays neutral — the whole film's colour contract in one frame.

## Video-specific components (`components/`)

- `ServerStack.tsx` — the request-breaches-the-engine hook (reused in Act 2's "before your code runs").
- `VersionBoard.tsx` — the four patched version plates (Act 1 payoff + the close).
- `CrackTimeline.tsx` — the Act 1 disclosure teaser rail with crack markers.
- `MemCeiling.tsx` — the `memory_limit` gauge hitting its ceiling (Act 2).
- `HalfStruct.tsx` — the half-built internal structure, stamped valid, then corrupted (Act 2).
- `TwoDoors.tsx` — mod_php and PHP-FPM as two doors into one RCE room (Act 2).
- `UseAfterFree.tsx` — the worker + dangling pointer into freed memory (Act 3).
