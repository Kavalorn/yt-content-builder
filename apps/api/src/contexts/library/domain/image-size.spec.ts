import { describe, expect, it } from "vitest";
import { ImageSize } from "./image-size";

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));
const be16 = (n: number) => [n >> 8, n & 0xff];
const be32 = (n: number) => [n >>> 24, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
const le16 = (n: number) => [n & 0xff, n >> 8];
const le24 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff];

describe("ImageSize.parse", () => {
  it("пікселі через x чи ×", () => {
    expect(ImageSize.parse("1280x720")).toEqual({ width: 1280, height: 720 });
    expect(ImageSize.parse(" 1920 × 1080 ")).toEqual({ width: 1920, height: 1080 });
  });

  it("ярус, сміття й нереальні розміри — не пікселі", () => {
    expect(ImageSize.parse("2K")).toBeNull();
    expect(ImageSize.parse("1280x")).toBeNull();
    expect(ImageSize.parse("10x10")).toBeNull();
    expect(ImageSize.parse("20000x720")).toBeNull();
    expect(ImageSize.parse(1280)).toBeNull();
  });
});

describe("ImageSize.sameAspect", () => {
  it("сітка постачальника — та сама пропорція, квадрат замість 16:9 — ні", () => {
    expect(ImageSize.sameAspect({ width: 1232, height: 864 }, { width: 1000, height: 700 })).toBe(true);
    expect(ImageSize.sameAspect({ width: 1376, height: 768 }, { width: 1280, height: 720 })).toBe(true);
    expect(ImageSize.sameAspect({ width: 1024, height: 1024 }, { width: 1280, height: 720 })).toBe(false);
    expect(ImageSize.sameAspect({ width: 1536, height: 1024 }, { width: 1280, height: 720 })).toBe(false);
  });
});

describe("ImageSize.read", () => {
  it("PNG — з IHDR", () => {
    const png = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], be32(13), "IHDR", be32(1280), be32(720));
    expect(ImageSize.read(png)).toEqual({ width: 1280, height: 720 });
  });

  it("JPEG — з маркера SOF після APP0 і таблиць", () => {
    const app0 = [0xff, 0xe0, ...be16(16), ...new Array<number>(14).fill(0)];
    const dht = [0xff, 0xc4, ...be16(4), 0, 0];
    const sof = [0xff, 0xc0, ...be16(17), 8, ...be16(864), ...be16(1232), 3];
    expect(ImageSize.read(bytes([0xff, 0xd8], app0, dht, sof, new Array<number>(12).fill(0)))).toEqual({
      width: 1232,
      height: 864,
    });
  });

  it("WebP — усі три різновиди", () => {
    const riff = (chunk: string, body: number[]) => bytes("RIFF", [0, 0, 0, 0], "WEBP", chunk, body, new Array<number>(16).fill(0));
    // VP8: ширина й висота — з 26-го байта, по 14 біт.
    const lossy = riff("VP8 ", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le16(1280), ...le16(720)]);
    expect(ImageSize.read(lossy)).toEqual({ width: 1280, height: 720 });

    // VP8L: 14 біт ширини−1 і 14 біт висоти−1, упаковані з 21-го байта.
    const w = 1279;
    const h = 719;
    const packed = [w & 0xff, ((w >> 8) & 0x3f) | ((h & 0x03) << 6), (h >> 2) & 0xff, (h >> 10) & 0x0f];
    const lossless = riff("VP8L", [0, 0, 0, 0, 0x2f, ...packed]);
    expect(ImageSize.read(lossless)).toEqual({ width: 1280, height: 720 });

    const extended = riff("VP8X", [0, 0, 0, 0, 0, 0, 0, 0, ...le24(1919), ...le24(1079)]);
    expect(ImageSize.read(extended)).toEqual({ width: 1920, height: 1080 });
  });

  it("SVG і сміття — невідомо", () => {
    expect(ImageSize.read(bytes("<svg xmlns='http://www.w3.org/2000/svg'></svg>"))).toBeNull();
    expect(ImageSize.read(new Uint8Array(3))).toBeNull();
  });
});
