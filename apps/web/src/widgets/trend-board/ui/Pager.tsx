import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button, Note } from "@/shared/ui";

/**
 * Гортання дошки.
 *
 * Сторінками, а не «показати ще», і причина не в звичці: дошку читають згори
 * вниз рівно доти, доки не набридне, і нескінченний список позбавляє єдиного
 * орієнтира — чи далеко ще до кінця. «21–40 з 87» відповідає на це одразу, а
 * заразом каже, чи взагалі варто гортати далі: якщо після двадцятого рядка
 * відхилення вже нижче за одиницю, там нема чого шукати.
 *
 * Стоїть тільки внизу. Угорі він був би поруч із фільтрами, а це різні дії:
 * фільтр міняє те, ЩО в списку, і повертає на першу сторінку; гортання лише
 * рухає по вже відібраному.
 */
export function Pager({
  offset,
  limit,
  total,
  onChange,
}: {
  offset: number;
  limit: number;
  total: number;
  onChange: (offset: number) => void;
}) {
  // Одна сторінка — гортати нічого, і смужка внизу тільки заважала б.
  if (limit <= 0 || total <= limit) return null;

  const pages = Math.ceil(total / limit);
  const current = Math.floor(offset / limit) + 1;
  const from = offset + 1;
  const to = Math.min(offset + limit, total);

  return (
    <div className="flex flex-wrap items-center gap-3 border-t pt-3">
      <Note className="text-xs">
        Показано {from}–{to} з {total}
      </Note>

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
    </div>
  );
}
