import { describe, expect, it } from "vitest";
import { PersonHandle } from "./handle";

describe("PersonHandle.parse", () => {
  it.each([
    ["karpathy", "karpathy"],
    ["@karpathy", "karpathy"],
    ["  @_akhaliq ", "_akhaliq"],
    ["https://x.com/karpathy", "karpathy"],
    ["x.com/simonw?lang=en", "simonw"],
    ["https://twitter.com/fchollet/status/2051370269445615965", "fchollet"],
    ["https://mobile.x.com/DrJimFan", "DrJimFan"],
    ["www.x.com/emollick/", "emollick"],
  ])("%s → %s", (raw, handle) => {
    expect(PersonHandle.parse(raw)).toEqual({ platform: "x", handle });
  });

  it.each([
    [""],
    ["@"],
    ["too_long_handle_123"],
    ["two words"],
    ["https://x.com/home"],
    ["https://x.com/i/flow/login"],
    ["https://github.com/karpathy"],
    ["home"],
  ])("%s — не людина", (raw) => {
    expect(PersonHandle.parse(raw)).toBeNull();
  });

  it("id не розрізняє регістр, адреса — як написала людина", () => {
    const ref = { platform: "x" as const, handle: "DrJimFan" };
    expect(PersonHandle.id(ref)).toBe("x:drjimfan");
    expect(PersonHandle.profileUrl(ref)).toBe("https://x.com/DrJimFan");
  });
});
