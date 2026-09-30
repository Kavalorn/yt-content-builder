# My Boss is a Bastard

| | |
| --- | --- |
| Композиція | `MyBossIsABastard` (реєстр — `src/Root.tsx`) |
| Роздільність / fps | 1920×1080, 30 fps |
| Тривалість голосу | 353.95 s (останній звук закінчується на 353.94) |
| Тривалість стрічки | 353.95 + 7 s аутро = 360.95 s |
| Таймлайн | `src/my-boss-is-a-bastard/timeline.ts` (`SCENES`, `sec`, `rel`, `off`) |

## Ассети (все — у `public/`)

- `public/audio/my-boss-is-a-bastard-voice.wav` — голос, повний об'єм.
- `public/audio/my-boss-is-a-bastard-bed.mp3` — музичне ложе, об'єм 0.1,
  fade-in 1.5 s / fade-out 2.5 s, що падає точно в кінець стрічки
  (`src/shared/BackgroundMusic.tsx`).
- Логотип-файлів у `public/brand/` немає: печатка каналу (Φ у подвійному кільці)
  намальована в коді — `src/shared/Overlay.tsx` та сцени аутро.
- Решта кадрів — тільки код: типографіка, SVG, спільні компоненти `src/shared/`.

## Акти (кордони — з чанків аудіо, рухати не можна)

| Акต์ | Інтервал | Сцени |
| --- | --- | --- |
| 1 · The Maze | 0.00–61.92 | AllHands, MazeAtNight, Stay, TheSystem, Stillness, OutsideTheMaze |
| 2 · The Verdict | 62.67–132.19 | TwoKinds, YourVerdicts, RedoByNoon, PraiseFearChaos, OneMinute, FireNotFact |
| 3 · The Ask | 132.94–209.41 | TheAsk, RefuseTheFrame, TheLine, HandMeTheFacts, WhichHalf, SubscribeNext |
| 4 · The Cruel | 210.16–283.27 | NotJustChaotic, WrittenToHimself, TheQuote, TheLedger, OneSentence, ThePause |
| 5 · The Fold | 284.02–353.95 | FoldedUp, MeetingAndCruelty, TheHardQuestion, TuitionOrCage, TwoDoors |
| Outro | 353.95–360.95 | Seal + напис + натяк на наступне відео |

## Кольорова логіка

- Тло кадрів — глибоке чорнило `#221B12`; поверх нього каналовий `ChannelBackground`
  (віньєт + «дихаючі» золоті кільця-лабіринт).
- Всі «текстові об'єкти» — паперові картки `#EFE4CB` (`PaperCard`), приглушені
  варіанти `#DCCFAE` — для вторинних карток.
- Червоно-вишневий `#A8502F` (ACCENT) — лише для «ударних» актів:
  печатка OFF TRACK, вирок-штампи, засічки, протиставлення.
- Золото `#A3823E` — квікери, нумерація правил, прогрес-бар, «шляхетні» акценти.
- По темному тлі текст — паперовий `#EFE4CB` / другорядний `#7A6C4F`; по папері —
  чорнильний `#2B2418`.
- Шрифти: Cormorant Garamond (заголовки/штампи/цитати), EB Garamond (тіло/чіпи).
