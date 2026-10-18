# DeepSeek's New Model Beats V4 Pro - For 1/16 the Price

| | |
| --- | --- |
| Композиція | `DeepseekSNewModelBeatsV4ProFor1` (`src/Root.tsx`) |
| Розмір / fps | 1920×1080, 30 fps |
| Озвучка | 370.66 с + 7 с кінцевої заставки (`TOTAL_DURATION` = 377.66 с) |
| Голос | `public/audio/deepseek-s-new-model-beats-v4-pro-for-1-voice.wav` |
| Музика | `public/audio/deepseek-s-new-model-beats-v4-pro-for-1-bed.mp3`, `volume={0.1}` |
| Логотипи | `public/resources/yt-video-60/logos/{deepseek,claude,cursor}.svg` (Cursor — на світлій плитці) |
| Таймлайн | `src/deepseek-s-new-model-beats-v4-pro-for-1/timeline.ts` |
| Вихідні | `base_assets/yt-video-60/` |

## Акти

| # | Час | Файл | Сцени |
| --- | --- | --- | --- |
| 1 | 0.00–68.02 | `scenes/Act1Hook.tsx` | FiftyCents (вежі монет 1 vs 16, 16×), CheapIsBetter (ClaimCard «self-reported»), NotStripped (спеки + ParamField 552 / 16), AlreadyBusy (трафік, #1 Claude Code), FinePrint (реклама з зірочками), ThreeFolders (три теки, третя з тривогою) |
| 2 | 68.02–144.77 | `scenes/Act2Price.tsx` | RateCards (пів рахунку → прайс-картки), LineByLine (LineCompare output 16× / input 1.2×), ReadOrWrite (терези), HundredMillion ($50 / $800, $1 → 2M / 125K), CachedLine (cached $0.002, 50×, ResendLadder), HardQuestion (ClaimPair) |
| 3 | 144.77–219.59 | `scenes/Act3Architecture.tsx` | Library (BookShelf), ThreeLibraries (ParamField, 1 клітинка = 4B: Pro 400, V4 Flash 71, V4.1 Flash 138), ReadWriteSplit (8B / 16B, CED, ≈1/6 і ≈1/3 від Pro), KvAndVision (KV ≈¼, vision разом vs збоку), CheapNotBetter, LikeSubscribe |
| 4 | 219.59–290.26 | `scenes/Act4Benchmarks.tsx` | WhoClaims (DeepSeek vs Artificial Analysis), ScoreSheet (Scorecard без колонки Pro, 1 з 4), Omniscience (CoverageGrid 139 / 155 / 6 з 300), WhoChecks (агент з тестами vs бот), MissingColumn (NO CONTEST + «DeepSeek's word only») |
| 5 | 290.26–370.66 | `scenes/Act5Verdict.tsx` | SpeedBoard (153 tok/s, 0.45 s, failover між 3 хостами, 99.91%), WhoUsesIt (топ застосунків), Verdict (VerdictBoard), UseIt (Flash first / Keep a check), TierName (Pro опускається під V4.1) |
| — | 370.66–377.66 | `scenes/Outro.tsx` | `<EndCard />` |

## Логіка кольорів

- **V4.1 Flash** — неон `#15F2D6` у кожній сцені; **V4 Pro** — бурштин `C.qwen`; попередній **V4 Flash** — `#0F8A83`. Константи в `components/Brand.tsx` (`FLASH`, `PRO`, `OLD_FLASH`).
- Статус тверджень: teal «self-reported» → бурштин «DeepSeek's word only» (ClaimCard). Відкрите питання («Better?») — бурштин, закрите («Cheaper ✓») — неон.
- Червоний `C.danger` — тільки помилка: впалий хост, non-hallucination rate, бот без перевірки.

## Компоненти цього відео (`components/`)

`Brand` (кольори, `Mark`, `ModelChip`), `CoinTower`, `TrafficFeed`, `CaseFolder`, `RateCard`, `ClaimPair`, `VisionJoin`, `Failover`, `VerdictBoard`.
