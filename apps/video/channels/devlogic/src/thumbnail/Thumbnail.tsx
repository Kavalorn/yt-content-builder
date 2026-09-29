import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, F, textGlow } from "../shared/theme";
import { fitText } from "./fit";
import type { ThumbProps } from "./props";

/*
 * Заголовок набирається дисплейним шрифтом, а не бренд-шрифтом. Бренд-шрифт
 * латинський — кирилиці в ньому рівно нуль, і українські літери падали в
 * типовий serif браузера. `F.display` — це вбудований Montserrat ExtraBold із
 * кирилицею: важка накреслення з великим очком, яка ще читається, коли
 * мініатюру показують завширшки сто шістдесят вісім пікселів.
 */
const BOLD = `${F.display}, "Segoe UI Black", system-ui, sans-serif`;
const REGULAR = `${F.display}, "Segoe UI", system-ui, sans-serif`;

/**
 * Мініатюра 1280×720.
 *
 * ⚠️ Розкладка тут — робоча заглушка. Її задасть референс; усе, що видно,
 * приходить у props, тож заміна вигляду торкнеться лише цього файлу.
 *
 * Композиція одна на весь проєкт, а не по одній на відео: вона нічого не знає
 * про конкретний фільм, а `purge` вирізає з Root.tsx лише `<Composition>` із
 * посиланням на теку слага — спільний `<Still>` він не зачепить.
 */
export const Thumbnail: React.FC<ThumbProps> = ({
  title,
  subtitle,
  background,
  accent,
  badge,
  logo,
}) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep }}>
    {background && (
      // <Img>, а не <img>: він тримає delayRender(), поки картинка не
      // завантажилась. Зі звичайним тегом кадр знімається з порожнім фоном.
      <Img
        src={staticFile(background)}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    )}

    {/* Скрим: фон генерується без оглядки на те, що поверх нього ляже текст. */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(100deg, ${C.bgDeep} 8%, rgba(14,17,21,0.82) 46%, rgba(14,17,21,0.18) 100%)`,
      }}
    />

    <AbsoluteFill
      style={{
        padding: "64px 72px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        gap: 18,
      }}
    >
      {badge && (
        <div
          style={{
            alignSelf: "flex-start",
            padding: "6px 16px",
            borderRadius: 999,
            border: `2px solid ${accent}`,
            color: accent,
            fontFamily: BOLD,
            fontSize: 26,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          {badge}
        </div>
      )}

      <Headline title={title} accent={accent} />

      {subtitle && (
        <div
          style={{
            maxWidth: 720,
            fontFamily: REGULAR,
            fontSize: 34,
            lineHeight: 1.2,
            color: C.gray,
          }}
        >
          {subtitle}
        </div>
      )}
    </AbsoluteFill>

    {logo && (
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ position: "absolute", top: 44, right: 52, width: 96, opacity: 0.9 }}
      />
    )}
  </AbsoluteFill>
);

/**
 * Заголовок, який не вилазить за кадр.
 *
 * Кегель підбирається під коробку: заголовок приходить ззовні й буває і в три
 * слова, і в дев'ять. Фіксований розмір тут означав би, що половина заголовків
 * піде поверх краю.
 */
const HEADLINE_BOX = { width: 820, height: 380 };

const Headline: React.FC<{ title: string; accent: string }> = ({ title, accent }) => {
  const { fontSize, lines } = fitText({
    text: title,
    fontFamily: BOLD,
    maxWidth: HEADLINE_BOX.width,
    maxHeight: HEADLINE_BOX.height,
  });

  return (
    <div
      style={{
        width: HEADLINE_BOX.width,
        fontFamily: BOLD,
        fontWeight: 800,
        fontSize,
        lineHeight: 1.02,
        color: C.white,
        textShadow: textGlow(accent, 0.6),
      }}
    >
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );
};
