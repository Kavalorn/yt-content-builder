# yt-content-builder

> [!NOTE]
> **Status: Archived.** This project has completed its goal as a proof-of-concept and is no longer actively maintained. The source code remains publicly available as-is for reference and exploration.

Local monorepo orchestrator built as an engineering proof-of-concept to evaluate the feasibility, reliability, and operational limits of end-to-end YouTube video automation—from three inputs (title, description, target duration) to published output.

Beyond core media synthesis and rendering, the system covers the full operational loop required to run a channel autonomously: niche outlier detection, pre-video news and topic-interest tracking, multi-channel quota management, Studio A/B test tracking, monetization/caption workflows, and post-publish analytics. The pipeline was developed, stress-tested, and iterated in production on [@DevLogic-3.14](https://www.youtube.com/@DevLogic-3.14).

## Monorepo Architecture

| Package / App | Role | Interface |
| --- | --- | --- |
| `apps/api` | NestJS backend: pipeline, queue, SQLite DB, REST API, SSE stream | HTTP `127.0.0.1:4320` |
| `apps/web` | Next.js (App Router) UI; proxies `/api/*` to `apps/api` | HTTP `0.0.0.0:4321` (LAN & YouTube OAuth callback) |
| `apps/video` | Single Remotion project for all channels; per-channel dirs in `channels/<channel>` (`channels/devlogic` default) | `npx remotion` from app root |
| `apps/tts` | Qwen3-TTS voice synthesis and word/sentence alignment | HTTP `:4331` |
| `apps/music` | ACE-Step 1.5 backing track generation and extension | HTTP `:4332` |
| `apps/enhance` | Voice enhancement sandbox (UniPASE and future models) | HTTP `:4333` |
| `apps/gemini-extension` | Chrome extension: opens Gemini tab with thumbnail prompt and style refs | `postMessage` from UI |
| `packages/pyservice` | Shared Python HTTP/NDJSON service framework | Internal library |
| `packages/contracts` | Shared API types, step definitions, `SpeechPairs`, thumb templates, model eligibility | Internal package |

## Setup & Running

**Requirements:** Windows, NVIDIA GPU (driver ≥ 570), `git`, `Bun`, `Node.js` (with `npm`), `uv`, and `ffmpeg` in `PATH`.

```bat
git clone --recursive <repo> yt-content-builder
cd yt-content-builder
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
start.bat        # http://localhost:4321
```

* `scripts\setup.ps1` is idempotent: pulls the ACE-Step submodule, installs JS deps (`bun` for `api`/`web`, `npm ci` for `apps/video` as required by `npx remotion`), creates Python environments via `uv sync --frozen`, and downloads model weights. Flags: `-SkipWeights`, `-Only <app>`.
* `start.bat` builds modified packages, starts `apps/api`, waits until ready, then launches `apps/web`. `Ctrl+C` terminates all processes, including Python services and Remotion Studio.
* `bun run dev` runs in watch mode (restarting `api` aborts any active job).

### Data Storage & Backups

Git tracks code only; runtime data and weights live outside git via `config.json`:

* `services.<app>.data`: service outputs, caches, and reference voices (`apps/tts/voices/` copied on startup if missing).
* Model weights: `$env:HF_HOME` (Qwen3-TTS) and `<music data>/checkpoints` (ACE-Step; `ACESTEP_CHECKPOINTS_DIR` is set before importing `torch` to spare `C:`).
* Channel artifacts: gitignored inside `apps/video/channels/<channel>/` (`base_assets/`, `public/audio|resources|thumb/`, `out/`).
* Database: `yt-content-builder.sqlite` next to `config.json` (jobs, logs, trends, news, OAuth tokens).
* Backups: `bun run backup` creates a consistent live snapshot via `VACUUM INTO` in `backups/` (retains last 10; also runs automatically before schema migrations).

## Production Pipeline

A 20-minute video takes **3.5–5.5 hours** (TTS runs \~4× slower than real time; Remotion renders at \~10.6 fps with `concurrency 8` on 16 cores). Jobs persist in SQLite, and every step checks for final on-disk artifacts before executing so interrupted runs resume without redoing completed work.

| \# | Step | Execution | \~20 min Video |
| --- | --- | --- | --- |
| 1 | Script (research → draft → fact-check → scene notes) | LLM agent in `apps/video/channels/<channel>` | 10–20 min |
| 2 | Voiceover + word/sentence timings | `apps/tts` | \~80 min |
| 3 | Backing music | `apps/music` or existing library track | 0 or \~9 min |
| 4 | Asset staging | `fs` + `ffmpeg` | < 1 min |
| 5 | Remotion scenes | LLM agent chain | 60–120 min |
| 6 | Video render | `npx remotion render` | \~60 min |
| 7 | Thumbnail | OpenRouter image model via template (optional LLM text QC in `auto`) | Minutes |
| 8 | Publish | YouTube Data API v3 | 1–5 min |

* **Step modes:** Toggleable per step between `auto` and `confirm` (defaults to `confirm` on script, music, scenes, and thumbnail).
* **Per-step abort:** Kills the entire process tree (`taskkill /T` to prevent orphaned CUDA workers or Node children) and leaves the step restartable.

### Step Mechanics

* **Script, Research Docs & Manual Mode:**
  * Delimited by `---` lines: **1 block = 1 TTS chunk = 1 video act** (target 1,000–2,800 chars; >3,150 chars splits mid-block). Duration is estimated at **17.5 chars/sec** and verified via `tts /plan` (>10% error triggers up to 2 LLM rewrites).
  * **Research document input:** Accepts `.docx`, `.pdf`, `.md`, `.txt` (`POST /api/documents/text`; custom `zlib` XML parser for `.docx` preserving headings/numbering/tables/links/footnotes, `unpdf` for PDF; capped at 400k chars). Written to `base_assets/yt-video-<N>/research.md` as source material.
  * **Scene notes:** Script generation simultaneously writes `base_assets/yt-video-<N>/scene-notes.md` (per-block visual ideas, exact metrics, products/people, quotes) passed to the Scenes step.
  * `manual` mode skips the LLM, writes user text to `script-en.md`, and measures it via `tts /plan`. On-disk edits take precedence over form input. Scripts can be edited in the UI while paused (`PUT /api/jobs/:id/script`; `409` once TTS starts).
* **Reference Fetching & Headless Browser:**
  * Reference URLs are pre-fetched by the server into `base_assets/yt-video-<N>/sources/` (GitHub READMEs, HN/Lobsters posts, arXiv abstracts instead of PDFs, YouTube metadata via oEmbed).
  * JS-rendered shells (<200 chars) fall back to headless Chrome/Edge (`YCB_BROWSER`; disabled in tests via `YCB_NO_BROWSER=1`) over raw DevTools WebSocket with SSRF protection (blocks local/private IPs across all requests/iframes/redirects), no popups/media/fonts, temp profile, max 2 concurrent tabs, and 1-minute idle shutdown.
* **Title Ideas & Scoring (`POST /api/titles/ideas`, `POST /api/titles/check`):**
  * Generates 10 English title hooks (40–70 chars; non-Latin filtered out) plus 1–3 sentence video angles (in the brief's language) from research docs, references, manual scripts, or working titles, grounded in channel niche and recent outliers.
  * **Title Check:** Scores the current title + angle (1–10) on whether the provided material supports a full script delivering the exact promise, returning `VERDICT`, `HAS`, `MISSING`, and `FIX`.
* **TTS (`apps/tts`):**
  * Resumes per chunk; retries only `voice_drift`, `silence`, `clipping`, or >±25% duration mismatch (borderline `pitch` warnings are accepted).
* **Music (`apps/music`):**
  * Native max is 480s on 8 GB VRAM; longer tracks use `extend_to()` with sliding-window `repaint`, outro trimming (`_trim_tail_outro`), middle-section prompting, silence rejection (≤2s gaps, max 3 retries), and end fade-out.
  * Track extension regenerates from scratch using the original recipe (prompt, BPM, key, seed) to avoid audible seams and groups variants via `extended_from` sidecars.
* **Remotion Scenes & Preview:**
  * **Token/cost controls:** Pre-parsed `.toon` sentence-timing table in prompt; auto-extracted `src/shared/` signature reference; server-side still capture (1 per act + outro; any failed still fails the step); `Edit` tool enforcement; toolset trimmed to 9 (`--disallowedTools` + `--strict-mcp-config`); slimmed `CLAUDE.md` (per-video notes in `src/<slug>/VIDEO.md`).
  * **Crash & failure recovery:** Broken TypeScript/lint or missing `<Composition id="…">` registration in `Root.tsx` triggers up to 2 automated repair attempts. Failed renders offer a one-click "Fix" button that feeds stripped log errors into a repair prompt. Rate limits pause without consuming repair attempts.
  * **In-browser preview:** Launches Remotion Studio in an iframe (auto-stops before rendering). Long videos set `showInTimeline={false}` on `<Sequence>` to avoid Studio's O(n) timeline frame-drop bottleneck.
  * **Targeted edits:** Natural-language fix requests patch only the specified issue, re-run lint and stills, and pause on stills for review.
* **Thumbnails (OpenRouter Templates, Manual & Gemini):**
  * Generated via **OpenRouter image models** using reusable **templates** (`/thumbs`; stored in `thumb.templates`, per-channel defaults in `thumb.defaultTemplates`). Templates define model, prompt with variables (`{{scenario}}`, `{{hook}}`, `{{title}}`, `{{description}}`), `input_references` (from `thumb-refs/`), size, params, and batch count (max 8/run). Prompts go directly to the image model without LLM rewriting; outputs are center-cropped/fitted to 1280×720 (`thumb.png` + `thumb.jpg`).
  * **`auto` mode:** Picks the first frame by default. Enabling "Claude checks text" runs visual spelling/legibility (168 px) QC against quoted strings in the template prompt (up to `thumb.rounds`, default 3), falling back to `awaiting_input` if all rounds fail.
  * **`manual` mode / upload:** Accepts uploaded images or `upload.png` on disk without calling any model.
  * **Gemini Chat (`apps/gemini-extension`):** Unpacked Chrome extension that opens `gemini.google.com/app`, selects Argon + high reasoning, attaches selected `thumb-refs/`, and pastes `GEMINI_PROMPT` with `{{title}}`/`{{scenario}}`.

## Asset Library (`/library`)

Manages reusable asset sets in `library/` (`set.json` configures target steps, instructions, and trigger mode: always or on mention).

* **Server-side matching:** Matches filenames/aliases/SVG `<title>` against video title, description, and script (normalized spacing/punctuation; single-word capitalized case sensitivity).
* **Scenes:** Copies matched assets to `public/resources/<video>/<set>/` and injects `staticFile()` paths, mention timestamps, and dark-SVG contrast warnings into the prompt.
* **Thumbnails:** Appends matched assets as `input_references` (SVGs rasterized via headless browser and cached in `.raster/`).
* **Memes (`library/memes`):** 64 imgflip templates with tags/categories for UI filtering (disabled for auto-injection) plus Claude-assisted meme search/download.

## Publishing, Multi-Channel & Quota

* **Upload safety:** Step 8 always pauses for explicit one-time confirmation (cleared before the first byte). Defaults to `private`; scheduled releases upload private with `publishAt`. Card title syncs to `jobs.title`. Uses 8 MB resumable chunks; thumbnails and captions upload in separate requests.
* **Description & Hook Variants:** Generates 3 title ideas, description, tags, and 5 first-line hook variants (plus `rehook` with custom refinement instructions, tracking up to 40 seen hooks to prevent repeats).
* **Monetization:** YouTube Data API cannot enable monetization. Channels with `monetize` enabled receive a post-upload Studio link (`studio.youtube.com/video/<id>/monetization`) and block job closure (`409`) until the user explicitly marks monetization enabled or skipped.
* **Subtitles (`.srt`):** Scripts use inline speech pairs (`{GPT-5.5|G P T five point five}`, parsed by `SpeechPairs` in `packages/contracts`): TTS reads the right side, `.srt` uses the left. Aligned deterministically against `.toon` word timings (requires ≥80% match; max 2 lines × 42 chars) and uploaded via `captions.insert` (400 quota units, requires `youtube.force-ssl`).
* **YouTube Studio A/B Testing:** No YouTube API exists. The UI manages A/B/C thumbnail+title variants (`ab-<video>-a|b|c.jpg`), uploads A, tracks test start, and polls hourly after 2 weeks to record which variant remained using normalized title matching and a 256-bit perceptual hash (17×16 grayscale; match if distance ≤0.12 and margin ≥0.05).
* **OAuth & Multi-Channel:**
  * Store client JSON at `.secrets/youtube-client.json` (or `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET`). Redirect URI: `http://localhost:4321/api/youtube/callback`.
  * Enable **YouTube Data API v3**, **YouTube Analytics API**, and **YouTube Reporting API**. Set OAuth consent screen to **In production** (Testing revokes refresh tokens every 7 days).
  * Scopes: `youtube.upload`, `youtube.readonly`, `youtube`, `youtube.force-ssl`, `yt-analytics.readonly`, `yt-analytics-monetary.readonly`, `openid email`.
  * **Per-channel isolation:** Connecting a channel auto-scaffolds `apps/video/channels/<name>` from `apps/api/templates/video-channel` (own `src/`, `public/`, `base_assets/`, `out/`, `CLAUDE.md`, `tsconfig.json`, `.claude/skills`, scoped Tailwind `@import "tailwindcss" source(".");`). Remotion runs from `apps/video` with channel entrypoints; linting runs per channel (`npx eslint src && npx tsc`). Each channel also isolates language/category/privacy, music style, niche, contact email, optional dedicated GCP project (`.secrets/youtube-clients/`), competitors, news, and topics. Video numbering (`yt-video-N`) is global.
* **Quota Tracking:** 10,000 units/day per GCP project; a full publish costs **2,050 units** (1,600 upload + 50 thumb + 400 captions = **4 uploads/day**), resetting at midnight Pacific Time (DST-aware). Tracked locally in `youtube_quota` and overridden on Google `quotaExceeded`.

## Channel Analytics (`/analytics`)

Combines four data sources (stored in `analytics_*` tables; refreshed every 12h; dates in Pacific Time):

* **Data API counters:** Live views/likes/subscribers snapshotted every `analytics.sweepHours` (6h, 3 quota units/sweep).
* **YouTube Analytics API:** Watch time, retention curves, traffic sources, audience demographics, and per-video gained/lost subscribers (full history, 2–3 day lag, separate quota).
* **YouTube Reporting API:** Impressions and CTR (2-day initial delay, 30-day backfill, 60-day retention).
* **Revenue (`analytics_revenue_days`):** Estimated revenue, RPM, and CPM via `yt-analytics-monetary.readonly` for YPP channels (re-fetches last 45 days for Google adjustments).
* Includes global period selector (7d / 28d / 90d / 1y / all), period-over-period comparisons, sortable video tables, and per-video detail views (`/analytics/<id>`) benchmarked against the previous 10 uploads.

## Niche Trends, News & Topic Interest (`/trends`)

Three-tab workspace scoped per channel (shared underlying channel cards, news items, and interest series):

* **Videos Tab (Outliers):**
  * Baseline is channel median views across mature videos (≥`matureDays`, default 21d; min 5 videos).
  * Metrics: **outlier multiplier** (`views / median`), **velocity** (`views/hr` across sweeps), **acceleration** (`velocity / lifetime average`), and **heat** (multiplier with 7-day half-life decay).
  * Sweeps cost **2 quota units/channel** (`playlistItems.list` + batched `videos.list`), run every `trends.sweepHours` (12h), and abort if <1,600 units would remain.
  * Channel discovery (`/trends/sources`) parses YouTube search `ytInitialData` (0 units) + 1 `channels.list` call (1 unit per 50 channels), with opt-in fallback to `search.list` (100 units).
* **Articles Tab ("Ahead of Video"):**
  * Aggregates **Hacker News** (Algolia), **Techmeme** RSS, **Lobsters** JSON, **GitHub Search** (4 rolling windows scored by stars/day; off by default), and custom RSS/Atom feeds hourly (`news.sweepHours`, 0 YouTube quota). Scores are normalized against each source's median; rare-word matching (<5% corpus frequency) flags topics already covered by tracked channels.
  * **HN Time-Series Collector (`news.hnMinutes`, default 2m):** Tracks all stories <6h (Algolia), top-30 rank (`/topstories`), 6–50h stories with ≥3 pts, 48h outcomes, and author karma (`hn_items`, `hn_samples`, `hn_ticks`). Renders quadratic-time sparklines in the compact table.
  * **On-demand summaries & channel fit (0–10):** Server fetches content (Techmeme cluster fallback, GitHub README API, HN/Lobsters thread fallback, arXiv abstract, headless browser) and runs a tool-less (`--tools ""`), thinking-disabled LLM call. Cached globally (`news_summaries`) with per-channel fit scores (`news_fits`); max 2 concurrent calls.
* **Interest Tab (Open-Source Google Trends):**
  * Tracks absolute weekly demand via **Wikipedia Pageviews API** (human views) and **Hacker News** (Algolia title points; max 150 requests/series).
  * Flags topics growing ≥+50% vs. prior 4-week average (min 300 views or 30 pts), scales partial weeks (≥4/7 days) proportionally, backfills 2 years on add, refreshes every 12h, and displays growth badges directly on matching videos in the Videos tab.

## Media Sandboxes (`/thumbs`, `/music`, `/voice`)

* **Thumbnails (`/thumbs`):** OpenRouter image model catalog (aggregates real per-frame/megapixel/token pricing from endpoints), template editor, favorites, center-crop sizing, `input_references`, 168 px mobile feed preview, style refs, and A/B test history.
* **Music (`/music`):** Genre-preset generation, shared track library, auto-pick pool, and track extension.
* **Voice (`/voice`):** OpenRouter speech model sandbox (`/api/v1/audio/speech`) with voice cloning via local `anchor.wav`, provider-specific style options, chunked synthesis (`<--->`), QC (`PartCheck`), −23 LUFS normalization, and automatic sentence-level splitting on 60s provider timeouts (e.g., Fish Audio S2.1 Free).

## Model Providers & Assistant Runtime

Models are configurable independently per task (script, scenes, thumbnail, publish/titles) with reusable presets (`assistant.presets` / DB).

* **Claude CLI (Subscription):** Dynamic model catalog discovered via CLI `initialize` handshake and binary registry scan (every 6h); auto-runs `claude update` when idle. Non-subscription models (`credits`) require explicit confirmation.
* **`pi` Runtime (`@earendil-works/pi-agent-core` + `pi-coding-agent`):** Supports OpenRouter and Groq (380+ models) with workspace-sandboxed tools (`read`, `write`, `edit`, `bash`, `grep`, `find`, `ls`) plus custom `WebFetch`. Ignores `~/.pi` extensions, adapts prompt tool dialects, injects `CLAUDE.md`, and logs Claude-compatible JSONL (`logs/pi-sessions/<id>.jsonl`).
* **Safety & Billing Guards:** Server enforces capability requirements (tools/vision) and requires confirmation for paid models. Provider keys live in `.secrets/providers.json` (or `OPENROUTER_API_KEY` / `GROQ_API_KEY`), are verified on save, and are never returned unmasked.
* **Retries (`assistant.retry`):** Exponential backoff (`baseDelayMs` → `maxAgentDelayMs`) for transient errors (`429`, `overloaded`, network drops), capped flat retry (`sharedPoolDelayMs`, default 30s) for OpenRouter `upstream_provider_shared_pool`, immediate abort on quota/billing errors, and `LimitError` fallback after `maxStallMs` (10m) of continuous stall for auto-resume.
* **Session Management:** Resumes sessions only below `maxPrefixTokens` to avoid oversized cache writes; research and planning calls run in isolated sessions.

## Python Services (`packages/pyservice`)

`apps/tts` and `apps/music` (plus `apps/enhance`) run as long-lived HTTP services auto-managed by `apps/api`:

* Endpoints: `POST /run/<op>` (streams `application/x-ndjson` events: `log`, `progress`, `artifact`, `result`, `error`, `line`), `GET /health`, `POST /unload`, `POST /cancel`.
* Lazy model loading with `idleUnloadSec` auto-unload.
* **Single-GPU mutex:** Unloads competing Python services before starting a task; TTS unloads itself before `wav2vec2` alignment.
* Client disconnect cancels at the next chunk/diffusion boundary; hung processes are force-killed after 15s.

## Codebase Structure & Quality Checks

### Backend (`apps/api/src/`)

Modular monolith with `platform/` (shared config, DB, process/ffmpeg/file/HTTP utilities) and 7 bounded contexts: `production`, `media`, `assistant`, `library`, `publishing`, `research`, and `settings`. Each context strictly follows 4 internal layers (`domain/`, `application/`, `infrastructure/`, `interface/http/`) plus `public-api.ts`.

* **Linted boundary rules (7):** Cross-context imports via `public-api.ts` only; pure `domain/` (no Nest, Drizzle, `node:fs`, `platform/`, or `@earendil-works/*`); `platform/` never imports contexts; all context files reside in the 4 layers; FSD imports strictly downward (`views` → `widgets` → `features` → `entities` → `shared`); Next.js `app/` pages importing FSD require `"use client"`.
* **Runtime plumbing:** Process-wide singletons (queue, SSE map, limit watcher, Studio handle) live in `globalThis` via `src/singleton.ts` to survive `bun --hot`. Drizzle manages schema migrations. Server logs rotate daily in `logs/api-YYYYMMDD.log` (14-day retention).
* **SSE streaming:** Server pings every 25s; client reconnects after 60s silence with `?after=<id>`. Full history transfers as a single `backlog` frame.

### Frontend (`apps/web/`)

Next.js App Router (`ssr: false` on views) using Feature-Sliced Design (`src/views/` instead of `pages/`):

* **State:** TanStack Query (server state), URL routing (pinned router version `1.169.2` due to a Bun dev circular-import bug in `1.170+`), Zustand (creation form draft + 4,000-line SSE log), local `useState` for ephemeral UI state.
* **Proxying & Media:** `next.config.ts` rewrites `/api/*` with compression disabled and no proxy timeout. Scene stills are served downscaled via `/api/file?...&w=420` (ffmpeg temp cache) with immutable/ETag caching.

### Verification Commands

```bat
bun run check        # typecheck + lint + test (pre-commit hook)
bun run typecheck    # TypeScript check across workspaces
bun run lint         # 7 architecture/boundary rules
bun run test         # domain rules & API contracts on temp DB (frozen clock)
bun run contract     # live server snapshot check (start API with YCB_NO_WORKERS=1)
bun run backup       # live SQLite backup via VACUUM INTO
```

## Known Limitations

* **No authentication:** `apps/web` binds to `0.0.0.0:4321` and proxies `/api` to `127.0.0.1:4320`, allowing any LAN client to trigger pipelines, publish videos, or overwrite API keys (keys cannot be read back). Omit `-H 0.0.0.0` on untrusted networks.
* **`pi` model catalog** is bundled with the package and updates only via `bun update`.
* **Free models** are untested end-to-end on the Remotion scenes step.
* **Channel isolation:** Enforced via `cwd` and `CLAUDE.md` rules; `bypassPermissions` does not restrict filesystem access at the OS level.
* **Global channel linting:** `eslint` scans all of a channel's `src/` and may modify unrelated files.
* **Prompt bleed & cold starts:** Script generation sees existing videos in the channel folder and may repeat phrasing. The first video in a new channel folder is slower and costlier because shared components and styles are built from scratch.
* **Unparsed docs:** `.docx` files in `apps/video/channels/devlogic/additional_instructions/` are not extracted.
* **YouTube API limits:** 10,000 units/day per GCP project (\~4 full publishes with captions); OAuth tokens in Testing mode expire after 7 days.
* **Trends, News & Interest caveats:** Trends monitor only manually added channels; free channel search depends on YouTube's `ytInitialData` HTML structure; Reddit is unsupported (403 without OAuth); velocity requires ≥2 sweeps; rare-word matching is noisy on small corpora; title matching does not merge synonyms/languages; news provides lead time for roughly half of topics; Wikipedia pageviews reset on article renames.
* **Shared queue:** Uploads share the single-slot job queue with GPU tasks.
