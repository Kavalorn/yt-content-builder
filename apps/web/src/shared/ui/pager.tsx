import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "./button";
import { Note } from "./note";
import { Segmented } from "./segmented";

/**
 * Гортання довгого списку — і розмір сторінки поруч із ним. Дошка трендів і
 * стрічка новин гортаються однаково.
 *
 * Сторінками, а не «показати ще», і причина не в звичці: такий список читають
 * згори вниз рівно доти, доки не набридне, і нескінченний список позбавляє
 * єдиного орієнтира — чи далеко ще до кінця. «21–40 з 87» відповідає на це
 * одразу, а заразом каже, чи взагалі варто гортати далі: якщо після двадцятого
 * рядка множники вже нижче за одиницю, там нема чого шукати.
 *
 * Розмір сторінки живе тут, а не серед фільтрів угорі: він не міняє, ЩО
 * відібрано, лише скільки видно за раз, — і вибирають його саме тоді, коли
 * дійшли до кінця сторінки.
 */
export function Pager({
  offset,
  limit,
  total,
  sizes,
  onChange,
  onLimit,
}: {
  offset: number;
  limit: number;
  total: number;
  sizes: readonly { value: string; label: string }[];
  onChange: (offset: number) => void;
  onLimit: (limit: number) => void;
}) {
  // Усе влазить навіть у найменшу сторінку — гортати й вибирати нічого.
  const smallest = Math.min(...sizes.map((s) => Number(s.value)));
  if (limit <= 0 || total <= smallest) return null;

  const pages = Math.ceil(total / limit);
  const current = Math.floor(offset / limit) + 1;
  const from = offset + 1;
  const to = Math.min(offset + limit, total);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t pt-3">
      <Note className="text-xs tabular-nums">
        {from}–{to} з {total}
      </Note>

      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs">на сторінці</span>
        <Segmented value={String(limit)} options={sizes} onChange={(size) => onLimit(Number(size))} />
      </div>

      {pages > 1 && (
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={current === 1}
            onClick={() => onChange(Math.max(0, offset - limit))}
          >
            <ChevronLeftIcon />
            назад
          </Button>

          <span className="text-muted-foreground font-mono text-xs tabular-nums">
            {current} / {pages}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={current === pages}
            onClick={() => onChange(offset + limit)}
          >
            далі
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </div>
  );
}
