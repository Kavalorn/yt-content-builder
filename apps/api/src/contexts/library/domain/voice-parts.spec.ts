import { describe, expect, it } from "vitest";
import { VoiceParts, type VoiceTake } from "@ycb/contracts";

/** Абзац рівно на `chars` знаків, що закінчує речення. */
const para = (chars: number, word = "word") => {
  let text = "";
  while (text.length < chars - 1) text += `${word} `;
  return `${text.slice(0, chars - 1).trimEnd()}.`;
};

const take = (over: Partial<VoiceTake>): VoiceTake => ({
  path: "x.mp3",
  model: "fish-audio/s2.1-pro-free:free",
  text: para(1000),
  voice: null,
  durationSec: 80,
  bytes: 1,
  cost: 0,
  estimate: 0,
  createdAt: 0,
  ...over,
});

describe("VoiceParts", () => {
  it("частини — між рядками-межами, як у чанкера; порожні відпадають", () => {
    expect(VoiceParts.blocks("Перша.\n<--->\nДруга.\r\n  <------>  \r\n\n<--->\nТретя.")).toEqual([
      "Перша.",
      "Друга.",
      "Третя.",
    ]);
    expect(VoiceParts.chars("Ab.\n<--->\nCd.")).toBe(6);
  });

  it("ріже між абзацами на частини по півтори-дві хвилини", () => {
    // 10 абзаців по 28 с при 10 зн/с — 282 с: три частини, жодна не довша за 2 хв.
    const text = Array.from({ length: 10 }, (_, i) => para(280, `w${i}`)).join("\n\n");
    const out = VoiceParts.split(text, 10);
    const parts = VoiceParts.blocks(out);
    expect(parts.length).toBe(3);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(1200);
    // Текст не змінився — лише додались межі.
    expect(parts.join("\n\n")).toBe(text);
  });

  it("не лишає куцого хвоста: частини рівні, а не 3+3+3+1 абзац", () => {
    // По 30 с: чотири абзаци вже не влазять у дві хвилини, тож частин чотири — і рівних.
    const text = Array.from({ length: 10 }, () => para(300)).join("\n\n");
    const parts = VoiceParts.blocks(VoiceParts.split(text, 10));
    expect(parts.length).toBe(4);
    for (const p of parts) expect(p.length).toBeGreaterThanOrEqual(602);
  });

  it("межі, що вже стоять, лишаються, і повторне натискання нічого не міняє", () => {
    const text = `${para(400)}\n\n<--->\n\n${Array.from({ length: 8 }, () => para(300)).join("\n\n")}`;
    const once = VoiceParts.split(text, 10);
    expect(VoiceParts.blocks(once)[0]).toBe(para(400));
    expect(VoiceParts.split(once, 10)).toBe(once);
  });

  it("після рядка без кінця речення — заголовка — межі не буває", () => {
    const chapter = (n: number) => `Chapter ${n}: Title\n${para(560)}\n${para(560)}`;
    const out = VoiceParts.split([1, 2, 3].map(chapter).join("\n"), 10);
    for (const p of VoiceParts.blocks(out)) expect(p).not.toMatch(/Title$/);
  });

  it("межа охочіше лягає перед заголовком, ніж посеред розділу", () => {
    // Рівний поділ різав би перед сьомим абзацом першого розділу (924 + 924);
    // перед «Chapter 2» — 1075 + 773, на чверть від рівного, і це краще.
    const chapter = (n: number, paras: number) =>
      [`Chapter ${n}: Title`, ...Array.from({ length: paras }, () => para(150))].join("\n");
    const parts = VoiceParts.blocks(VoiceParts.split(`${chapter(1, 7)}\n${chapter(2, 5)}`, 10));
    expect(parts).toHaveLength(2);
    expect(parts[1]).toMatch(/^Chapter 2: Title\n/);
  });

  it("абзац, довший за частину, ріжеться між реченнями, а не посеред", () => {
    const sentence = "This sentence is exactly fifty characters long ok.";
    const text = Array.from({ length: 60 }, () => sentence).join(" ");
    const parts = VoiceParts.blocks(VoiceParts.split(text, 10));
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.endsWith(".")).toBe(true);
  });

  it("частину, яку модель не встигає, ділить на рівні шматки між реченнями", () => {
    const sentence = "This sentence is exactly fifty characters long ok.";
    const text = Array.from({ length: 9 }, () => sentence).join(" ");
    const pieces = VoiceParts.pieces(text, 315);
    expect(pieces).toHaveLength(2);
    for (const p of pieces) expect(p.length).toBeLessThanOrEqual(315);
    expect(pieces.join(" ")).toBe(text);
    // Влазить — лишається цілою; одне довге речення не ріжеться.
    expect(VoiceParts.pieces(text, 1000)).toEqual([text]);
    expect(VoiceParts.pieces("word ".repeat(100).trim(), 100)).toHaveLength(1);
  });

  it("темп — з записів цієї моделі цим голосом і швидкістю; немає — число каналу", () => {
    const of = { model: "fish-audio/s2.1-pro-free:free", voice: null, clone: "Julia_teacher", speed: null };
    const takes = [
      take({ clone: "Julia_teacher", durationSec: 80 }),
      take({ clone: "Julia_teacher", durationSec: 120, text: para(1500) }),
      // Не той клон, не та швидкість, закороткий — не рахуються.
      take({ clone: "daniil", durationSec: 10 }),
      take({ clone: "Julia_teacher", speed: 0.5, durationSec: 10 }),
      take({ clone: "Julia_teacher", text: "Hi.", durationSec: 0.4 }),
    ];
    expect(VoiceParts.pace(takes, of)).toEqual({ charsPerSec: 2500 / 200, measured: true });
    expect(VoiceParts.pace([], { ...of, speed: 0.8 })).toEqual({ charsPerSec: 17.5 * 0.8, measured: false });
  });

  it("у запису по частинах темп рахується без пауз між ними", () => {
    const parts = [
      { index: 1, text: "", path: "", start: 0, end: 50, ratio: 1, problems: [], attempts: 1, createdAt: 0 },
      { index: 2, text: "", path: "", start: 50.75, end: 100.75, ratio: 1, problems: [], attempts: 1, createdAt: 0 },
    ];
    const of = { model: "fish-audio/s2.1-pro-free:free", voice: null, clone: null, speed: null };
    expect(VoiceParts.pace([take({ durationSec: 100.75, parts })], of).charsPerSec).toBe(10);
  });
});
