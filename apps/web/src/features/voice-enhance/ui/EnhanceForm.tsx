import { useState } from "react";
import type { EnhanceLab, EnhanceModel } from "@/shared/api";
import { fmt, useNow } from "@/shared/lib";
import {
  Badge,
  Button,
  Checkbox,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import {
  useCancelEnhance,
  useEnhanceLab,
  useEnhanceModels,
  useEnhanceSources,
  useMastering,
  useStartEnhance,
} from "@/entities/enhance";
import { SourcePicker } from "./SourcePicker";

/** `0` і порожнє — початок; число — секунди. */
const seconds = (text: string): number | null => {
  const value = Number(text.replace(",", "."));
  return text.trim() && Number.isFinite(value) ? value : null;
};

/**
 * Прогін: модель, джерело, фрагмент.
 *
 * Прогін на сервері один і спільний для всіх вкладок. Поки він іде, замість
 * форми — його стрічка; закінчився успішно — форма вертається з тим самим
 * вибором, щоб той самий фрагмент одразу прогнати іншою моделлю.
 */
export function EnhanceForm() {
  const { data: models } = useEnhanceModels();
  const { data: sources } = useEnhanceSources();
  const { data: lab } = useEnhanceLab();
  const { data: mastering } = useMastering();
  const start = useStartEnhance();
  const cancel = useCancelEnhance();

  const [modelId, setModelId] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // Типово — як вирішено в мастерингу; щойно галочку клацнули, вона своя.
  const [touched, setTouched] = useState<boolean | null>(null);
  const level = touched ?? mastering?.settings.level ?? true;
  // Помилку прогону знімають руками: стан живе на сервері й сам не зникне.
  const [seen, setSeen] = useState<number | null>(null);

  const model = models?.find((m) => m.id === modelId) ?? models?.[0] ?? null;
  const picked = sources?.find((s) => s.path === source) ?? null;

  const running = lab?.running ?? false;
  const failed = lab && !running && lab.error && lab.startedAt !== seen;
  if (lab && (running || failed)) {
    return (
      <LabView
        lab={lab}
        modelLabel={models?.find((m) => m.id === lab.model)?.label ?? lab.model ?? ""}
        onCancel={() => cancel.mutate()}
        onDismiss={() => setSeen(lab.startedAt)}
        cancelling={cancel.isPending}
      />
    );
  }

  const start0 = seconds(from) ?? 0;
  const end = seconds(to);
  const length = picked?.durationSec != null ? (end ?? picked.durationSec) - start0 : end !== null ? end - start0 : null;

  return (
    <div className="grid gap-5">
      {model && <ModelField models={models ?? []} model={model} onChange={setModelId} />}

      <SourcePicker value={source} onChange={setSource} />

      <FieldRow>
        <Field label="Від, с" meta={length !== null && length > 0 ? `піде ${fmt.clock(length)}` : undefined}>
          <Input inputMode="decimal" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="0" />
        </Field>
        <Field label="До, с">
          <Input inputMode="decimal" value={to} onChange={(e) => setTo(e.target.value)} placeholder="кінець" />
        </Field>
      </FieldRow>

      <div className="flex items-center gap-2 text-sm">
        <Checkbox id="enhance-level" checked={level} onCheckedChange={(v) => setTouched(v === true)} />
        <Label htmlFor="enhance-level">Вирівняти гучність</Label>
        <InfoTip>
          Після моделі. Запис ділиться на фрази по паузах, і кожна фраза дістає одне підсилення на
          всю довжину — початки, затухання й наголоси лишаються такими, як їх сказали; змінюється
          лише гучність фрази цілком, а перехід — у паузі. Підсилення береться з повільного тренду
          сусідніх фраз (~2 с): вирівнюється те, що тягнеться секундами (відхилився від мікрофона,
          інший дубль), а стрибок посеред фрази лишається. Наприкінці — −16 LUFS і лімітер піків під
          −1,5 дБ. У результатах — варіант «гучність» біля моделі.
        </InfoTip>
      </div>

      <ErrorNote error={start.error} />

      <div className="flex items-center gap-1">
        <Button
          className="flex-1"
          disabled={!model?.code || !source || start.isPending}
          onClick={() =>
            model &&
            source &&
            start.mutate({ model: model.id, source, from: seconds(from) ?? 0, to: seconds(to), level })
          }
        >
          {start.isPending ? "запускаю…" : "Покращити"}
        </Button>
        <InfoTip side="left">
          Модель рахує на відеокарті. Якщо там саме йде озвучка чи музика задачі, прогін дочекається
          своєї черги; моделі озвучки й музики на час прогону вивантажуються з памʼяті. Довгий запис
          краще пробувати фрагментом — хвилини досить, щоб почути різницю.
        </InfoTip>
      </div>
    </div>
  );
}

function ModelField({
  models,
  model,
  onChange,
}: {
  models: EnhanceModel[];
  model: EnhanceModel;
  onChange: (id: string) => void;
}) {
  return (
    <Field
      as="div"
      label="Модель"
      info={
        <>
          <b>{model.label}</b> — {model.kind.toLowerCase()}. {model.note}{" "}
          <a className="underline" href={model.link} target="_blank" rel="noreferrer">
            сторінка моделі
          </a>
        </>
      }
      meta={model.weights ? undefined : `ваги ~${(model.weightsMb / 1000).toFixed(1)} ГБ докачаються`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {models.length > 1 ? (
          // Список, а не перемикач: моделей уже сім, і в ряд вони не влазять.
          <Select value={model.id} onValueChange={onChange}>
            <SelectTrigger className="h-8 min-w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {models.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-sm font-medium">{model.label}</span>
        )}
        <Badge variant="outline">{model.outRate / 1000} кГц</Badge>
        <Badge variant="outline">{model.license}</Badge>
      </div>
      {!model.code && (
        <Note className="flex items-center gap-1 text-xs">
          немає коду моделі
          <InfoTip>
            Код {model.label} ставиться git-сабмодулем у apps/enhance/vendor. Без нього сервіс моделі не
            запуститься.
          </InfoTip>
        </Note>
      )}
    </Field>
  );
}

function LabView({
  lab,
  modelLabel,
  onCancel,
  onDismiss,
  cancelling,
}: {
  lab: EnhanceLab;
  modelLabel: string;
  onCancel: () => void;
  onDismiss: () => void;
  cancelling: boolean;
}) {
  const now = useNow(lab.running);
  const p = lab.progress;
  const share = p && p.total > 0 ? Math.min(1, p.done / p.total) : 0;
  const since = lab.startedAt ? (lab.running ? now : (lab.finishedAt ?? now)) - lab.startedAt : 0;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-sm">{modelLabel}</b>
        <span className="text-muted-foreground text-xs tabular-nums">{fmt.stopwatch(since)}</span>
      </div>

      <Progress value={Math.round(share * 100)} />

      <Note>
        {p?.message ?? (lab.running ? "працюю" : "зупинено")}
        {p?.etaSec ? ` · лишилось ${fmt.elapsed(p.etaSec * 1000)}` : ""}
      </Note>

      <LogBox className="max-h-72">
        {lab.log.slice(-40).map((line, i) => (
          <LogLine key={i} level={line.level} ts={line.ts}>
            {line.message}
          </LogLine>
        ))}
      </LogBox>

      {lab.error && <ErrorNote error={new Error(lab.error)} />}

      {lab.running ? (
        <Button variant="outline" className="w-full" disabled={cancelling} onClick={onCancel}>
          Зупинити
        </Button>
      ) : (
        <Button className="w-full" onClick={onDismiss}>
          До форми
        </Button>
      )}
    </div>
  );
}
