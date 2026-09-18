import {
  displayCyrillicWoff2,
  displayLatinWoff2,
  rockBoldWoff2,
  rockRegularWoff2,
} from "./fonts-data";

export const fontRegular = "SheltSoftSans";
export const fontBold = "SheltSoftSansBold";

/**
 * Дисплейний шрифт — Montserrat ExtraBold, дві підмножини.
 *
 * Бренд-шрифт латинський: у ньому рівно нуль кириличних гліфів, тож український
 * заголовок падав у типовий serif браузера, і в одному рядку виходило два різні
 * шрифти. Для мініатюр це не косметика — їх дивляться завширшки 168 пікселів, і
 * читається там лише важка накреслення з великим очком.
 */
export const fontDisplay = "ChannelDisplay";

/**
 * The brand fonts are registered through a plain CSS @font-face rule rather
 * than @remotion/fonts.
 *
 * `loadFont()` wraps `FontFace.load()` in a `delayRender()`. During a render
 * one of the browser tabs reliably left that promise unsettled, so the handle
 * was never cleared and the render died on a "Loading font" timeout — always
 * about two minutes in, which is why short test renders looked fine and only
 * the full one failed. It happened with a data: URI too, so it was never about
 * fetching the file.
 *
 * A CSS rule has no promise to hang on, and the font data is embedded in the
 * bundle (see ./fonts-data.ts), so there is nothing to wait for: no network
 * request, no delayRender handle. `font-display: block` keeps text from being
 * painted in a fallback face.
 */
const FONT_FACES = `
@font-face {
  font-family: "${fontRegular}";
  src: url("${rockRegularWoff2}") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: "${fontBold}";
  src: url("${rockBoldWoff2}") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: "${fontDisplay}";
  src: url("${displayLatinWoff2}") format("woff2");
  font-weight: 800;
  font-style: normal;
  font-display: block;
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA,
    U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+2074, U+20AC, U+2122, U+2191,
    U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: "${fontDisplay}";
  src: url("${displayCyrillicWoff2}") format("woff2");
  font-weight: 800;
  font-style: normal;
  font-display: block;
  unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116;
}
`;

const STYLE_ID = "brand-fonts";

if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) {
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = FONT_FACES;
  document.head.appendChild(style);
}
