import { describe, expect, it } from "vitest";
import { RemoteImage } from "./remote-image";

const bytes = (...parts: (number[] | string)[]) =>
  Buffer.concat(parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))));

describe("RemoteImage.kind", () => {
  it("тип — за вмістом", () => {
    expect(RemoteImage.kind(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]))).toBe(".png");
    expect(RemoteImage.kind(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe(".jpg");
    expect(RemoteImage.kind(bytes("RIFF", [1, 2, 3, 4], "WEBPVP8 "))).toBe(".webp");
  });

  it("svg — і з прологом, коментарем та doctype перед ним", () => {
    expect(RemoteImage.kind(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe(".svg");
    expect(
      RemoteImage.kind(
        Buffer.from(
          '﻿<?xml version="1.0"?>\n<!-- Generator: Illustrator -->\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "x">\n<svg>',
        ),
      ),
    ).toBe(".svg");
  });

  it("сторінка з svg усередині, gif і avif — не картинка набору", () => {
    expect(RemoteImage.kind(Buffer.from("<!DOCTYPE html><html><body><svg></svg>"))).toBeNull();
    expect(RemoteImage.kind(bytes("GIF89a"))).toBeNull();
    expect(RemoteImage.kind(bytes([0, 0, 0, 0x1c], "ftypavif"))).toBeNull();
  });
});

describe("RemoteImage.fileName", () => {
  const name = (url: string, hint = "", ext: ".svg" | ".png" = ".png") => RemoteImage.fileName(new URL(url), hint, ext);

  it("ім'я з адреси, коли там файл; розширення — за вмістом", () => {
    expect(name("https://cdn.x.com/brand/openai-logo.svg?v=3", "OpenAI", ".svg")).toBe("openai-logo.svg");
    expect(name("https://cdn.x.com/Claude%20Logo.png")).toBe("Claude Logo.png");
    expect(name("https://cdn.x.com/logo.webp", "", ".png")).toBe("logo.png");
  });

  it("адреса без файлу — підпис картинки, далі що лишилось", () => {
    expect(name("https://encrypted-tbn0.gstatic.com/images?q=tbn:abc", "Anthropic logo")).toBe("Anthropic logo.png");
    expect(name("https://img.x.com/i/abc123")).toBe("abc123.png");
    expect(name("https://www.example.com/")).toBe("example.com.png");
  });

  it("недозволене в імені файлу вичищається, довге — обрізається", () => {
    expect(name("https://x.com/p", 'A/B: "C" <D>?')).toBe("A B C D.png");
    expect(name("https://x.com/p", "a".repeat(200))).toBe(`${"a".repeat(60)}.png`);
    expect(name("https://x.com/p", "...")).toBe("image.png");
  });
});
