import { useRef, useState, type ReactNode } from "react";
import type { Job } from "@/shared/api";
import { defaultTemplateOf } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
  Button,
  Checkbox,
  ErrorNote,
  Field,
  InfoTip,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import { useThumbTemplates } from "@/entities/catalog";
import { useActiveChannel } from "@/entities/youtube";
import { useThumb } from "@/entities/job";
import { ThumbImages } from "./ThumbImages";

/** Ті самі межі, що на сервері. */
const LINE_MAX = 100;
const EXTRA_MAX = 2000;

/** Значення «типовий шаблон» у списку: Radix не приймає порожній рядок. */
const DEFAULT = "__default";

type Line = { on: boolean; text: string };

/** Рядок напису так, як його збереже сервер: вимкнений чи порожній — `null`. */
const lineOf = (line: Line) => (line.on ? line.text.replace(/\s+/g, " ").trim() || null : null);

/**
 * Чим і що малювати: шаблон, свій напис, дописка до промпту, свої картинки,
 * скільки кадрів — і кнопка, за якою стоять платні кадри.
 *
 * Напис і дописка зберігаються в задачі, щойно поле втрачає фокус: крок, що
 * дійде сам, теж має їх узяти, а не лише прогін із цієї кнопки. Ці збереження
 * йдуть окремою мутацією — спільна гасила б «Згенерувати» вже на натисканні
 * миші, і клік, що зняв фокус із поля, пропадав би. Сама генерація несе ті
 * самі значення в тілі, тож порядок двох запитів нічого не міняє.
 *
 * У ручному режимі кнопка та сама, але просить сервер ще й перемкнути крок на
 * модель: намальовану серію інакше не було б де обирати.
 */
export function ThumbGenerate({
  job,
  series = 0,
  byHand = false,
  className,
  children,
}: {
  job: Job;
  /** Скільки кадрів уже в серії — від цього напис на кнопці й «Очистити». */
  series?: number;
  byHand?: boolean;
  className?: string;
  /** Що показати під шаблоном: слід автомата, що бачила модель минулого разу. */
  children?: ReactNode;
}) {
  const thumb = useThumb(job.id);
  const keep = useThumb(job.id);

  const { data: templates } = useThumbTemplates();
  const { channels, active } = useActiveChannel();
  /** Канал задачі — або обраний, якщо свого вже немає: так само шукає й сервер. */
  const channel = channels.some((c) => c.id === job.channel_id) ? job.channel_id : active;
  /** Свій шаблон задачі; без нього крок бере типовий її каналу. */
  const templateId = job.state.thumbTemplate ?? null;
  const fallback = templates?.templates.find((t) => t.id === defaultTemplateOf(templates, channel)) ?? null;
  const template = templateId ? (templates?.templates.find((t) => t.id === templateId) ?? null) : fallback;
  // Кадр моделі OpenRouter — платний запит: і за замовчуванням їх стільки, скільки в шаблоні.
  const [count, setCount] = useState(template?.count ?? 1);

  const saved = job.state;
  const [top, setTop] = useState<Line>({ on: Boolean(saved.thumbTop), text: saved.thumbTop ?? "" });
  const [bottom, setBottom] = useState<Line>({ on: Boolean(saved.thumbBottom), text: saved.thumbBottom ?? "" });
  const [extra, setExtra] = useState(saved.thumbExtra ?? "");

  const draft = (t = top, b = bottom) => ({ top: lineOf(t), bottom: lineOf(b), extra: extra.trim() });

  /** Не змінилось — не шлемо: фокус ходить по полях частіше, ніж у них пишуть. */
  const commit = (next: ReturnType<typeof draft>) => {
    if (
      next.top === (saved.thumbTop ?? null) &&
      next.bottom === (saved.thumbBottom ?? null) &&
      next.extra === (saved.thumbExtra ?? "")
    ) {
      return;
    }
    keep.mutate({ ...next, action: "save" });
  };

  return (
    <div className={cn("grid gap-4", className)}>
      {/* Чим малювати: свій шаблон задачі чи типовий. Змінити можна й тут —
          скажімо, коли шаблон видалили. */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-sm font-medium">
          Шаблон
          <InfoTip>
            Кадри малює модель OpenRouter за промптом шаблону зі змінними цієї задачі й
            референсами — без Клода. «Типовий» — той, що обрано на сторінці «Мініатюри», коли крок
            дійде.
          </InfoTip>
        </span>
        <Select
          value={templateId ?? DEFAULT}
          disabled={keep.isPending}
          onValueChange={(v) => keep.mutate({ template: v === DEFAULT ? null : v, action: "save" })}
        >
          <SelectTrigger className="h-8 max-w-64 min-w-48 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={DEFAULT}>{fallback ? `типовий · ${fallback.name}` : "типовий — не обрано"}</SelectItem>
            {(templates?.templates ?? []).map((t) => (
              <SelectItem key={t.id} value={t.id} hint={t.note}>
                {t.name}
              </SelectItem>
            ))}
            {/* Видалений шаблон лишається в задачі, доки не оберуть інший. */}
            {templateId && !template && <SelectItem value={templateId}>видалений шаблон</SelectItem>}
          </SelectContent>
        </Select>
        {template && <span className="text-muted-foreground font-mono text-xs">{template.model}</span>}
      </div>

      {children}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          as="div"
          label="Свій напис"
          info={
            <>
              Галочка вмикає рядок: він іде в кінець промпту дослівно й заміняє відповідний рядок
              шаблону. Без галочки напис складає модель за шаблоном. У режимі «авто» з перевіркою
              Клод звіряє кадри саме з цими рядками.
            </>
          }
        >
          <div className="grid gap-2">
            <LineInput
              id="thumb-top"
              label="Верхній"
              line={top}
              onChange={setTop}
              onCommit={(next) => commit(draft(next, bottom))}
            />
            <LineInput
              id="thumb-bottom"
              label="Нижній"
              line={bottom}
              onChange={setBottom}
              onCommit={(next) => commit(draft(top, next))}
            />
          </div>
        </Field>

        <Field
          label="Дописати до промпту"
          meta={extra ? `${extra.length}/${EXTRA_MAX}` : undefined}
          info="Іде в самий кінець промпту — після шаблону, бібліотеки, своїх картинок і напису. На свою картинку посилайтесь номером: image 3. Зберігається в задачі й діє на кожен наступний прогін."
        >
          <Textarea
            rows={2}
            value={extra}
            maxLength={EXTRA_MAX}
            onChange={(e) => setExtra(e.target.value)}
            onBlur={() => commit(draft())}
          />
        </Field>
      </div>

      <ThumbImages jobId={job.id} images={saved.thumbImages ?? []} first={template?.refs.length ?? 0} />

      <Field label="Кадрів за прогін" className="w-40" info="Кожен кадр — окремий платний запит до OpenRouter.">
        <Input type="number" min={1} max={8} value={count} onChange={(e) => setCount(Number(e.target.value))} />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={thumb.isPending || !template}
          title={
            !template
              ? "немає шаблону — оберіть його вище"
              : byHand
                ? "крок перейде на модель · платні кадри OpenRouter"
                : "платні кадри OpenRouter — задача стане в чергу"
          }
          onClick={() =>
            thumb.mutate({ ...draft(), count, action: "generate", ...(byHand ? { mode: "model" as const } : {}) })
          }
        >
          {byHand ? "Згенерувати моделлю" : series > 0 ? "Згенерувати ще" : "Згенерувати"}
        </Button>
        {!byHand && series > 0 && (
          <Button
            variant="ghost"
            disabled={thumb.isPending}
            title="прибирає кадри зі списку; самі файли лишаються на диску"
            onClick={() => thumb.mutate({ action: "clear" })}
          >
            Очистити серію
          </Button>
        )}
      </div>

      <ErrorNote error={thumb.error ?? keep.error} />
    </div>
  );
}

/** Рядок напису: галочка вмикає поле, вимкнений рядок моделі не йде. */
function LineInput({
  id,
  label,
  line,
  onChange,
  onCommit,
}: {
  id: string;
  label: string;
  line: Line;
  onChange: (line: Line) => void;
  /** Зберегти — з тим значенням, що буде після цієї дії, а не з тим, що в стані. */
  onCommit: (line: Line) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Checkbox
        id={`${id}-on`}
        checked={line.on}
        onCheckedChange={(on) => {
          const next = { ...line, on: on === true };
          onChange(next);
          onCommit(next);
          // Поле вмикається з наступним рендером — фокус уже після нього.
          if (next.on) requestAnimationFrame(() => input.current?.focus());
        }}
      />
      <Label htmlFor={`${id}-on`} className="w-16 shrink-0">
        {label}
      </Label>
      <Input
        ref={input}
        id={id}
        className="h-8 min-w-0 flex-1"
        disabled={!line.on}
        value={line.text}
        maxLength={LINE_MAX}
        onChange={(e) => onChange({ ...line, text: e.target.value })}
        onBlur={() => onCommit(line)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </div>
  );
}
