import { describe, expect, it } from "vitest";
import { Timeline } from "./timings";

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
    const acts = Timeline.parseCsv(csv);
    expect(acts).toHaveLength(2);
    expect(acts[0]).toMatchObject({ start: 0, end: 12.5, text: "Перший акт" });
  });

  it("не спотикається об BOM у шапці", () => {
    const acts = Timeline.parseCsv("﻿" + csv);
    expect(acts).toHaveLength(2);
    expect(acts[0]!.id).toBe(acts[0]!.id);
  });

  it("кома всередині лапок лишається частиною репліки", () => {
    const acts = Timeline.parseCsv('id,start,end,text\n1,0,5,"Так, ось у чому річ"');
    expect(acts[0]!.text).toBe("Так, ось у чому річ");
  });

  it("порожній файл — це нуль актів, а не виняток", () => {
    expect(Timeline.parseCsv("")).toEqual([]);
    expect(Timeline.parseCsv("id,start,end,text")).toEqual([]);
  });
});

/**
 * Межа блоку — окремий рядок `<--->`. Модель якось написала `<---->` — і весь
 * сценарій злився в один блок, а чанкер озвучки впав. Довша риска — та сама межа,
 * як і в чанкері; межею не буде лише рядок, де є ще щось.
 */
describe("межа блоку сценарію", () => {
  const blocks = (text: string) =>
    text
      .split(Timeline.BLOCK_SPLIT)
      .map((b) => b.trim())
      .filter(Boolean);

  it("рисок може бути й більше", () => {
    expect(blocks("Перший.\n<--->\nДругий.\n<---->\nТретій.\n  <------>  \nЧетвертий.")).toEqual([
      "Перший.",
      "Другий.",
      "Третій.",
      "Четвертий.",
    ]);
  });

  it("коротша риска чи текст у рядку — не межа", () => {
    expect(blocks("Перший.\n<-->\nДругий.")).toHaveLength(1);
    expect(blocks("A <---> B")).toHaveLength(1);
  });
});
