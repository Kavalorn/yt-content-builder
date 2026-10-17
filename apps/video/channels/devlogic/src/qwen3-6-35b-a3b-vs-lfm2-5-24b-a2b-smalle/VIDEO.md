# Qwen3.6-35B-A3B vs LFM2.5-24B-A2B: Smaller Model Wins More

_Відео 56 · англ._

- Композиція: `Qwen3635bA3bVsLfm2524bA2bSmalle`, 1920×1080, 30 fps, озвучка **380.66 с**
  (6:21) + 7 с кінцевої картки = `TOTAL_DURATION` 387.66 с.
- Аудіо: `public/audio/qwen3-6-35b-a3b-vs-lfm2-5-24b-a2b-smalle-voice.wav` (голос),
  `public/audio/qwen3-6-35b-a3b-vs-lfm2-5-24b-a2b-smalle-bed.mp3` (музика, `volume={0.1}`).
- Ресурси: `public/resources/yt-video-56/logos/` — alibabadotcom, qwen, github, huggingface,
  python, apple, amd, nvidia, vllm. Темні знаки (GitHub, Apple) і AMD — на світлій плитці
  (`Logo plate`). Логотипа Liquid AI в бібліотеці немає — LFM має монограму `LfmMark`
  (`components/models.tsx`), не вигаданий знак.
- `timeline.ts` — 27 сцен у 5 актах + `Outro`; межі на початках речень, тиша між актами
  належить сцені, що виходить.

## Акти

1. **The upset** (0–68.64) — `scenes/Act1Upset.tsx`: ColdScore (27.69 vs 8.72, власники
   відкриваються після чисел) · TwoCorners (блоки параметрів, 1 клітинка = 1B) · FiveOfEight
   (+50% compute → WinBoard 5—3) · FasterLighter · ItCheated (термінал у пісочниці, стіни
   проявляються) · TakeItApart (терези → 8 нерозіграних плиток).
2. **Decode the names** (68.64–150.17) — `scenes/Act2Names.tsx`: DecodeName (`ModelName`) ·
   Experts (`MoeLayer` 64/4 → `MoeDepth` 40 шарів) · WarehouseWorkers (склад = total,
   робітники = active) · NotATransformer (conv + GQA, родина 230M→24B, вікно 32K→131K) · OnPaper.
3. **The scoreboard** (150.17–223.63) — `scenes/Act3Scoreboard.tsx`: ClearWins · PhotoFinish
   (τ³ «single digits», BFCLv4 Δ0.01, штамп TIE) · QwenFightsBack · HonestSplit (3 / 2 / 3) ·
   Subscribe (`SubscribeCard`, натиск ~220.8 с).
4. **Training, and the shortcuts** (223.63–297.06) — `scenes/Act4Training.tsx`: Recipe
   (17T→33T, tool-call traces, reasoning-only) · Harnesses (5 стадій post-training) ·
   Shortcuts (`Sandbox`: git log, GitHub/PyPI/HF, око на стіні, запечатано) · PriceOfSmall
   (GPQA Diamond → пошук замість памʼяті) · FollowsOrders (IFBench +10.5).
5. **Speed, and the verdict** (297.06–380.66) — `scenes/Act5Speed.tsx`: AppleRace · AmdMemory
   (`RaceLanes` на 1,000 токенів, памʼять 15/22 GB) · ServingCrowds (1,024 точки-запити ↔ 1
   запит на B300) · OnDevice (`LaptopFrame` + `ControlLoop`, рантайми) · OpenAndCheap
   (`CostSheet`) · WhoWins (дві смуги-вердикти).

## Колір

- LFM2.5 (менша модель, герой) — неон `#15F2D6` (`C.neon`), тінь `C.teal`.
- Qwen3.6 — фіолетовий `C.minimax` `#8B7BF7`, бо поруч стоїть фіолетовий знак Qwen (`#6950EF`);
  бурштиновий `C.qwen` тут не для Qwen.
- Бурштиновий `C.qwen` — лише для «дивного»: читерство, око на стіні, «single digits».
- Нічия — суміш неону і фіолетового (половина плитки кожним кольором).
- Усі бенчмарки на абсолютній шкалі 0–100, тож «обидві в однозначних числах» і Δ0.01 видно,
  а не лише сказано.
