import { describe, expect, it } from "vitest";
import { LogoSources } from "./logo-sources";

/** Іконка з головної сторінки — запасне джерело знаку, коли ні Simple Icons, ні Wikidata його не мають. */
describe("іконки сайту", () => {
  it("SVG — першою, далі найбільший растр, одноколірна маска — останньою; .ico і дрібноту — геть", () => {
    const html = `
      <link rel="icon" href="/favicon.ico">
      <link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png">
      <link rel="apple-touch-icon" href="/apple.png">
      <link rel='icon' sizes="512x512" href='https://cdn.example.com/icon-512.png'>
      <link rel="mask-icon" href="/mask.svg" color="#000">
      <link href="/logo.svg" rel="icon" type="image/svg+xml">
      <link rel="stylesheet" href="/site.css">`;
    expect(LogoSources.icons(html, "https://brand.example/")).toEqual([
      "https://brand.example/logo.svg",
      "https://cdn.example.com/icon-512.png",
      "https://brand.example/apple.png",
      "https://brand.example/mask.svg",
    ]);
  });

  it("ширина PNG — із заголовка; не PNG — невідомо", () => {
    const png = Buffer.alloc(24);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png);
    png.writeUInt32BE(180, 16);
    expect(LogoSources.pngWidth(png)).toBe(180);
    expect(LogoSources.pngWidth(Buffer.from("<svg></svg>"))).toBeNull();
  });
});
