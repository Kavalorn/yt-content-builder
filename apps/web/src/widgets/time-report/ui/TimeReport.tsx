import type { MusicMode } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  InfoTip,
  Note,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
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
export function TimeReport({ targetSec, musicMode }: { targetSec: number; musicMode: MusicMode }) {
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
    <div className="grid gap-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Крок</TableHead>
            <TableHead className="text-right">Прогноз</TableHead>
            <TableHead className="text-right">с / хв відео</TableHead>
            <TableHead className="text-right">Прогонів</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {STEP_ORDER.map((key) => {
            const stat = byKey.get(key);
            return (
              <TableRow key={key} className={cn(!stat?.runs && "text-muted-foreground/60")}>
                <TableCell>{STEP_TITLES[key]}</TableCell>
                <TableCell className="text-right tabular-nums">{time(stat?.estimateSec)}</TableCell>
                <TableCell className="text-right tabular-nums">{stat?.perMinute ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{stat?.runs || "—"}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Разом</TableCell>
            <TableCell className="text-right tabular-nums">{time(data.totalSec)}</TableCell>
            <TableCell colSpan={2} />
          </TableRow>
        </TableFooter>
      </Table>

      <Note className="flex items-center gap-1">
        медіана останніх прогонів
        {measured === STEP_ORDER.length ? "" : ` · виміряно ${measured} з ${STEP_ORDER.length} кроків`}
        {measured < STEP_ORDER.length && (
          <InfoTip>
            Кроки без жодного завершеного прогону в суму не входять — справжній час буде більший.
          </InfoTip>
        )}
      </Note>
    </div>
  );
}
