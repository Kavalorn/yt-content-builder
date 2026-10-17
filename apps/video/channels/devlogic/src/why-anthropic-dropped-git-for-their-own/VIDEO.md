# Why Anthropic Dropped Git for Their Own System: Scion

_Відео 54 · англ._

- Композиція: `WhyAnthropicDroppedGitForTheirOwn`, 1920×1080, 30 fps, озвучка **384.35 с**
  (6:24) + `Outro` 7 с. Довжина — `TOTAL_DURATION`, тож затухання музики лягає на картку.
- Аудіо: озвучка `public/audio/why-anthropic-dropped-git-for-their-own-voice.wav`, підкладка
  `public/audio/why-anthropic-dropped-git-for-their-own-bed.mp3` через `BackgroundMusic`, `volume={0.1}`.
- `base_assets/yt-video-54/` — сценарій, транскрипт з мітками, `timeline.csv`.
- Логотипи: `public/resources/yt-video-54/logos/` — anthropic (темний знак → `Logo plate`),
  claude, google, meta. Обгортка `Brand` у `components/kit.tsx`.
- `timeline.ts` — 34 сцени по 5 актах + `Outro`, межі на початках речень; межі актів — межі
  чанків аудіо.
- Акти (`scenes/`):
  1. `Act1Vertical` 0–68 с — 30,401 за день, ×12 від травня, Claude; чарт «Changes merged per
     day» (redrawn); 100 GB історії, 25M чекаутів, >600 PB; 7 людей, 5 місяців; Antique / code
     search / IAM; «кожен клон = весь репо».
  2. `Act2EveryClone` 68–146 с — децентралізований git, ноутбук у літаку, 25 GB + 100 GB;
     пайплайн дзеркал (`components/GitPipeline.tsx`), три збої, «одна справжня копія», рій
     агентів, цитата з блогу.
  3. `Act3TwoIdeas` 146–222 с — always online, асиметрія (сервер думає), тонкий клієнт, коміти на
     сервері, diff через API, bisect/revert, sparse/virtual, Piper і Sapling, підписка.
  4. `Act4Cache` 222–300 с — changeset (картка з джерела), кеш будь-де, ярусні кеші, 200×,
     бенчмарки dev / agent / CI (`SpeedupBars`), 195,000 машино-годин, 25% CPU.
  5. `Act5SevenPeople` 300–384 с — тижневий чарт Scion+Antique (12,257), Mythos-переписування
     (20× пам'ять, 4× швидкість), «no», merge queue без глобального локу, superfans,
     «не для звичайних команд», 6–12 місяців, вузьке місце далі.
- Дані чартів: `components/data.ts`. Опорні точки з джерела точні (≈2,500 у травні, 30,401 9 вересня,
  «Quiet week», PR → Antique у червні, 12,257 разом, найвищий тиждень < 1,600); значення між
  ними інтерпольовані під опубліковану форму — тому підпис «redrawn».
- **Кольорова логіка:** git-епоха = сланцевий `GIT` / `GIT_LIGHT` (не бренд-помаранчевий);
  Scion, нове, виграш = `C.neon`; збій, ціна, «ні» = `C.danger`; обхідні шляхи git-епохи
  підсвічено білим; Claude = власний колір знака `#D97757`; «далі / попередження» = `C.qwen`.
