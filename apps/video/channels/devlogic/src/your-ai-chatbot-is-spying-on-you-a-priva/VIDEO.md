# Your AI Chatbot Is Spying on You: A Privacy Breakdown

| | |
| --- | --- |
| Composition | `YourAiChatbotIsSpyingOnYouAPriva` (registered in `src/Root.tsx`) |
| Resolution / fps | 1920×1080 · 30 fps |
| Voice-over | 386.40 s + 7 s end card = 393.40 s (11 802 frames) |
| Voice | `public/audio/your-ai-chatbot-is-spying-on-you-a-priva-voice.wav` |
| Music bed | `public/audio/your-ai-chatbot-is-spying-on-you-a-priva-bed.mp3`, `volume={0.1}` |
| Timeline | `src/your-ai-chatbot-is-spying-on-you-a-priva/timeline.ts` (scene boundaries on sentence starts) |
| Source assets | `base_assets/yt-video-38/` |
| Library files | `public/resources/yt-video-38/logos/` — meta, x, google, claude, deepseek, githubcopilot, googlegemini, mistralai, perplexity, reddit, openai (`.svg`) |

## Acts

| # | Span | File | Scenes |
| --- | --- | --- | --- |
| 1 | 0.00–76.67 | `scenes/Act1ColdOpen.tsx` | ChatTitle · RealTitle · SevenTrackers · PublicLink · NineOfNine · TrapLinks |
| 2 | 76.67–160.46 | `scenes/Act2TheStudy.tsx` | TheStudy · NineApps · Domains · WhatTheySee · LeakedPieces · TitlesAndIds |
| 3 | 160.46–237.19 | `scenes/Act3Identity.tsx` | ClueToProfile · HashedEmail · AdvertisingId · ServerSide · ClaudeRelay · Subscribe |
| 4 | 237.19–311.04 | `scenes/Act4RejectAll.tsx` | RejectAll · SometimesHelps · NoWayOut · ShareButton · TrapsReturn · WhoReads |
| 5 | 311.04–386.40 | `scenes/Act5Aftermath.tsx` | Reported · StillPublic · Caveat · WhatToDo · ProviderFix · Audience |
| — | 386.40–393.40 | `scenes/Outro.tsx` | Outro |

## Colour logic

- **Neon** is the user's side: your chat, your title, your controls (reset, reject, unshare),
  the protections that work.
- **Danger red** is everything that leaves: trackers, receivers, leaked pieces, trap-link hits,
  permanent identifiers. A card turns red the moment it holds something of yours.
- **Grey / dashed** is the unknown or the unnamed: trackers the narration does not name,
  "a guess", "used for ads" (not proven), the xAI reply that never came.
- Two running examples carry the film: the Parkinson's title (`PARKINSON_TITLE`, act 1) and
  the mortgage title (`MORTGAGE_TITLE`, act 2); later acts reuse them instead of inventing more.

## Video-specific components (`components/`)

- `Brand.tsx` — `BRANDS` map, `Mark` (logo, plated logo or monogram tile), `BrandTile`
  (mark above name), `BrandInline` (mark beside name).

## Notes

- `githubcopilot.svg` is deliberately unused: the study tested Microsoft's Copilot chatbot,
  not GitHub Copilot, so Copilot gets a neutral monogram tile. Grok, xAI, TikTok, LinkedIn,
  Datadog, AppsFlyer and Singular have no file in the library and are monograms too.
- `openai.svg` also stands in for ChatGPT; `meta.svg` for Meta AI and Facebook; `google.svg`
  for Google Ads and Google Analytics. Dark marks (X, OpenAI) sit on `Logo`'s light plate.
- Prompts, share-link slugs, IDs and hashes on screen are illustrative UI; the two chat
  titles and every number are from the narration.
