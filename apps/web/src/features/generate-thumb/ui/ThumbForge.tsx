import { useState } from "react";
import { fmt, useNow } from "@/shared/lib";
import {
  Button,
  ErrorNote,
  Field,
  FieldRow,
  InfoTip,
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
        info="Англійською, і напис на кадрі теж: кирилицю модель ламає майже завжди."
      >
        <Textarea
          value={prompt}
          rows={5}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={'glowing PCIe card, bold white text "8 GB IS ENOUGH"'}
        />
      </Field>

      <Field
        label="Співвідношення сторін"
        info="Ціна кадру в токенах не пропорційна пікселям: усі співвідношення біля мегапікселя коштують однаково, а 2048×2048 — учетверо дорожче за 1024×1024."
        meta={`${preset ? "" : `${ratioOf(w, h)} · `}${tokens} ток. · ${cost.toFixed(2)}×`}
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
        <Field label="Ширина" meta={snapped && `піде як ${w}`}>
          <Input
            type="number"
            min={256}
            max={2048}
            step={16}
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
          />
        </Field>
        <Field label="Висота" meta={snapped && `піде як ${h}`}>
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
        info="Хвилина на кадр, плюс півтори на завантаження ваг — серія йде одним процесом."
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
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Button
            disabled={start.isPending || !prompt.trim()}
            onClick={() => start.mutate({ prompt, count, width: w, height: h })}
          >
            Згенерувати серію
          </Button>
          <span className="text-muted-foreground flex items-center gap-1 text-xs">
            потрібно 20 ГБ вільної пам'яті
            <InfoTip>
              <p>
                Трансформер вантажиться трьома шардами по ~9 ГіБ підряд. Без 20 ГБ вільної
                оперативної пам'яті завантаження обривається <code>MemoryError</code>&apos;ом або
                мовчки, ще до першого кадру.
              </p>
              <p>
                Запускати пісочницю поверх працюючої задачі чи чужого ноутбука з моделлю не варто:
                відеокарта одна.
              </p>
            </InfoTip>
          </span>
        </div>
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

      <Note className="text-xs">
        Кадри лягають у <code className="font-mono">out/thumbs/_bench/</code>{" "}
        <InfoTip>
          <p>
            Тека <code className="break-all">apps/video-devlogic/out/thumbs/_bench/</code>, файли{" "}
            <code>bench_&lt;зерно&gt;.png</code>, поруч сайдкар із промптом. Зерна не повторюються
            між прогонами, тож минулі серії лишаються на диску.
          </p>
          <p>
            Той самий промпт із тим самим зерном і тим самим розміром дасть у задачі той самий кадр.
            Інший розмір — інша форма латентного тензора, тобто вже інша картинка.
          </p>
        </InfoTip>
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
        <Note className="text-xs">Відеокарта зайнята — прогін почнеться сам</Note>
      ) : (
        <Progress value={Math.round(share * 100)} />
      )}

      <Button variant="outline" className="w-full" disabled={stopping} onClick={onCancel}>
        {queued ? "Прибрати з черги" : "Зупинити"}
      </Button>
    </div>
  );
}
