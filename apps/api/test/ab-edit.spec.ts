import { beforeAll, describe, expect, it } from "vitest";
import { prepareDb } from "./harness";

/**
 * Набір A/B-тесту правиться і після вивантаження: у Studio його однаково
 * переносять руками. Перевіряється, що обмін місцями везе з варіантом і
 * картинку, і назву, і вже записаний підсумок.
 */

type Service = import("../src/contexts/publishing/application/ab-tests/ab-test.service").AbTestService;

let tests: Service;

beforeAll(async () => {
  await prepareDb();
  const { db } = await import("../src/platform/database/connection");
  const { AbTestRepository } = await import("../src/contexts/publishing/infrastructure/persistence/ab-test.repository");
  const { AbTestService } = await import("../src/contexts/publishing/application/ab-tests/ab-test.service");
  const repo = new AbTestRepository(db);
  repo.save({
    videoId: "vid",
    jobId: "job",
    channelId: "UC",
    createdAt: 1,
    thumbs: [
      { path: "/a.jpg", print: "aa" },
      { path: "/b.jpg", print: "bb" },
      { path: "/c.jpg", print: "cc" },
    ],
    titles: ["Головна", "", "Третя"],
    launchedAt: 2,
    checkedAt: 3,
    problem: null,
    decidedAt: 3,
    keptThumb: 2,
    keptTitle: 2,
  });
  tests = new AbTestService(repo, {} as never);
});

describe("правка набору A/B-тесту", () => {
  it("обмін міняє картинку з назвою і везе підсумок за варіантом", () => {
    const test = tests.swap("vid", 0, 2);
    expect(test.thumbs).toEqual(["/c.jpg", "/b.jpg", "/a.jpg"]);
    expect(test.titles).toEqual(["Третя", "Головна", "Головна"]);
    expect(test.keptThumb).toBe(0);
    expect(test.keptTitle).toBe(0);
  });

  it("назви переписуються цілим набором", () => {
    const test = tests.retitle("vid", ["Нова", "", "Інша"]);
    expect(test.titles).toEqual(["Нова", "", "Інша"]);
    expect(test.decidedAt).toBe(3);
  });

  it("без назви A і з чужими номерами — відмова", () => {
    expect(() => tests.retitle("vid", ["", "B", "C"])).toThrow(/назва/);
    expect(() => tests.swap("vid", 1, 1)).toThrow(/варіантів/);
    expect(() => tests.swap("vid", 0, 3)).toThrow(/варіантів/);
  });
});
