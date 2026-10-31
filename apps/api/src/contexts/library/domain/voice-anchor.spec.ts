import { describe, expect, it } from "vitest";
import { VoiceAnchorRules } from "./voice-anchor";

const daniil =
  "Hey everyone, welcome back. Today we're looking at how to deploy local AI models, and why bridging software architecture with custom hardware opens up a whole new level of control. Let's dive right into the code.";

describe("VoiceAnchorRules.nameProblem", () => {
  it("приймає імена наявних голосів і кирилицю", () => {
    for (const name of ["daniil", "Julia_teacher", "it_narrator_v1", "Даня", "voice-2.1"]) {
      expect(VoiceAnchorRules.nameProblem(name)).toBeNull();
    }
  });

  it("не пускає шляхи, крапку на початку й порожнє", () => {
    for (const name of ["", "..", ".hidden", "a/b", "a\\b", "../config", "з пробілом"]) {
      expect(VoiceAnchorRules.nameProblem(name)).not.toBeNull();
    }
  });

  it("обмежує довжину", () => {
    expect(VoiceAnchorRules.nameProblem("a".repeat(41))).toMatch(/довше/);
  });
});

describe("VoiceAnchorRules.recordingProblem", () => {
  it("пропускає запис наявного голосу: 13 с, 212 символів", () => {
    expect(VoiceAnchorRules.recordingProblem(13, daniil)).toBeNull();
  });

  it("ловить текст, що не від цього запису", () => {
    expect(VoiceAnchorRules.recordingProblem(4, daniil)).toMatch(/не схожий/);
    expect(VoiceAnchorRules.recordingProblem(60, "Hello there.")).toMatch(/не схожий/);
  });

  it("тримає межі тривалості", () => {
    expect(VoiceAnchorRules.recordingProblem(2, "Hi there, friends.")).toMatch(/коротший/);
    expect(VoiceAnchorRules.recordingProblem(121, daniil.repeat(9))).toMatch(/довший/);
  });

  it("вимагає текст", () => {
    expect(VoiceAnchorRules.recordingProblem(10, "")).toMatch(/немає тексту/);
  });
});

describe("VoiceAnchorRules.textProblem", () => {
  it("звіряє виправлений текст із тривалістю наявного запису", () => {
    expect(VoiceAnchorRules.textProblem(13, daniil)).toBeNull();
    expect(VoiceAnchorRules.textProblem(13, "Hello there.")).toMatch(/не схожий/);
  });

  it("без тривалості перевіряє лише сам текст", () => {
    expect(VoiceAnchorRules.textProblem(null, "Hello there.")).toBeNull();
    expect(VoiceAnchorRules.textProblem(null, "")).toMatch(/немає тексту/);
    expect(VoiceAnchorRules.textProblem(null, "a".repeat(3001))).toMatch(/довший/);
  });
});

describe("VoiceAnchorRules.isGoodLength", () => {
  it("6–18 с — перевірений діапазон", () => {
    expect(VoiceAnchorRules.isGoodLength(11.6)).toBe(true);
    expect(VoiceAnchorRules.isGoodLength(91)).toBe(false);
    expect(VoiceAnchorRules.isGoodLength(4)).toBe(false);
  });
});
