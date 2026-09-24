import { useState } from "react";
import { fileUrl } from "@/shared/api";
import type { MusicBench } from "@/shared/api";
import { cn, fmt, useNow } from "@/shared/lib";
import {
  AudioPlayer,
  Badge,
  Button,
  ErrorNote,
  Field,
  FieldRow,
  InfoTip,
  Input,
  Label,
  LogBox,
  LogLine,
  Note,
  Progress,
  Textarea,
} from "@/shared/ui";
import { useBench, useCancelGeneration, useStartGeneration } from "@/entities/catalog";
import { findPreset, GENRES, promptOf, type Genre, type Variant } from "../model/presets";
import { TrackLonger } from "./TrackLonger";

/**
 * Новий трек у бібліотеку.
 *
 * Крок «музика» вміє зробити підкладку рівно під конкретну озвучку, але
 * бібліотеку так не назбираєш — щоб було з чого вибирати наперед, треки треба
 * робити просто так. Форма навмисно куца: усе, чого не заповнили, береться з
 * конфігу, тим самим, яким користується пайплайн.
 *
 * Прогін на сервері один, і його стан спільний для всіх вкладок: якщо
 * генерацію запустили сусідньою, тут видно ту саму стрічку, а не порожню форму.
 */

/**
 * Пропозиція імені: жанр, довжина й час.
 *
 * Сервер уміє назвати файл сам, але тоді людина бачить порожнє поле й дізнається
 * ім'я вже з готового треку. Тут воно проставлене одразу — видно, що вийде, і
 * правити необов'язково. Час у хвості потрібен не для краси: два прогони того
 * самого жанру інакше зіткнулись би іменами, а сервер такий трек не перезапише.
 */
function suggestName(presetId: string | null, minutes: number): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `${presetId ?? "bed"}-${Math.max(1, Math.round(minutes))}m-${stamp}`;
}

export function TrackForge() {
  const [name, setName] = useState(() => suggestName(null, 20));
  // Щойно ім'я змінили руками, підказка більше не втручається.
  const [renamed, setRenamed] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [minutes, setMinutes] = useState(20);
  const [bpm, setBpm] = useState("");

  // Прогін, який уже переглянули: стан живе на сервері й сам не зникне, тож
  // повернення до форми — це рішення тутешнє й місцеве.
  const [seen, setSeen] = useState<number | null>(null);

  // Пресет лише заповнює поля — далі текст такий самий редагований, як набраний
  // руками, і підсвітка гасне, щойно його правлять.
  // Який пресет зараз у полі — питаємо в тексту, а не тримаємо окремим станом:
  // після ручної правки опис перестає бути пресетом, і підсвітка має це знати.
  const chosen = findPreset(prompt);
  const [openGenre, setOpenGenre] = useState<string | null>(null);
  const genre = GENRES.find((g) => g.id === (chosen?.genre.id ?? openGenre)) ?? null;
  const presetId = chosen && `${chosen.genre.id}-${chosen.variant.id}`;

  const apply = (g: Genre, variant: Variant) => {
    setPrompt(promptOf(g, variant));
    setBpm(String(variant.bpm));
    setOpenGenre(g.id);
    if (!renamed) setName(suggestName(`${g.id}-${variant.id}`, minutes));
  };

  const setLength = (value: number) => {
    setMinutes(value);
    if (!renamed) setName(suggestName(presetId ?? null, value));
  };

  const { data: bench } = useBench();
  const start = useStartGeneration();
  const cancel = useCancelGeneration();

  const running = bench?.running ?? false;
  const now = useNow(running);
  const showBench = bench && bench.log.length > 0 && (running || bench.startedAt !== seen);

  if (showBench) {
    return (
      <BenchView
        bench={bench}
        now={now}
        onCancel={() => cancel.mutate()}
        onDismiss={() => {
          setSeen(bench.startedAt);
          if (!renamed) setName(suggestName(presetId ?? null, minutes));
        }}
        cancelling={cancel.isPending}
        error={cancel.error}
      />
    );
  }

  return (
    <div className="grid gap-5">
      <Field label="Ім'я файлу" info="Має бути унікальним у каталозі.">
        <Input
          value={name}
          onChange={(e) => {
            setRenamed(true);
            setName(e.target.value);
          }}
          placeholder="bed-calm-strings"
        />
      </Field>

      <div className="grid gap-2">
        <Label asChild>
          <span>Жанр</span>
        </Label>

        <div className="flex flex-wrap gap-1.5">
          {GENRES.map((g) => (
            <Chip
              key={g.id}
              on={genre?.id === g.id}
              // Клік по жанру одразу дає готовий опис: варіанти поруч — це вибір
              // відтінку, а не обов'язковий другий крок.
              onClick={() => apply(g, g.variants[0]!)}
            >
              {g.label}
            </Chip>
          ))}
        </div>

        {genre && (
          <div className="flex flex-wrap gap-1.5">
            {genre.variants.map((variant) => (
              <Chip
                key={variant.id}
                on={chosen?.variant.id === variant.id && chosen.genre.id === genre.id}
                title={promptOf(genre, variant)}
                onClick={() => apply(genre, variant)}
              >
                {variant.label}
                <Badge variant="outline" className="ml-1.5 tabular-nums">
                  {variant.bpm}
                </Badge>
              </Chip>
            ))}
          </div>
        )}
      </div>

      <Field label="Опис треку" info="Порожньо — опис із налаштувань каналу.">
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="spacious ambient pad, no drums, soft analog warmth"
        />
      </Field>

      <FieldRow>
        <Field label="Довжина, хв">
          <Input
            type="number"
            min={1}
            max={60}
            value={minutes}
            onChange={(e) => setLength(Number(e.target.value))}
          />
        </Field>

        <Field label="BPM">
          <Input
            type="number"
            min={40}
            max={200}
            value={bpm}
            onChange={(e) => setBpm(e.target.value)}
            placeholder="як у конфігу"
          />
        </Field>
      </FieldRow>

      <ErrorNote error={start.error} />

      <div className="flex items-center gap-1">
        <Button
          className="flex-1"
          disabled={start.isPending || minutes < 1}
          onClick={() =>
            start.mutate({
              name: name.trim(),
              prompt: prompt.trim(),
              durationSec: Math.round(minutes * 60),
              bpm: bpm.trim() ? Number(bpm) : undefined,
              vocal: false,
            })
          }
        >
          {start.isPending ? "запускаю…" : "Згенерувати"}
        </Button>
        <InfoTip side="left">
          ACE-Step робить приблизно хвилину звуку за хвилину роботи відеокарти. На цей час вона
          зайнята, тож задача, що саме озвучує, чекатиме.
        </InfoTip>
      </div>
    </div>
  );
}

/** Пігулка вибору: той самий вигляд, що й у `ToggleGroupItem`, але без групи. */
function Chip({
  on,
  className,
  ...props
}: React.ComponentProps<"button"> & { on?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-7 items-center rounded-md border px-2.5 text-xs transition-colors disabled:opacity-50",
        on
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-sunken hover:bg-accent hover:text-accent-foreground",
        className,
      )}
      {...props}
    />
  );
}

function BenchView({
  bench,
  now,
  onCancel,
  onDismiss,
  cancelling,
  error,
}: {
  bench: MusicBench;
  now: number;
  onCancel: () => void;
  onDismiss: () => void;
  cancelling: boolean;
  error: unknown;
}) {
  const p = bench.progress;
  const share = p && p.total > 0 ? Math.min(1, p.done / p.total) : 0;
  const since = bench.startedAt
    ? (bench.running ? now : (bench.finishedAt ?? now)) - bench.startedAt
    : 0;

  // Довшу версію замовляють одразу з готового треку: почули хвилину — і вже
  // знаєте, чи варто витрачати двадцять.
  const [extending, setExtending] = useState(false);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-sm">{bench.name}</b>
        <span className="text-muted-foreground text-xs">
          {bench.source ? `з ${bench.source} · ` : ""}
          {bench.targetSec ? fmt.clock(bench.targetSec) : "—"} · {fmt.stopwatch(since)}
        </span>
      </div>

      <Progress value={Math.round(share * 100)} />

      <Note>
        {p?.message ?? (bench.running ? "працюю" : "зупинено")}
        {p?.etaSec ? ` · лишилось ${fmt.elapsed(p.etaSec * 1000)}` : ""}
      </Note>

      <LogBox className="max-h-72">
        {bench.log.slice(-40).map((line, i) => (
          <LogLine key={i} level={line.level} ts={line.ts}>
            {line.message}
          </LogLine>
        ))}
      </LogBox>

      {bench.error && <ErrorNote error={new Error(bench.error)} />}
      <ErrorNote error={error} />

      {bench.result && (
        <>
          <Note className="flex flex-wrap items-center gap-x-1">
            Готово: <b className="text-foreground">{bench.result.name}</b> —{" "}
            {fmt.clock(bench.result.durationSec)}, уже в каталозі
            <InfoTip>Щоб крок «Музика» міг узяти його сам, позначте трек для автовибору.</InfoTip>
          </Note>
          <AudioPlayer src={fileUrl(bench.result.path)} durationSec={bench.result.durationSec} />

          {extending ? (
            <TrackLonger
              track={{ ...bench.result, caption: bench.prompt }}
              onClose={() => setExtending(false)}
            />
          ) : (
            <Button variant="outline" className="w-full" onClick={() => setExtending(true)}>
              Такий самий, але довший
            </Button>
          )}
        </>
      )}

      {bench.running ? (
        <Button variant="outline" className="w-full" disabled={cancelling} onClick={onCancel}>
          Зупинити
        </Button>
      ) : (
        <Button className="w-full" onClick={onDismiss}>
          Згенерувати ще
        </Button>
      )}
    </div>
  );
}
