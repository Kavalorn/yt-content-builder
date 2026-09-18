import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, F } from "../shared/theme";
import { fitText } from "../thumbnail/fit";
import type { ThumbProps } from "../thumbnail/props";

/*
 * Мініатюра до «Top MLOps tools in 2026».
 *
 * Відео обіцяє три різні речі, і кожна розкладка продає рівно одну з них:
 * рейтинг («ось дев'ять, ось із чого почати»), обсяг ринку («ось скільки їх
 * узагалі») і одну конкретну розвилку, на якій команди гублять місяці
 * (MLflow проти DVC). Тому варіанти відрізняються не положенням заголовка, а
 * тим, що займає кадр: вертикальний розріз зі списком, суцільне тепле поле з
 * заголовком по центру, і дуель у верхніх двох третинах із заголовком
 * смугою по низу.
 *
 * Назви інструментів написані тут, а не приходять у props, свідомо: props
 * керують обіцянкою («що ти з цього матимеш»), а назви — це зміст самого
 * фільму, і саме вони роблять мініатюру «топ-листом», а не абстрактною
 * плашкою. Короткі форми (W&B замість Weights & Biases) — бо на 168 пікселях
 * читається тільки коротке.
 *
 * Кадри з фільму (`public/thumb/…`) — це темна сітка з дрібним моно текстом.
 * Як «зображення» вони не працюють: той набір на мініатюрі стає сміттям. Тому
 * вони йдуть лише як текстура, збільшена так, щоб дрібне вийшло за кадр.
 */

const BOLD = `${F.display}, "Segoe UI Black", system-ui, sans-serif`;
const MONO = F.mono;

/** Майже чорна плашка під текст. Не градієнт: градієнт не дає контрасту. */
const PLATE = "#080A0D";

/**
 * Запас ширини для `fitText`.
 *
 * Оцінка в `fit.ts` побудована на середній ширині гліфа 0.62 кегля — це
 * значення для мішаного регістру. Заголовок набирається великими, а велика
 * літера Montserrat ExtraBold іде 0.65–0.80 кегля. Без запасу `fitText`
 * віддає рядок, ширший за коробку, браузер переносить його сам — і блок
 * мовчки стає вдвічі вищим і вилазить із плашки.
 */
const FIT_SAFETY = 0.8;

/** `#rrggbb` + альфа → 8-значний hex. */
const withAlpha = (hex: string, a: number) =>
  `${hex}${Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, "0")}`;

/** Тверде обведення літер: вісім зсувів по колу. */
const OUTLINE = [
  [0, -5],
  [4, -4],
  [5, 0],
  [4, 4],
  [0, 5],
  [-4, 4],
  [-5, 0],
  [-4, -4],
]
  .map(([x, y]) => `${x}px ${y}px 0 ${PLATE}`)
  .join(", ");

/** Технічна сітка фільму, намальована без файлів. */
const grid = (color: string, step: number, alpha: number): React.CSSProperties => ({
  backgroundImage: `repeating-linear-gradient(0deg, ${withAlpha(color, alpha)} 0 1px, transparent 1px ${step}px),
     repeating-linear-gradient(90deg, ${withAlpha(color, alpha)} 0 1px, transparent 1px ${step}px)`,
});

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
  /**
   * Заголовок без плашки під ним — тоді контраст дає обведення. Зібране з
   * восьми зсувів `textShadow`, а не з `WebkitTextStroke`: той малює контур
   * поверх заливки й на важкому гротеску з'їдає внутрішні просвіти.
   */
  outline?: boolean;
  /**
   * Скільки рядків дозволено. У вузькій коробці (варіант 0) трьох мало:
   * `fitText` не знаходить розкладки, падає у запасний варіант і ОБРІЗАЄ
   * хвіст заголовка. Обрізаний заголовок гірший за дрібний.
   */
  maxLines?: number;
  min?: number;
}> = ({ text, width, height, align = "left", outline = false, maxLines = 3, min = 40 }) => {
  const { fontSize, lines } = fitText({
    text: text.toUpperCase(),
    fontFamily: BOLD,
    maxWidth: width * FIT_SAFETY,
    maxHeight: height,
    lineHeight: 1.0,
    maxLines,
    min,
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
        textShadow: outline
          ? `${OUTLINE}, 0 10px 0 rgba(8,10,13,0.6), 0 6px 40px rgba(8,10,13,0.95)`
          : "0 6px 0 rgba(0,0,0,0.55), 0 2px 26px rgba(0,0,0,0.85)",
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
 * Варіант 0 — вертикальний розріз: заголовок ліворуч, рейтинг праворуч.
 *
 * Кадр розрізаний по вертикалі: ліворуч суцільна чорна плашка з заголовком,
 * праворуч — стовпчик інструментів на всю висоту, де перший рядок залитий
 * акцентом, а решта лише обведені. Фокус — на залитому рядку: питання фільму
 * («що ставити першим») тут має видиму відповідь ще до кліку. Температура
 * холодна, один акцент на чорному.
 * ------------------------------------------------------------------ */

/** Порядок — з відео: спершу трекер, далі версіонування, далі платформи. */
const RANKED = ["MLflow", "W&B", "DVC", "ClearML", "Kubeflow"];

const ROW_H = 92;
const ROW_GAP = 14;
const STACK_TOP = (720 - (RANKED.length * ROW_H + (RANKED.length - 1) * ROW_GAP)) / 2;

const Variant0: React.FC<ThumbProps> = ({ title, subtitle, badge, accent, logo }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep, overflow: "hidden" }}>
    <AbsoluteFill style={grid(C.gray, 64, 0.06)} />
    <AbsoluteFill
      style={{
        background: `radial-gradient(760px 700px at 88% 30%, ${withAlpha(accent, 0.24)}, transparent 70%),
           radial-gradient(560px 520px at 96% 86%, ${withAlpha(C.teal, 0.3)}, transparent 72%)`,
      }}
    />

    {/* Рейтинг. Перший рядок залитий — це і є відповідь на заголовок. */}
    {RANKED.map((name, i) => {
      const first = i === 0;
      return (
        <div
          key={name}
          style={{
            position: "absolute",
            left: 800,
            width: 440,
            top: STACK_TOP + i * (ROW_H + ROW_GAP),
            height: ROW_H,
            borderRadius: 10,
            background: first ? accent : "rgba(8,10,13,0.82)",
            border: first ? `3px solid ${accent}` : `3px solid ${withAlpha(accent, 0.42)}`,
            boxShadow: first ? `0 0 60px ${withAlpha(accent, 0.45)}` : undefined,
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "0 24px",
          }}
        >
          <div
            style={{
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 30,
              width: 44,
              color: first ? PLATE : withAlpha(accent, 0.85),
            }}
          >
            {i + 1}
          </div>
          <div
            style={{
              fontFamily: BOLD,
              fontWeight: 800,
              fontSize: 46,
              letterSpacing: -1,
              whiteSpace: "nowrap",
              color: first ? PLATE : C.white,
            }}
          >
            {name}
          </div>
        </div>
      );
    })}

    {/* Плашка суцільна там, де лежить текст, і розчиняється лише за ним. */}
    <div
      style={{
        position: "absolute",
        inset: "0 auto 0 0",
        width: 800,
        background: `linear-gradient(90deg, ${PLATE} 0%, ${PLATE} 86%, rgba(8,10,13,0) 100%)`,
      }}
    />

    <div
      style={{
        position: "absolute",
        left: 64,
        top: 0,
        height: "100%",
        width: 620,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 22,
      }}
    >
      {badge && <Badge text={badge} accent={accent} />}
      <Headline text={title} width={620} height={352} maxLines={4} min={34} />
      {subtitle && (
        <div
          style={{
            width: 580,
            fontFamily: BOLD,
            fontWeight: 800,
            fontSize: 32,
            lineHeight: 1.15,
            color: C.gray,
          }}
        >
          {subtitle}
        </div>
      )}
    </div>

    {logo && <Logo style={{ position: "absolute", left: 64, top: 44, opacity: 0.92 }} />}
  </AbsoluteFill>
);

/* ------------------------------------------------------------------ *
 * Варіант 1 — заголовок по центру суцільного теплого поля.
 *
 * Тут немає ні списку, ні розрізу: кадр займає одне кольорове поле, а
 * заголовок стоїть посередині на всю ширину — найбільший кегель із трьох
 * розкладок. Ринок показаний не рейтингом, а масою: назви лежать смугою по
 * низу, як титри, і повідомляють «їх багато», а не «ось перший». Температура
 * тепла (акцент → бурштин), тобто протилежна до холодного варіанта 0.
 * ------------------------------------------------------------------ */

/** Смуга по низу: ринок як маса, а не як рейтинг. */
const FIELD = ["MLflow", "W&B", "DVC", "ClearML", "Neptune", "Kubeflow", "SageMaker"];

const Variant1: React.FC<ThumbProps> = ({ title, subtitle, badge, accent, logo }) => (
  <AbsoluteFill style={{ backgroundColor: PLATE, overflow: "hidden" }}>
    <AbsoluteFill style={grid(C.white, 80, 0.05)} />

    {/* Поле на весь кадр. Воно і є композиція, тому не гаситься по центру:
        контраст заголовку дає обведення, а не темна коробка під ним. */}
    <AbsoluteFill
      style={{
        background: `radial-gradient(980px 820px at 22% 18%, ${withAlpha(accent, 0.85)}, transparent 66%),
           radial-gradient(940px 780px at 84% 84%, ${withAlpha(C.qwen, 0.8)}, transparent 66%),
           radial-gradient(760px 700px at 78% 16%, ${withAlpha(C.teal, 0.6)}, transparent 70%),
           linear-gradient(140deg, ${C.teal} 0%, #123037 46%, #2A2114 100%)`,
      }}
    />

    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        paddingBottom: 40,
      }}
    >
      {badge && (
        <div style={{ display: "flex" }}>
          <Badge text={badge} accent={accent} solid />
        </div>
      )}

      <Headline text={title} width={1160} height={330} align="center" outline />

      {subtitle && (
        <div
          style={{
            fontFamily: BOLD,
            fontWeight: 800,
            fontSize: 34,
            lineHeight: 1.1,
            color: C.white,
            textAlign: "center",
            background: "rgba(8,10,13,0.88)",
            borderRadius: 8,
            padding: "12px 26px",
          }}
        >
          {subtitle}
        </div>
      )}
    </div>

    {/* Титри ринку. Правий нижній кут лишається порожнім — там штамп Ютуба. */}
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 76,
        background: "rgba(8,10,13,0.92)",
        borderTop: `3px solid ${withAlpha(accent, 0.5)}`,
        display: "flex",
        alignItems: "center",
        gap: 26,
        padding: "0 44px",
        overflow: "hidden",
      }}
    >
      {FIELD.map((name, i) => (
        <div
          key={name}
          style={{
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 26,
            letterSpacing: 1,
            whiteSpace: "nowrap",
            color: i === 0 ? accent : withAlpha(C.gray, 0.8),
          }}
        >
          {name}
        </div>
      ))}
    </div>

    {logo && (
      <div
        style={{
          position: "absolute",
          right: 34,
          top: 30,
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
 * Варіант 2 — дуель угорі, заголовок смугою по низу.
 *
 * Верхні дві третини займає єдина розвилка, на якій фільм зупиняється
 * найдовше: MLflow і DVC виглядають конкурентами й відповідають на різні
 * питання. Фокус — угорі по центру, на гліфі VS, а не на тексті, як у
 * варіантах 0 і 1. Кольори розведені по сторонах: холодний бік проти теплого,
 * тобто температура тут не одна на кадр, а дві. Фон — кадр із фільму,
 * збільшений так, що весь дрібний набір виходить за межі кадру.
 * ------------------------------------------------------------------ */

const DUEL_TOP = 84;
const DUEL_H = 268;

const Duelist: React.FC<{
  name: string;
  note: string;
  color: string;
  left: number;
}> = ({ name, note, color, left }) => (
  <div
    style={{
      position: "absolute",
      left,
      top: DUEL_TOP,
      width: 470,
      height: DUEL_H,
      borderRadius: 16,
      background: "rgba(8,10,13,0.86)",
      border: `5px solid ${color}`,
      boxShadow: `0 0 70px ${withAlpha(color, 0.35)}`,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 14,
    }}
  >
    <div
      style={{
        fontFamily: BOLD,
        fontWeight: 800,
        fontSize: 88,
        letterSpacing: -2,
        lineHeight: 1,
        whiteSpace: "nowrap",
        color: C.white,
      }}
    >
      {name}
    </div>
    <div
      style={{
        fontFamily: MONO,
        fontWeight: 700,
        fontSize: 27,
        letterSpacing: 3,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        color,
      }}
    >
      {note}
    </div>
  </div>
);

const Variant2: React.FC<ThumbProps> = ({ title, subtitle, badge, accent, logo }) => (
  <AbsoluteFill style={{ backgroundColor: PLATE, overflow: "hidden" }}>
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img
        src={staticFile("thumb/top-mlops-tools-in-2026/act-04.png")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          // Кадр із фільму збільшений настільки, щоб дрібний моно набір із
          // нього вийшов за межі мініатюри: лишається сама сітка. На 1.9
          // підписи стадій ще читались і сперечалися з дуеллю.
          transform: "scale(3.4)",
        }}
      />
    </AbsoluteFill>

    <AbsoluteFill
      style={{
        background: `radial-gradient(680px 560px at 18% 26%, ${withAlpha(accent, 0.28)}, transparent 70%),
           radial-gradient(680px 560px at 84% 26%, ${withAlpha(C.qwen, 0.26)}, transparent 70%),
           linear-gradient(180deg, rgba(8,10,13,0.86) 0%, rgba(8,10,13,0.7) 30%, ${PLATE} 56%)`,
      }}
    />

    <Duelist name="MLflow" note="runs · registry" color={accent} left={60} />
    <Duelist name="DVC" note="data · pipelines" color={C.qwen} left={750} />

    {/* Гліф на шві. Він і є фокус кадру: два сусіди — не одне й те саме. */}
    <div
      style={{
        position: "absolute",
        left: 570,
        top: DUEL_TOP + DUEL_H / 2 - 70,
        width: 140,
        height: 140,
        borderRadius: 70,
        background: PLATE,
        border: `6px solid ${C.white}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: BOLD,
        fontWeight: 800,
        fontSize: 62,
        letterSpacing: -2,
        color: C.white,
        boxShadow: "0 0 60px rgba(0,0,0,0.85)",
      }}
    >
      VS
    </div>

    {/* Нижня третина — суцільна плашка на всю ширину. Правий нижній кут
        лишається порожнім: туди Ютуб штампує тривалість. */}
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 300,
        background: PLATE,
        borderTop: `7px solid ${accent}`,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 16,
        padding: "0 64px",
      }}
    >
      {(badge ?? subtitle) && (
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
          {badge ?? subtitle}
        </div>
      )}
      <Headline text={title} width={1000} height={170} min={34} />
    </div>

    {/* Логотип живе всередині нижньої плашки, праворуч від заголовка: угорі
        його ніде подіти, не наїхавши на дуель, а нижній правий кут зайнятий
        штампом тривалості. */}
    {logo && <Logo style={{ position: "absolute", right: 56, bottom: 172, opacity: 0.9 }} />}
  </AbsoluteFill>
);

export const Thumb: React.FC<ThumbProps> = (props) => {
  if (props.variant === 1) return <Variant1 {...props} />;
  if (props.variant === 2) return <Variant2 {...props} />;
  return <Variant0 {...props} />;
};
