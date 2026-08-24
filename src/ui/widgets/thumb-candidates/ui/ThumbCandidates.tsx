import { fileUrl } from "@/shared/api";
import { Note } from "@/shared/ui";
import { useThumbBench } from "@/entities/catalog";

/**
 * Кандидати останнього прогону.
 *
 * Поруч із великим кадром — той самий файл у справжніх розмірах стрічки: 360
 * пікселів це картка на десктопі, 210 — сітка рекомендацій, 168 — телефон.
 * Це не прикраса, а єдиний чесний тест: макет, який на весь екран виглядає
 * стильно, у стрічці часто перетворюється на сіру пляму, і побачити це треба
 * тут, а не після публікації.
 */
const SIZES = [360, 210, 168];

export function ThumbCandidates() {
  const { data: bench } = useThumbBench();
  const candidates = bench?.candidates ?? [];

  if (candidates.length === 0) {
    return (
      <Note>
        Поки порожньо. Напишіть заголовок ліворуч і натисніть «Намалювати» — Клод складе
        композицію, Remotion її відрендерить.
      </Note>
    );
  }

  // Ключ із мітки часу: файли перезаписуються під тими самими іменами, і без
  // цього браузер показував би попередній прогін.
  const version = bench?.finishedAt ?? bench?.startedAt ?? 0;

  return (
    <div className="grid gap-4">
      {candidates.map((src, i) => (
        <div className="grid gap-2" key={src}>
          <img
            src={`${fileUrl(src)}&v=${version}`}
            alt={`варіант ${i + 1}`}
            className="w-full rounded-md border"
          />

          <div className="flex flex-wrap items-end justify-between gap-3">
            <span className="text-muted-foreground text-xs">варіант {i + 1}</span>
            <span className="flex items-end gap-2">
              {SIZES.map((w) => (
                <img
                  key={w}
                  style={{ width: w / 2 }}
                  src={`${fileUrl(src)}&v=${version}`}
                  alt={`${w} пікселів завширшки`}
                  title={`${w} px — ${w === 168 ? "телефон" : w === 210 ? "сітка" : "картка"}`}
                  className="rounded-xs border"
                />
              ))}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
