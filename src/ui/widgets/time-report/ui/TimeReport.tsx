import type { MusicMode } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Note } from "@/shared/ui";
import { STEP_ORDER, STEP_TITLES } from "@/entities/step";
import { useEstimate } from "@/entities/stats";

/**
 * Скільки це триватиме — по кроках і разом.
 *
 * Числа не з голови й не з конфігу: це медіана десяти останніх прогонів,
 * поділена на довжину того відео й помножена на довжину цього. Майже все тут
 * лінійне за хвилинами готового відео — озвучка йде по секунді звуку, рендер
 * по кадру, — тож «скільки триває крок» без довжини відео питання не має.
 *
 * Медіана, а не середнє: вибірка мала, і один перерваний прогін зсунув би
 * середнє вдвічі. Поруч показано, на скількох прогонах побудовано число, —
 * два прогони це не статистика, і видно це має бути відразу.
 */
export function TimeReport({
  targetSec,
  musicMode,
}: {
  targetSec: number;
  musicMode: MusicMode;
}) {
  const { data, isPending } = useEstimate(targetSec, musicMode);

  if (isPending) return <Note>рахую…</Note>;
  if (!data) return <Note>статистики ще немає</Note>;

  const byKey = new Map(data.steps.map((s) => [s.key, s]));

  // Нуль — це відповідь, а не її відсутність: вибір готового треку з каталогу
  // справді займає нуль секунд. Плутати його з «не міряли» не можна.
  const time = (sec: number | null | undefined) =>
    sec === null || sec === undefined ? "—" : fmt.span(sec);
  const measured = data.steps.filter((s) => s.runs > 0).length;

  if (measured === 0) {
    return <Note>жоден крок ще не проходив до кінця — міряти нема що</Note>;
  }

  return (
    <>
      <table className="times">
        <thead>
          <tr>
            <th>Крок</th>
            <th className="num">Прогноз</th>
            <th className="num">с / хв відео</th>
            <th className="num">Прогонів</th>
          </tr>
        </thead>
        <tbody>
          {STEP_ORDER.map((key) => {
            const stat = byKey.get(key);
            return (
              <tr key={key} className={stat?.runs ? undefined : "unknown"}>
                <td>{STEP_TITLES[key]}</td>
                <td className="num">{time(stat?.estimateSec)}</td>
                <td className="num">{stat?.perMinute ?? "—"}</td>
                <td className="num">{stat?.runs || "—"}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>Разом</td>
            <td className="num">{time(data.totalSec)}</td>
            <td colSpan={2} />
          </tr>
        </tfoot>
      </table>

      <Note>
        Медіана {measured === STEP_ORDER.length ? "" : `${measured} з ${STEP_ORDER.length} кроків, `}
        по останніх прогонах. Кроки без жодного завершеного прогону в суму не входять —
        справжній час буде більший.
      </Note>
    </>
  );
}
