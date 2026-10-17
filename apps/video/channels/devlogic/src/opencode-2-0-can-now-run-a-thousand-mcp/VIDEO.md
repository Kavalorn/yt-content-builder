# OpenCode 2.0 Can Now Run a Thousand MCP Servers at Once

- Composition id: `Opencode20CanNowRunAThousandMcp`
- 1920×1080, 30 fps
- Voice-over: 369.68 s (`AUDIO_DURATION`), plus a 7 s end card → `TOTAL_DURATION` 376.68 s
- Voice: `public/audio/opencode-2-0-can-now-run-a-thousand-mcp-voice.wav`
- Music bed: `public/audio/opencode-2-0-can-now-run-a-thousand-mcp-bed.mp3`, `volume={0.1}`
- Logos: `public/resources/yt-video-55/logos/javascript.svg` (Act 2, on "JavaScript"), `cloudflare.svg` (Act 5, on "Cloudflare")
- Timeline: `src/opencode-2-0-can-now-run-a-thousand-mcp/timeline.ts` — scene boundaries on sentence starts, act boundaries fixed by the audio chunks
- Source: base_assets/yt-video-55

## Acts

| Act | Span | File | Scenes |
| --- | --- | --- | --- |
| 1 · A thousand servers | 0.00–72.01 | `scenes/Act1Thousand.tsx` | OneThousand, ToolManuals, Drowning, UsualAdvice, ByDefault, WriteCode |
| 2 · Code Mode | 72.01–146.12 | `scenes/Act2CodeMode.tsx` | RoundTrip, AsAScript, CodeModePackage, RunsNatively, WhyCode, HarderThanAny |
| 3 · On by default | 146.12–223.02 | `scenes/Act3Default.tsx` | Default, Compose, OwnApi, Housekeeping, Subscribe, ScriptsItself |
| 4 · One server, many clients | 223.02–295.44 | `scenes/Act4Server.tsx` | ClientServer, OneProcess, Reach, Subagents, BackgroundShell |
| 5 · Plugins, SDK, upgrade | 295.44–369.68 | `scenes/Act5Plugins.tsx` | Plugins, HotReload, Library, Upgrade, SumUp |
| End card | 369.68–376.68 | `scenes/Outro.tsx` | Outro |

Video-local pieces: `components/Bits.tsx` — `NodeBox`, `Strike`, `Arrow` (`reverse`), `KeyCap`.

## Colour logic

- Neon `#15F2D6` — Code Mode, OpenCode 2.0, the user's task, the foreground agent: the new way and what matters.
- Amber (`C.qwen`) — the classic setup: tool definitions loaded up front, one-call-at-a-time round trips, the
  "power users only" past, notifications, things still in the works.
- Teal `#0F8A83` — tool results, servers and clients as supporting actors, background lanes.
- Danger red — only what is struck or breaks: the usual advice, heavier engines, 1.x plugins and the old API.

No token or context-size figures are published, so context bloat is drawn as crowding (`ContextPile`), never
as a percentage. Server/tool/function names on screen are illustrative.
