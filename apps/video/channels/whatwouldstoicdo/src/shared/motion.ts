/**
 * Каналова анімація: тільки opacity, Y-переклад і scaleX — без повільних зумів
 * (кл. 5 Конституції: у веб-рушії повільний зум рухається рвано).
 * Усі допоміжні функції приймають frame у фреймах від початку сцени
 * і момент запуску `at` теж у фреймах (використовуйте `sec`/`rel` з таймлайну).
 * Повертають готові об'єкти для spread у style: не додавайте до них
 * `opacity` чи `transform` після spread — вони їх перезапишуть.
 */
import { Easing, interpolate } from "remotion";

const SOFT = Easing.out(Easing.cubic);

/** Плавне «вживлення чорнил»: поява з низу з затуханням. `rotate` додає поворот. */
export const inkIn = (frame: number, at: number, dur = 10, rotate = 0) => ({
  opacity: interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: SOFT,
  }),
  transform: `translateY(${interpolate(frame, [at, at + dur], [20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: SOFT,
  })}px)${rotate ? ` rotate(${rotate}deg)` : ""}`,
});

/** Битий штамп: різко влітає зверху і прибивається. `rotate` додає поворот. */
export const stampIn = (frame: number, at: number, dur = 5, rotate = 0) => ({
  opacity: frame >= at ? 1 : 0,
  transform: `translateY(${interpolate(frame, [at, at + dur], [34, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  })}px)${rotate ? ` rotate(${rotate}deg)` : ""}`,
});

/** З'явлення зліва вправо (scaleX, origin left) — для ліній і підкреслень. */
export const wipeX = (frame: number, at: number, dur = 8) => ({
  transform: `scaleX(${interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: SOFT,
  })})`,
  transformOrigin: "left center",
});

/** Засічка (strike-through) по тексті: лінія росте вправо. */
export const strikeX = (frame: number, at: number, dur = 6) => ({
  transform: `scaleX(${interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.ease,
  })})`,
  transformOrigin: "left center",
});
