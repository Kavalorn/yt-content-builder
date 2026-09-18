/*
 * Regenerates src/fonts-data.ts from the woff2 files in public/brand.
 *
 * The fonts are inlined as base64 rather than loaded at render time. The reason
 * is in src/fonts.ts: loadFont() wraps FontFace.load() in a delayRender(), and
 * during a long render one browser tab reliably left that promise unsettled, so
 * the render died on a "Loading font" timeout. A CSS rule over a data: URI has
 * no promise to hang on.
 *
 *   node scripts/embed-fonts.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

const FONTS = [
  { name: "rockRegularWoff2", file: "rock.woff2" },
  { name: "rockBoldWoff2", file: "rockb.woff2" },
  // Montserrat ExtraBold — the headline face for thumbnails. Two subsets,
  // because the brand face (Rockwell) has zero Cyrillic glyphs and Ukrainian
  // headlines were falling through to the browser's default serif.
  { name: "displayLatinWoff2", file: "montserrat-800-latin.woff2" },
  { name: "displayCyrillicWoff2", file: "montserrat-800-cyrillic.woff2" },
];

const lines = [
  "// GENERATED FILE — do not edit by hand.",
  "// Regenerate with: node scripts/embed-fonts.mjs",
  "",
];

for (const font of FONTS) {
  const bytes = readFileSync(path.join(ROOT, "public", "brand", font.file));
  lines.push(
    `export const ${font.name} =`,
    `  "data:font/woff2;base64,${bytes.toString("base64")}";`,
    "",
  );
}

const out = path.join(ROOT, "src", "fonts-data.ts");
writeFileSync(out, lines.join("\n"), "utf8");
console.log(`${out}: ${FONTS.length} fonts, ${(lines.join("\n").length / 1024) | 0} KB`);
