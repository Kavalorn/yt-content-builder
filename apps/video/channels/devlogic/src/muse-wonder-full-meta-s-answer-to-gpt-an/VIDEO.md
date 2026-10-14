# Muse Wonder Full: Meta's Answer to GPT and Claude in Coding

_Відео 52 · англ._

- Композиція: `MuseWonderFullMetaSAnswerToGptAn`, 1920×1080, 30 fps, озвучка **366.55 с** (6:07),
  плюс `Outro` 7 с → `TOTAL_DURATION` 373.55 с.
- `base_assets/yt-video-52/` — `script-en.md`, `timeline.csv`, `yt-video-52.toon`.
- Аудіо: озвучка `public/audio/muse-wonder-full-meta-s-answer-to-gpt-an-voice.wav`, підкладка
  `public/audio/muse-wonder-full-meta-s-answer-to-gpt-an-bed.mp3` через `BackgroundMusic`, `volume={0.1}`.
- Ресурси: `public/resources/yt-video-52/logos/meta.svg`, `claude.svg` (Simple Icons, CC0). Логотипа GPT
  в бібліотеці немає — `GptMark` у `components/Marks.tsx` малює нейтральну монограму, не схожу на знак OpenAI.
- `src/muse-wonder-full-meta-s-answer-to-gpt-an/timeline.ts` — 28 сцен у 5 актах, межі на початках речень,
  межі актів — з чанків аудіо.
- Акти (`scenes/`):
  1 `Act1ColdOpen` 0–71.4 — перебудова за 14 місяців, «frontier», SWE-Marathon як витривалість ·
  2 `Act2Shipped` 71.4–148.1 — дві моделі й шляхи доступу, Muse Spark → драбина масштабування, SOTA-заява,
  чотири стовпи, демо не про код ·
  3 `Act3MemoryFocus` 148.1–219.7 — Active Memory, Active Focus як маршрут, write access, FocusBench +
  SWE-Marathon і цикл, заклик підписатись ·
  4 `Act4Smell` 219.7–291.9 — бенчмаркі ґеймлять, benchmaxxing vs big model smell, графік Meta
  (`TrendLift`), більша база, твій код поза розподілом, «чий це графік» ·
  5 `Act5Verdict` 291.9–366.55 — місце за столом, ставка на довгі задачі, безпека і «coming soon»,
  практичний крок, твій репозиторій як бенчмарк.
- Компоненти лише цього відео: `components/Marks.tsx` (`MetaLogo`, `ClaudeLogo`, `GptMark`, `MuseName`),
  `components/FocusRoute.tsx` (Active Focus як маршрут: стіна, блокер, нова інформація, питання, чекпойнт).
- Жодних чисел бенчмарків на екрані: реліз їх у тексті не дає. Графік генералізації — лише форма й
  відносне положення.
- **Кольорова логіка:** заява Meta / Muse Wonder Full = `C.neon` (пунктир, коли це заява, а не виміряне);
  Muse Spark 1.3 і другорядне = `C.teal`; провал, сходження з дистанції, заблоковане = `C.danger`;
  «перевір сам» (непідтверджено, графік від самої Meta, coming soon, перевірка перед дією) = `C.qwen`;
  GPT — біла монограма, Claude — власний колір знака.
