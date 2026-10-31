# AI Isn't Replacing Engineers. It's Making Us Worse

_Відео 72 · англ._

- Композиція: `AiIsnTReplacingEngineersItSMaking`, 1920×1080, 30 fps, озвучка **283.55 с**
  (4:44) + 7 с фінальної заставки (`TOTAL_DURATION` = 290.55 с).
- Аудіо: `public/audio/ai-isn-t-replacing-engineers-it-s-making-voice.wav`. Фонової музики
  немає — файлу підкладки для цього відео не існує.
- `base_assets/yt-video-72/` — `script-en.md`, `yt-video-72.toon`, `timeline.csv`,
  `scene-notes.md`. Завантажених ресурсів немає (`public/resources/yt-video-72/` не існує):
  усе на екрані намальовано кодом, `Logo` / `PhotoPlate` / `QuoteBlock` / `SourceFrame` тут
  не працюють.
- `src/ai-isn-t-replacing-engineers-it-s-making/timeline.ts` — 23 сцени в 4 актах, межі на
  початках речень, плюс `Outro`.
- Сцени: `scenes/Act1Prophecies.tsx` · `Act2Tiers.tsx` · `Act3Evidence.tsx` ·
  `Act4NeverSkilling.tsx`, `scenes/Outro.tsx` — лише `<EndCard />`.
  1. 0–73.4 с — два пророцтва (усі стають SRE / AI зʼїдає офіс), порожній вівторок через рік,
     кільце 95/5, «replacing → deskilling», 1983 і Bainbridge, парадокс оператора.
  2. 73.4–143.4 с — той самий парадокс сьогодні, панель автоматизацій, трирівнева піраміда,
     3 ночі, пастка (нижні рівні вибито), повтори як джерело інтуїції.
  3. 143.4–213.8 с — справи: ендоскопія 28% → 22% (The Lancet Gastroenterology & Hepatology,
     2025), автопілот і штамп FAA, все зелене при іржавіючому інстинкті, каскад у середу.
  4. 213.8–283.55 с — never-skilling, зламаний конвеєр джуна, порочне коло, фікс 01
     (deliberate inefficiency + терези), фікс 02 (on the side vs in the loop), повернення до 5%.
- Компоненти відео: `components/Figure.tsx` (один інженер через усі акти: корона, світіння,
  сірий), `components/LampPanel.tsx` (пульт заводу 1983, `alarmAt`), `components/Plane.tsx`.
- **Кольорова логіка:** автоматизоване / AI-рутина = `C.teal`; людська навичка, сильний
  інженер, фікси = `C.neon`; криза, 5%, втрата, відмова = `C.danger`; навичка, що повільно
  іржавіє (не зламана, а згасає) = `C.qwen` через `MeterBar`; пасивність = `C.gray`.
