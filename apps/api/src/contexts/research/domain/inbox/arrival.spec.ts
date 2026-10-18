import { describe, expect, it } from "vitest";
import { InboxArrival } from "./arrival";

const DAY = 86_400_000;
const ON = 1_000 * DAY;

describe("що з підписок нове", () => {
  it("без дзвіночка — нічого", () => {
    expect(InboxArrival.isNew({ publishedAt: ON, firstSeen: ON + 1 }, null)).toBe(false);
  });

  it("побачене до дзвіночка чи в ту ж мить — не нове", () => {
    expect(InboxArrival.isNew({ publishedAt: ON - DAY, firstSeen: ON - 1 }, ON)).toBe(false);
    expect(InboxArrival.isNew({ publishedAt: ON - DAY, firstSeen: ON }, ON)).toBe(false);
  });

  it("свіже після дзвіночка — нове, і пропущене за вихідні теж", () => {
    expect(InboxArrival.isNew({ publishedAt: ON, firstSeen: ON + 60_000 }, ON)).toBe(true);
    expect(InboxArrival.isNew({ publishedAt: ON - 3 * DAY, firstSeen: ON + 60_000 }, ON)).toBe(true);
  });

  it("давнє, яке обхід приніс заново, — не нове", () => {
    expect(InboxArrival.isNew({ publishedAt: ON - 40 * DAY, firstSeen: ON + 60_000 }, ON)).toBe(false);
    expect(
      InboxArrival.isNew({ publishedAt: ON + 60_000 - InboxArrival.MAX_LAG_MS - 1, firstSeen: ON + 60_000 }, ON),
    ).toBe(false);
  });
});
