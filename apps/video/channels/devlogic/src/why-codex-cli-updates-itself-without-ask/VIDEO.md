# Why Codex CLI Updates Itself Without Asking You

- **Composition id:** `WhyCodexCliUpdatesItselfWithoutAsk`
- **Resolution / fps:** 1920×1080 · 30 fps
- **Voice-over:** 59.36 s (`AUDIO_DURATION`) + 7 s end card (`OUTRO_DURATION`) = 66.36 s
- **Voice:** `public/audio/why-codex-cli-updates-itself-without-ask-voice.wav`
- **Music bed:** `public/audio/why-codex-cli-updates-itself-without-ask-bed.mp3` at `volume={0.1}`
- **Downloaded assets:** none. Everything is drawn in code; the only file read off disk is
  `public/brand/ChannelLogo.png` (Overlay and the end card).
- **Timeline:** `timeline.ts` — every scene boundary on a sentence start; the whole film is one audio chunk, so one act.
- **Scenes:** `scenes/Act1Updater.tsx`, `scenes/Outro.tsx`.
- **Shared components added for this film:** `ProcessList`, `PollSchedule`, `GraceDrain`, `CopyDrift`.

## Acts

| Act | Span | Scenes | Spine |
| --- | --- | --- | --- |
| 1 · The updater nobody asked for | 0.00–59.36 | WindowsClosed, SilentDaemon, UpdateLoop, KilledTurn, Subscribe, OwnCopy, OfficialRecord, OneFlag | Four Codex windows close, clock jumps +1 h, one neon “update check” left in the dark → `0.157.0` chip, a session spawns the daemon card, the window leaves only its outline, uptime races past a day, “ends on stop · reboot” → `ProcessList` gains the `pid-update-loop` row, `PollSchedule` +5 min then hourly, the run that finds a release lights check → download → restart and the daemon row restarts → `GraceDrain`: turn running, 60 s drain in 3 s, SIGKILL, plus a dashed “Restart Codex now?” dialog stamped “never shown” → `SubscribeCard` → `CopyDrift`: npm install vs `~/.codex/packages/app-server-daemon/releases/<v>/`, byte-identical, 374 MB, the copy moves on (`≠`) → release notes as grey bars with the one quoted line + “config reference: 0 entries”, then `daemon stop` and a process table where the updater is still running 70 s later → `daemon_auto_start` ON with its three effects, then flag off / daemon stop / `kill <pid>` |
| End card | 59.36–66.36 | Outro | Channel mark, title, `daemon_auto_start` OFF, Subscribe |

## Colour logic

- **Neon `#15F2D6`** — things that are alive in the background: the daemon, the updater, the update check in the hook, running rows in the process table; then the fix steps and their checks.
- **Dark teal `#0F8A83`** — structure: spawn wire, copy arrow, unlit schedule pins, log bullets.
- **Amber (`C.qwen`)** — the update itself: the release found, download, restart, the drain window, the copy that drifted, the “0 entries” count.
- **Red (`C.danger`)** — harm only: SIGKILL and the unfinished work, “never shown”, killed turns, `daemon_auto_start` while it is ON.
- **Gray** — what is gone or stopped: closed windows, the stopped daemon row, the confirmation dialog that does not exist.

## Facts on screen

- Codex CLI 0.157.0 made the daemon automatic. Processes: `codex app-server --managed-daemon`, `codex app-server daemon pid-update-loop`.
- First update check 5 min after start, then hourly; active turns get a 60 s drain, then SIGKILL.
- Daemon copy at `~/.codex/packages/app-server-daemon/releases/<version>/`, ~374 MB (reporter's WSL2 npm install), byte-identical to npm's.
- After `codex app-server daemon stop` the updater was still alive 70 s later.
- Release-note line quoted verbatim; config reference had 0 `daemon_auto_start` entries (Oct 12, 2026).
- Fix: `daemon_auto_start = false` in config.toml (or `codex features disable daemon_auto_start`), `codex app-server daemon stop`, kill the update loop.
- PIDs, task names, window titles and `0.158.0` (the drifted copy) are illustrative.
