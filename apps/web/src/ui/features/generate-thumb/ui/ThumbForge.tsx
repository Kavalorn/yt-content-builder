import { useState } from "react";
import { fmt, useNow } from "@/shared/lib";
import {
  Button,
  ErrorNote,
  Field,
  FieldRow,
  Input,
  LogBox,
  LogLine,
  Note,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import { useCancelThumbTest, useStartThumbTest, useThumbBench } from "@/entities/catalog";
import {
  ASPECTS,
  imageTokens,
  matchAspect,
  ratioOf,
  relativeCost,
  snapTo16,
} from "../model/aspects";

/**
 * Пісочниця мініатюр.
 *
 * Робить те саме, що крок 7: сервіс `apps/thumbs` малює серію кадрів одним процесом.
 * Задачі під цим немає, тека своя — тож крутити промпти можна скільки завгодно,
 * нічого не зачепивши.
 *
 * Розмір тут вибирається, на відміну від кроку. У задачі мініатюра завжди
 * 1280×720 — інших YouTube не приймає, — а сюди ходять ще й подивитись, як та
 * сама сцена лягає в інше співвідношення сторін.
 *
 * Поруч із розміром показано ціну в токенах, і це не прикраса. Ціна кадру не
 * пропорційна пікселям: усі співвідношення біля мегапікселя коштують однаково,
 * а 2048×2048 — учетверо дорожче за 1024×1024. Без цього числа вибір «більше =
 * краще» виглядає безплатним, а на восьми гігабайтах відеопам'яті він не такий.
 */
export function ThumbForge() {
  const { data: bench } = useThumbBench();
  const start = useStartThumbTest();
  const cancel = useCancelThumbTest();

  const [prompt, setPrompt] = useState(
    'cinematic YouTube thumbnail, a cracked graphics card on a dark workbench, ' +
      'teal rim light, bold white text "LOCAL TTS BREAKS" across the top, high contrast',
  );
  const [count, setCount] = useState(4);
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);

  const running = bench?.running ?? false;
  const place = bench?.place ?? null;
  // «Зайнято» — це і слот, і черга: кнопка не має пропонувати другий прогін,
  // поки перший ще навіть не почався.
  const busy = running || place !== null;
  const now = useNow(busy);

  // Сторону округлює й сам пайплайн, але мовчки. Показати підсумок до запуску
  // чесніше, ніж малювати не той розмір, який набрали.
  const w = snapTo16(width);
  const h = snapTo16(height);
  const snapped = w !== width || h !== height;
  const preset = matchAspect(w, h);
  const tokens = imageTokens(w, h);
  const cost = relativeCost(w, h);

  const pick = (id: string) => {
    const aspect = ASPECTS.find((a) => a.id === id);
    if (!aspect) return;
    setWidth(aspect.width);
    setHeight(aspect.height);
  };

  return (
    <div className="grid gap-5">
      <Field
        label="Промпт"
        hint="англійською, і напис на кадрі — теж: кирилицю модель ламає майже завжди"
      >
        <Textarea
          value={prompt}
          rows={5}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            'a glowing PCIe card on a dark workbench, bold white text "8 GB IS ENOUGH"'
          }
        />
      </Field>

      <Field
        label="Співвідношення сторін"
        hint={
          preset
            ? `${preset.ratio} · ${tokens} токенів на кадр (${cost.toFixed(2)}× від 1024×1024)`
            : `свій розмір · ${ratioOf(w, h)} · ${tokens} токенів (${cost.toFixed(2)}×)`
        }
      >
        <Select value={preset?.id ?? ""} onValueChange={pick}>
          <SelectTrigger>
            <SelectValue placeholder="свій розмір" />
          </SelectTrigger>
          <SelectContent>
            {ASPECTS.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.ratio} · {a.label} — {a.width}×{a.height}
                {relativeCost(a.width, a.height) > 1.01 &&
                  ` (${relativeCost(a.width, a.height).toFixed(2)}×)`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <FieldRow>
        <Field label="Ширина" hint={snapped ? `піде як ${w}` : undefined}>
          <Input
            type="number"
            min={256}
            max={2048}
            step={16}
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
          />
        </Field>
        <Field label="Висота" hint={snapped ? `піде як ${h}` : undefined}>
          <Input
            type="number"
            min={256}
            max={2048}
            step={16}
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
          />
        </Field>
      </FieldRow>

      <Field
        label="Скільки кадрів"
        hint="хвилина на кадр, плюс півтори на завантаження ваг — серія йде одним процесом"
      >
        <Input
          type="number"
          min={1}
          max={24}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        />
      </Field>

      <ErrorNote error={start.error ?? cancel.error} />
      {bench?.error && <ErrorNote error={new Error(bench.error)} />}

      {busy ? (
        <RunProgress
          bench={bench!}
          now={now}
          stopping={cancel.isPending}
          onCancel={() => cancel.mutate()}
        />
      ) : (
        <Button
          disabled={start.isPending || !prompt.trim()}
          onClick={() => start.mutate({ prompt, count, width: w, height: h })}
        >
          Згенерувати серію
        </Button>
      )}

      {bench && bench.log.length > 0 && (
        <LogBox className="max-h-60">
          {bench.log.slice(-30).map((line, i) => (
            <LogLine key={i} level={line.level} ts={line.ts}>
              {line.message}
            </LogLine>
          ))}
        </LogBox>
      )}

      <Note>
        Кадри лягають у <code className="font-mono">apps/video-devlogic/out/thumbs/_bench/</code> як{" "}
        <code className="font-mono">bench_&lt;зерно&gt;.png</code>, поруч сайдкар із промптом.
        Зерна не повторюються між прогонами, тож минулі серії лишаються на диску. Той самий
        промпт із тим самим зерном І тим самим розміром дасть у задачі той самий кадр:
        інший розмір — це інша форма латентного тензора, тобто вже інша картинка.
      </Note>

      <Note>
        Трансформер вантажиться трьома шардами по ~9 ГіБ підряд, тож вільними має лишатись
        хоча б 20 ГБ оперативної пам'яті — інакше завантаження обривається{" "}
        <code className="font-mono">MemoryError</code>&apos;ом або мовчки, ще до першого кадру.
        Запускати пісочницю поверх працюючої задачі чи чужого ноутбука з моделлю не варто:
        відеокарта тут теж одна.
      </Note>
    </div>
  );
}

/**
 * Стан прогону: у черзі або в роботі.
 *
 * Смужка з'являється лише в роботі. Поки прогін чекає слот, показувати нуль
 * відсотків було б неправдою: він не почався й не має чого показувати, крім
 * номера в черзі.
 */
function RunProgress({
  bench,
  now,
  stopping,
  onCancel,
}: {
  bench: NonNullable<ReturnType<typeof useThumbBench>["data"]>;
  now: number;
  stopping: boolean;
  onCancel: () => void;
}) {
  const p = bench.progress;
  const share = p && p.total > 0 ? Math.min(1, p.done / p.total) : 0;
  const since = bench.startedAt ? now - bench.startedAt : 0;
  const queued = !bench.running && bench.place !== null && bench.place > 0;

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-sm">
          {queued
            ? bench.place === 1
              ? "у черзі — наступний"
              : `у черзі — попереду ${bench.place! - 1}`
            : (p?.message ?? "працюю")}
        </b>
        {!queued && (
          <span className="text-muted-foreground font-mono text-xs tabular-nums">
            {p?.etaSec ? `≈${fmt.clock(p.etaSec)} лишилось · ` : ""}
            {fmt.stopwatch(since)}
          </span>
        )}
      </div>

      {queued ? (
        <Note className="text-xs">
          Відеокарта зайнята задачею. Прогін почнеться сам, щойно звільниться слот, — сторінку
          можна не тримати відкритою.
        </Note>
      ) : (
        <Progress value={Math.round(share * 100)} />
      )}

      <Button variant="outline" className="w-full" disabled={stopping} onClick={onCancel}>
        {queued ? "Прибрати з черги" : "Зупинити"}
      </Button>
    </div>
  );
}
