import { useState } from "react";
import { CalendarClockIcon, RotateCcwIcon } from "lucide-react";
import { fmt, useNow } from "@/shared/lib";
import { Button, InfoTip, Label, Note, Popover, PopoverContent, PopoverTrigger, WhenPicker } from "@/shared/ui";
import { soonStart, useWindowStart } from "../model/window-start";

/** Сьогодні — лише година; інший день — з датою, щоб «01:10» не прочитали як сьогоднішню. */
const when = (at: number, now: number) =>
  new Date(at).toDateString() === new Date(now).toDateString() ? fmt.hhmm(at) : fmt.stamp(at);

/**
 * Створити задачу з відкладеним стартом — поруч зі «Створити».
 *
 * Заради ліміту: п'ятигодинне вікно Claude вичерпано, і задача, поставлена
 * одразу, впала б на першому ж кроці. Тому типова година — за 10 хвилин після
 * скидання вікна, і вона йде за ним, доки людина не обере свою.
 */
export function ScheduleStart({
  disabled,
  pending,
  onSchedule,
}: {
  disabled: boolean;
  pending: boolean;
  onSchedule: (startAt: number) => void;
}) {
  const [open, setOpen] = useState(false);
  // Обране руками; `null` — не чіпали, і година йде за вікном Claude.
  const [picked, setPicked] = useState<number | null>(null);
  // Підпис на кнопці теж має не застаріти: хвилинний годинник і без поповера.
  const now = useNow(true, 30_000);
  const claude = useWindowStart(now);
  const at = picked ?? claude?.startAt ?? soonStart(now);
  const past = at <= now;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" title="запланувати старт">
          <CalendarClockIcon />
          {when(at, now)}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="grid w-auto gap-3">
        <div className="flex items-center gap-1">
          <Label asChild>
            <span>Старт</span>
          </Label>
          <InfoTip>
            <p>Задача заводиться зараз, а в чергу стає о цій годині.</p>
            <p>Типово — за 10 хвилин після скидання 5-годинного ліміту Claude.</p>
          </InfoTip>
        </div>

        <WhenPicker
          value={new Date(at).toISOString()}
          onChange={(iso) => {
            const next = iso ? Date.parse(iso) : NaN;
            if (Number.isFinite(next)) setPicked(next);
          }}
        />

        {claude && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground justify-start"
            disabled={picked === null}
            onClick={() => setPicked(null)}
          >
            <RotateCcwIcon />
            ліміт Claude: {when(claude.resetsAt, now)} + 10 хв
          </Button>
        )}

        {past && <Note className="text-warning text-xs">цей час уже минув</Note>}

        <Button
          disabled={disabled || pending || past}
          onClick={() => {
            setOpen(false);
            onSchedule(at);
          }}
        >
          {pending ? "планую…" : `Запланувати на ${when(at, now)}`}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
