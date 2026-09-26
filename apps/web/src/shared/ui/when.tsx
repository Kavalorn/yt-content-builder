import { Input } from "./input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";

/**
 * Дата й година — рівно 24-годинні.
 *
 * Тут був один `datetime-local`, і він малюється браузером: формат години
 * береться з мови, а з англійською це 12 годин з AM/PM. У полі «вийде о» це не
 * дрібниця — саме там найлегше призначити вихід на дванадцяту ночі замість
 * полудня, і дізнатись про це вже з каналу.
 *
 * Атрибут `lang` на самому полі не рятує: Chrome його читає, Firefox і Safari
 * дивляться на мову браузера й ігнорують. Тому година тут своя — два списки,
 * 00–23 і хвилини по п'ять. Вона виглядає однаково скрізь і не залежить ні від
 * налаштувань системи, ні від версії браузера.
 *
 * Дата лишається рідним полем: там браузер теж показує свій порядок, але
 * плутати в ньому нема чого — числа підписані, а календар той самий.
 *
 * Назовні — ISO-рядок або `null`; усередині все рахується в МІСЦЕВОМУ часі,
 * бо саме в ньому людина й думає про вихід відео.
 */

const pad = (n: number) => String(n).padStart(2, "0");

const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));

/** Хвилини по п'ять: вихід відео не призначають на 17:43. */
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));

export function WhenPicker({
  value,
  disabled,
  onChange,
  timeOf,
}: {
  /** ISO-час або `null`. */
  value: string | null;
  disabled?: boolean;
  onChange: (iso: string | null) => void;
  /**
   * Вихід на обрану дату — ISO. Є — зміна дати підставляє й годину: у кожного
   * дня тижня своя, і пам'ятати її мусить екран, а не людина.
   */
  timeOf?: (date: string) => string | null;
}) {
  const parsed = value ? new Date(value) : null;
  const at = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;

  const date = at ? `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}` : "";
  const time = at ? `${pad(at.getHours())}:${pad(at.getMinutes())}` : "12:00";

  const emit = (d: string, t: string) => {
    if (!d) return onChange(null);
    // Рядок без зони читається як місцевий час — те саме, що робив
    // `datetime-local`, тільки без його форматів.
    const next = new Date(`${d}T${t}:00`);
    onChange(Number.isNaN(next.getTime()) ? null : next.toISOString());
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="date"
        className="w-auto"
        value={date}
        disabled={disabled}
        onChange={(e) => {
          const d = e.target.value;
          if (d && timeOf) onChange(timeOf(d));
          else emit(d, time);
        }}
      />

      <TimePicker value={time} disabled={disabled || !date} onChange={(t) => emit(date, t)} />
    </div>
  );
}

/** Година без дати — `"HH:MM"`, ті самі два списки. */
export function TimePicker({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (time: string) => void;
}) {
  const [hour = "12", minute = "00"] = value.split(":");

  // Збережена година може не лягти в сітку по п'ять — наприклад, її виставили
  // до того, як тут з'явились списки. Підмінити її мовчки гірше, ніж показати.
  const minutes = MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort();

  return (
    <div className="flex items-center gap-1">
      <Select value={hour} disabled={disabled} onValueChange={(next) => onChange(`${next}:${minute}`)}>
        <SelectTrigger className="w-20" aria-label="година">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {HOURS.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <span className="text-muted-foreground">:</span>

      <Select value={minute} disabled={disabled} onValueChange={(next) => onChange(`${hour}:${next}`)}>
        <SelectTrigger className="w-20" aria-label="хвилини">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {minutes.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
