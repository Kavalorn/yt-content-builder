import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, F, mixHex } from "../shared/theme";
import { fitText } from "../thumbnail/fit";
import type { ThumbProps } from "../thumbnail/props";

/*
 * Мініатюра до «AI in 2027. What awaits us?».
 *
 * Фільм переказує датований прогноз, у якого рівно два фінали, тож усі три
 * розкладки будують один і той самий аргумент різними засобами: розвилка,
 * календар, рік. Спільний тут лише службовий шар — заголовок, що сам добирає
 * кегель, і плашка під ним. Усе інше в кожному варіанті інше: що займає кадр,
 * куди дивиться око і яка температура кольору.
 *
 * Кадри з фільму (`public/thumb/…`) — це майже порожня сітка з дрібним моно
 * текстом. Як «зображення» вони не працюють: на 168 пікселях той текст стає
 * сміттям. Тому вони йдуть лише як текстура, збільшена так, щоб увесь дрібний
 * набір вийшов за кадр (варіант 2).
 */

const BOLD = `${F.display}, "Segoe UI Black", system-ui, sans-serif`;
const MONO = F.mono;

/** Майже чорна плашка під текст. Не градієнт: градієнт не дає контрасту. */
const PLATE = "#080A0D";

/**
 * Запас ширини для `fitText`.
 *
 * Оцінка в `fit.ts` побудована на середній ширині гліфа 0.62 кегля — це
 * значення для мішаного регістру. Заголовок мініатюри набирається великими, а
 * в Montserrat ExtraBold велика літера йде 0.65–0.80 кегля. Без запасу
 * `fitText` віддає рядок, ширший за свою коробку, браузер переносить його сам —
 * і блок мовчки стає вдвічі вищим і вилазить із плашки. Тобто рівно та біда,
 * заради якої кегель тут і підбирається. Кожен рядок додатково йде `nowrap`,
 * щоб цього переносу не сталося ніколи.
 */
const FIT_SAFETY = 0.8;

/** `#rrggbb` + альфа → 8-значний hex. */
const withAlpha = (hex: string, a: number) =>
  `${hex}${Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, "0")}`;

/** Технічна сітка фільму, намальована без файлів. */
const grid = (color: string, step: number, alpha: number): React.CSSProperties => ({
  backgroundImage: `repeating-linear-gradient(0deg, ${withAlpha(color, alpha)} 0 1px, transparent 1px ${step}px),
     repeating-linear-gradient(90deg, ${withAlpha(color, alpha)} 0 1px, transparent 1px ${step}px)`,
});

/**
 * Рік для варіанта 2 береться з тексту, а не зашивається в код: заголовок
 * редагують після рендера, і цифра мусить їхати за ним. Запасний варіант — рік
 * самого документа, бо весь фільм саме про нього.
 */
const yearFrom = (...parts: (string | null)[]) => {
  for (const part of parts) {
    const found = part?.match(/\b(?:19|20)\d{2}\b/);
    if (found) return found[0];
  }
  return "2027";
};

/**
 * Заголовок, який не вилазить за кадр.
 *
 * Кегель — результат підбору, а не константа: текст приходить у props і буває
 * і у два слова, і в дев'ять. Верхній регістр застосовується ДО вимірювання,
 * інакше `fitText` міряє вужчі малі літери, а малюються ширші великі.
 */
const Headline: React.FC<{
  text: string;
  width: number;
  height: number;
  align?: "left" | "center";
}> = ({ text, width, height, align = "left" }) => {
  const { fontSize, lines } = fitText({
    text: text.toUpperCase(),
    fontFamily: BOLD,
    maxWidth: width * FIT_SAFETY,
    maxHeight: height,
    lineHeight: 1.0,
  });

  return (
    <div
      style={{
        width,
        fontFamily: BOLD,
        fontWeight: 800,
        fontSize,
        lineHeight: 1.0,
        letterSpacing: -1,
        color: C.white,
        textAlign: align,
        textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 2px 26px rgba(0,0,0,0.85)",
      }}
    >
      {lines.map((line, i) => (
        <div key={`${i}-${line}`} style={{ whiteSpace: "nowrap" }}>
          {line}
        </div>
      ))}
    </div>
  );
};

/** Дрібна мітка. Моно тут доречне — це підпис, а не заголовок. */
const Badge: React.FC<{ text: string; accent: string; solid?: boolean }> = ({
  text,
  accent,
  solid = false,
}) => (
  <div
    style={{
      alignSelf: "flex-start",
      padding: solid ? "9px 20px" : "8px 18px",
      borderRadius: 6,
      background: solid ? accent : "transparent",
      border: solid ? "none" : `3px solid ${accent}`,
      color: solid ? PLATE : accent,
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: 25,
      letterSpacing: 5,
      whiteSpace: "nowrap",
      textTransform: "uppercase",
    }}
  >
    {text}
  </div>
);

const Logo: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <Img src={staticFile("brand/ChannelLogo.png")} style={{ width: 84, ...style }} />
);

/* ------------------------------------------------------------------ *
 * Варіант 0 — розвилка.
 *
 * Кадр розрізаний по вертикалі: ліворуч суцільна плашка з заголовком,
 * праворуч — сама розвилка на весь зріст. Фокус на вузлі, де одна лінія стає
 * двома; температура холодна, з єдиною теплою точкою — червоним фіналом.
 * Це найпряміший переказ документа: спільне минуле, два взаємовиключні кінці.
 * ------------------------------------------------------------------ */
const Variant0: React.FC<ThumbProps> = ({ title, subtitle, badge, accent, logo }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep, overflow: "hidden" }}>
    <AbsoluteFill style={grid(C.gray, 64, 0.06)} />
    <AbsoluteFill
      style={{
        background: `radial-gradient(700px 620px at 92% 20%, ${withAlpha(accent, 0.22)}, transparent 70%),
           radial-gradient(660px 600px at 94% 82%, ${withAlpha(C.danger, 0.24)}, transparent 70%)`,
      }}
    />

    {/* Розвилка. Стовбур білий: спільне минуле не належить жодному фіналу. */}
    <svg
      width={480}
      height={720}
      viewBox="0 0 480 720"
      fill="none"
      style={{ position: "absolute", right: 0, top: 0 }}
    >
      <g strokeLinecap="round" strokeWidth={56} opacity={0.16}>
        <path d="M140 360 C 222 360, 240 140, 302 140" stroke={accent} />
        <path d="M140 360 C 222 360, 240 560, 302 560" stroke={C.danger} />
      </g>
      <g strokeLinecap="round" strokeWidth={26}>
        <path d="M-20 360 L 148 360" stroke="#D5DEE6" />
        <path d="M140 360 C 222 360, 240 140, 302 140" stroke={accent} />
        <path d="M140 360 C 222 360, 240 560, 302 560" stroke={C.danger} />
      </g>

      <circle cx={140} cy={360} r={30} fill={PLATE} stroke="#D5DEE6" strokeWidth={10} />

      <rect x={302} y={70} width={140} height={140} rx={26} fill={accent} />
      <path
        d="M338 142 L 362 168 L 408 108"
        stroke={PLATE}
        strokeWidth={18}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <rect x={302} y={490} width={140} height={140} rx={26} fill={C.danger} />
      <path
        d="M342 530 L 402 590 M402 530 L 342 590"
        stroke={PLATE}
        strokeWidth={18}
        strokeLinecap="round"
      />
    </svg>

    {/* Плашка суцільна там, де лежить текст, і розчиняється лише за ним. */}
    <div
      style={{
        position: "absolute",
        inset: "0 auto 0 0",
        width: 860,
        background: `linear-gradient(90deg, ${PLATE} 0%, ${PLATE} 88%, rgba(8,10,13,0) 100%)`,
      }}
    />

    <div
      style={{
        position: "absolute",
        left: 72,
        top: 0,
        height: "100%",
        width: 660,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 22,
      }}
    >
      {badge && <Badge text={badge} accent={accent} />}
      <Headline text={title} width={660} height={352} />
      {subtitle && (
        <div
          style={{
            width: 600,
            fontFamily: BOLD,
            fontWeight: 800,
            fontSize: 33,
            lineHeight: 1.15,
            color: C.gray,
          }}
        >
          {subtitle}
        </div>
      )}
    </div>

    {logo && <Logo style={{ position: "absolute", left: 72, top: 44, opacity: 0.92 }} />}
  </AbsoluteFill>
);

/* ------------------------------------------------------------------ *
 * Варіант 1 — календар на весь кадр.
 *
 * Тридцять клітинок — рівно той проміжок, який охоплює документ: середина
 * 2025 → грудень 2027. Клітинки нагріваються зліва направо, тож кадр несе
 * температуру сам, без жодного підпису, а заголовок лежить суцільною смугою
 * поперек центру. Фокус — центр; композиція симетрична, на відміну від 0.
 * ------------------------------------------------------------------ */
const CAL_COLS = 6;
const CAL_ROWS = 5;
const CAL_GAP = 14;
const CELL_W = (1280 - CAL_GAP * (CAL_COLS - 1)) / CAL_COLS;
const CELL_H = (720 - CAL_GAP * (CAL_ROWS - 1)) / CAL_ROWS;

/*
 * Смуга стоїть рівно в проміжках між рядами клітинок і накриває ряди 1–3
 * цілком. Якщо поставити її «на око», з-під неї стирчать зрізані смужки
 * попереднього й наступного рядів — на 168 пікселях це читається як збій
 * картинки, а не як шар поверх календаря.
 */
const CAL_ROW = CELL_H + CAL_GAP;
const BAND_TOP = CAL_ROW - CAL_GAP / 2;
const BAND_H = CAL_ROW * 2;

const Variant1: React.FC<ThumbProps> = ({ title, subtitle, badge, accent, logo }) => (
  <AbsoluteFill style={{ backgroundColor: PLATE, overflow: "hidden" }}>
    {Array.from({ length: CAL_COLS * CAL_ROWS }, (_, i) => {
      const col = i % CAL_COLS;
      const row = Math.floor(i / CAL_COLS);
      // Тон — властивість позиції на стрічці, а не анімації: календар уже
      // нагрітий на момент, коли глядач його бачить.
      const t = i / (CAL_COLS * CAL_ROWS - 1);
      const hue = mixHex(accent, C.qwen, t);
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: col * (CELL_W + CAL_GAP),
            top: row * (CELL_H + CAL_GAP),
            width: CELL_W,
            height: CELL_H,
            borderRadius: 8,
            border: `3px solid ${withAlpha(hue, 0.44 + t * 0.5)}`,
            background: withAlpha(hue, 0.17 + t * t * 0.78),
            boxShadow: t > 0.5 ? `0 0 50px ${withAlpha(hue, t * 0.5)}` : undefined,
          }}
        />
      );
    })}

    <AbsoluteFill
      style={{
        background:
          "radial-gradient(1200px 820px at 50% 50%, rgba(8,10,13,0.34), rgba(8,10,13,0) 74%)",
      }}
    />

    {/* Смуга — суцільна, на всю ширину. Текст поверх клітинок не читається. */}
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: BAND_TOP,
        height: BAND_H,
        background: PLATE,
        borderTop: `7px solid ${accent}`,
        borderBottom: `7px solid ${C.qwen}`,
        boxShadow: "0 0 60px rgba(0,0,0,0.75)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        padding: "20px 80px",
      }}
    >
      {badge && (
        <div style={{ display: "flex" }}>
          <Badge text={badge} accent={accent} solid />
        </div>
      )}
      <Headline text={title} width={1120} height={136} align="center" />
      {subtitle && (
        <div
          style={{
            fontFamily: BOLD,
            fontWeight: 800,
            fontSize: 31,
            lineHeight: 1.1,
            color: C.gray,
            textAlign: "center",
          }}
        >
          {subtitle}
        </div>
      )}
    </div>

    {logo && (
      <div
        style={{
          position: "absolute",
          right: 36,
          top: 26,
          width: 100,
          height: 100,
          borderRadius: 20,
          background: "rgba(8,10,13,0.86)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Logo style={{ width: 76 }} />
      </div>
    )}
  </AbsoluteFill>
);

/* ------------------------------------------------------------------ *
 * Варіант 2 — рік на весь кадр.
 *
 * Тут немає ані розвилки, ані сітки місяців: кадр займає одна цифра, обрізана
 * правим краєм, а заголовок лежить суцільною плашкою по нижній третині.
 * Монохром — лише акцент і чорне; після червоного нуля варіанта 0 і теплого
 * календаря варіанта 1 це третя температура. Фон — кадр із фільму, збільшений
 * так, що весь дрібний набір виходить за межі кадру: лишається сама сітка.
 * ------------------------------------------------------------------ */
const Variant2: React.FC<ThumbProps> = ({ title, subtitle, badge, accent, logo }) => {
  const year = yearFrom(title, badge, subtitle);

  return (
    <AbsoluteFill style={{ backgroundColor: PLATE, overflow: "hidden" }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Img
          src={staticFile("thumb/ai-in-2027-what-awaits-us/act-01.png")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: "scale(1.75)",
          }}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background: `radial-gradient(820px 640px at 70% 28%, ${withAlpha(accent, 0.26)}, transparent 68%),
             radial-gradient(620px 520px at 16% 40%, ${withAlpha(accent, 0.13)}, transparent 70%),
             linear-gradient(180deg, rgba(8,10,13,0.34) 0%, rgba(8,10,13,0.04) 34%, ${PLATE} 58%)`,
        }}
      />

      {/* Цифра свідомо зрізана правим краєм: рік ще не закінчився. */}
      <div
        style={{
          position: "absolute",
          left: 434,
          top: 40,
          fontFamily: BOLD,
          fontWeight: 800,
          fontSize: 348,
          lineHeight: 1,
          letterSpacing: -4,
          color: "transparent",
          WebkitTextStroke: `8px ${accent}`,
          textShadow: `0 0 70px ${withAlpha(accent, 0.5)}`,
          whiteSpace: "nowrap",
        }}
      >
        {year}
      </div>

      <div
        style={{
          position: "absolute",
          left: 72,
          top: 92,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 28,
        }}
      >
        {logo && <Logo />}
        {badge && <Badge text={badge} accent={accent} />}
      </div>

      {/* Нижня третина — суцільна плашка на всю ширину. Правий нижній кут
          лишається порожнім: туди Ютуб штампує тривалість. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 296,
          background: PLATE,
          borderTop: `7px solid ${accent}`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 16,
          padding: "0 72px",
        }}
      >
        {subtitle && (
          <div
            style={{
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 27,
              letterSpacing: 5,
              color: accent,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            {subtitle}
          </div>
        )}
        <Headline text={title} width={1000} height={160} />
      </div>
    </AbsoluteFill>
  );
};

export const Thumb: React.FC<ThumbProps> = (props) => {
  if (props.variant === 1) return <Variant1 {...props} />;
  if (props.variant === 2) return <Variant2 {...props} />;
  return <Variant0 {...props} />;
};
