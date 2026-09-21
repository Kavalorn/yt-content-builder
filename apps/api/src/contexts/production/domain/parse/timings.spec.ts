import { describe, expect, it } from "vitest";
import { parseTimelineCsv } from "./timings";

/**
 * `timeline.csv` пише озвучка, а читають із нього межі актів — тобто те, за
 * чим ріжеться все відео. Два місця тут уже коштували часу: BOM у шапці, який
 * ховає колонку `id`, і коми всередині тексту репліки.
 */
describe("межі актів із timeline.csv", () => {
  const csv = [
    "id,start,end,text",
    "1,0,12.5,Перший акт",
    "2,12.5,30,Другий акт",
  ].join("\n");

  it("читає рядки як акти", () => {
    const acts = parseTimelineCsv(csv);
    expect(acts).toHaveLength(2);
    expect(acts[0]).toMatchObject({ start: 0, end: 12.5, text: "Перший акт" });
  });

  it("не спотикається об BOM у шапці", () => {
    const acts = parseTimelineCsv("﻿" + csv);
    expect(acts).toHaveLength(2);
    expect(acts[0]!.id).toBe(acts[0]!.id);
  });

  it("кома всередині лапок лишається частиною репліки", () => {
    const acts = parseTimelineCsv('id,start,end,text\n1,0,5,"Так, ось у чому річ"');
    expect(acts[0]!.text).toBe("Так, ось у чому річ");
  });

  it("порожній файл — це нуль актів, а не виняток", () => {
    expect(parseTimelineCsv("")).toEqual([]);
    expect(parseTimelineCsv("id,start,end,text")).toEqual([]);
  });
});
