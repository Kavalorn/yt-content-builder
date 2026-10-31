import { describe, expect, it } from "vitest";
import { enhanceFragment } from "./enhance-models";

describe("enhanceFragment", () => {
  it("порожні межі — увесь запис", () => {
    expect(enhanceFragment(undefined, undefined, 60)).toEqual({ from: 0, to: null });
    expect(enhanceFragment("", "", null)).toEqual({ from: 0, to: null });
  });

  it("кінець за межею запису — до кінця", () => {
    expect(enhanceFragment(10, 90, 60)).toEqual({ from: 10, to: null });
    expect(enhanceFragment(10, 30, 60)).toEqual({ from: 10, to: 30 });
  });

  it("невідома тривалість — межі як є", () => {
    expect(enhanceFragment(5, 500, null)).toEqual({ from: 5, to: 500 });
  });

  it("відмовляє в неможливому фрагменті", () => {
    expect(() => enhanceFragment(-1, null, 60)).toThrow();
    expect(() => enhanceFragment(20, 10, 60)).toThrow();
    expect(() => enhanceFragment(20, 20, 60)).toThrow();
    expect(() => enhanceFragment(70, null, 60)).toThrow(/коротший/);
    expect(() => enhanceFragment("abc", null, 60)).toThrow();
  });
});
