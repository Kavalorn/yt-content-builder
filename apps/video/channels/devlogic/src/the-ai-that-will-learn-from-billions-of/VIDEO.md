# The AI That Will Learn From Billions of Simulated Collisions

_yt-video-62 · англ._

- Композиція: `TheAiThatWillLearnFromBillionsOf`, 1920×1080, 30 fps, озвучка **372.99 с** (6:13)
  + 7 с кінцевої картки = `TOTAL_DURATION` 379.99 с.
- Аудіо: озвучка `public/audio/the-ai-that-will-learn-from-billions-of-voice.wav`, підкладка
  `public/audio/the-ai-that-will-learn-from-billions-of-bed.mp3` через `BackgroundMusic`, `volume={0.1}`.
- Ресурси: `public/resources/yt-video-62/logos/mistralai.svg` — єдиний файл. Логотипа CERN
  у бібліотеці немає, тому CERN — набрана назва (`components/Partners.tsx`, `CernMark`), не знак.
- `timeline.ts` — 30 сцен у 5 актах, межі на початках речень, плюс `Outro` (`<EndCard />`).
- Сцени: `scenes/Act1NeverHappened.tsx` · `Act2AssemblyLine.tsx` · `Act3AnswerKey.tsx` ·
  `Act4FourJobs.tsx` · `Act5WhyNow.tsx` · `Outro.tsx`.

## Акти

1. **0–67 с · Колізії, яких не було** — герой-подія, стіна SIM-подій, 1 EB реальних даних
   (сітка 1000 × 1 PB), реальна подія без ключа відповідей, «реальне ← / симуляція →»,
   CERN × Mistral (15 Oct 2026, statement of intent), Large Physics Model + цитата CERN.
2. **67–144 с · Конвеєр** — ланцюг спеціалістів (`SpecialistMerge`), ML-чипи в кожній коробці,
   тоншають передачі, «замкові щілини» на панорамі події, злиття в одну модель, той самий
   хід у мові (translation / summaries / spam → одна модель).
3. **144–220 с · Ключ відповідей** — вимоги × джерела, симуляція від істини до сигналів,
   пара = training example, ×мільярди, muon / jet / no match, «рецепт не опубліковано»,
   рядки реальних і симульованих подій, `SubscribeCard` (like 216.55 с, subscribe 217.0 с).
4. **220–294 с · Чотири задачі** — `HubSpokes` із чотирма задачами з анонсу, порожня колонка
   «new physics», `OutlierCloud` (звичайне → «look here», закреслене «discovery»), детектор
   сьогодні → модель → креслення «NOT BUILT», чотири питання.
5. **294–373 с · Чому зараз** — 1 EB, HL-LHC ×10 від ~2030 (`AreaCompare`), той самий ланцюг
   з ×10 потоком, цитата Enrica Porcari, перевірки (`GateSequence`), CERN × Mistral
   (Johannes Brandstetter), `ClaimCard` «planned · not built», info.cern.ch і повтор
   героя-події.

## Кольорова логіка

- `C.neon` — симуляція, істина / ключ відповідей, модель (LPM), те, що відомо.
- `C.white` / `C.gray` — реальні дані детектора: сигнали без пояснення, сира купа на диску.
- `C.qwen` (бурштин) — невідоме: аномалія, «look here», нова фізика, «не опубліковано»,
  «не побудовано».
- `C.danger` — лише закреслене: «discovery», «sounds right», «separate».
- Помаранчевий Mistral — тільки в самому знаку, кольори знаку не змінюються.

## Компоненти

- Спільні, створені для цього відео: `src/shared/CollisionEvent.tsx`,
  `src/shared/SpecialistMerge.tsx`, `src/shared/OutlierCloud.tsx`.
- Локальні (`components/`): `events.ts` (фіксовані набори частинок — герой відкриття той
  самий, що в кінці), `chain.ts` (стадії реконструкції: підручникові кроки, не список CERN),
  `TruthList.tsx` (ключ відповідей з того ж `EventParticle[]`, `hidden` — для реальних даних),
  `EventWall.tsx` (стіна міні-подій зі штампом SIM / галочкою ключа), `Partners.tsx`.
