import { CpuIcon } from "lucide-react";
import { fileUrl, LocalVoice, type VoiceModel } from "@/shared/api";
import { cn, fmt, useNow, useStored } from "@/shared/lib";
import {
  AudioPlayer,
  Button,
  CatalogTag,
  ErrorNote,
  Field,
  InfoTip,
  Input,
  LogBox,
  LogLine,
  Note,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/shared/ui";
import { useCancelVoiceLab, useStartVoiceLab, useVoiceAnchors, useVoiceLab } from "@/entities/speech";
import { RunState, runLabel, TakesPanel, type Scope } from "./bench-parts";

/** Рядок над каталогом: локальна модель не з OpenRouter, але порівнюють її з ними ж. */
export function LocalRow({ active, onPick }: { active: boolean; onPick: () => void }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 border-b px-2 py-1.5",
        active ? "bg-primary/10" : "hover:bg-muted/50",
      )}
    >
      <span className="text-primary shrink-0 p-1" title="на цій машині">
        <CpuIcon className="size-4" />
      </span>
      <button type="button" onClick={onPick} aria-current={active} className="grid min-w-0 flex-1 text-left">
        <span className="truncate text-sm font-medium">Qwen3-TTS</span>
        <span className="text-muted-foreground truncate font-mono text-[11px]">локально · голос каналу</span>
      </button>
      <CatalogTag price="$0" rank={null} />
    </div>
  );
}

/**
 * Локальна Qwen3-TTS — та сама, що озвучує відео: голос — еталон із «Голосів
 * озвучки», текст спільний із хмарними моделями. Платити нема за що, але
 * відеокарта зайнята хвилинами, тож і тут нічого не йде само, лише кнопкою.
 */
export function LocalBench({
  models,
  text,
  setText,
  scope,
  setScope,
}: {
  /** Каталог — щоб назвати хмарну модель, якщо прогін зараз на ній. */
  models: VoiceModel[];
  text: string;
  setText: (v: string) => void;
  scope: Scope;
  setScope: (v: Scope) => void;
}) {
  const { data: lab } = useVoiceLab();
  const { data: voices = [] } = useVoiceAnchors();
  const start = useStartVoiceLab();
  const cancel = useCancelVoiceLab();
  const [stored, setVoice] = useStored("ycb.voiceLab.localVoice", "");
  const [storedCount, setCount] = useStored("ycb.voiceLab.localCount", "1");

  const voice = voices.find((v) => v.name === stored) ?? voices.find((v) => v.isDefault) ?? voices[0] ?? null;
  const count = Math.min(LocalVoice.maxTakes, Math.max(1, Number(storedCount) || 1));
  const running = lab?.running ?? false;
  const mine = lab?.model === LocalVoice.model;
  const now = useNow(running);

  const chars = text.trim().length;
  const problem = chars > LocalVoice.maxChars ? `довше за ${LocalVoice.maxChars} знаків` : null;
  const canRun = !running && !start.isPending && chars > 0 && voice !== null && !problem;
  const gpuSec = chars * LocalVoice.genSecPerChar * count;
  const busyWith = running && !mine ? models.find((m) => m.id === lab?.model) : null;

  const run = () => {
    if (!canRun || !voice) return;
    start.mutate({ model: LocalVoice.model, text, count, options: {}, clone: voice.name });
  };

  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <b className="text-base">Qwen3-TTS</b>
          <span className="text-muted-foreground text-xs">локально</span>
          <InfoTip>
            <p>
              Та сама модель і той самий шлях, що в озвучці відео (крок 2): чанки з перевіркою й ретраями,
              паузи після проскочених крапок, склейка, паузи між словами тихіші на 30 дБ — без шороху
              в тиші. Таймінгів слів у записі немає — це проба голосу.
            </p>
            <p>
              Іде на відеокарті: близько чверті секунди на знак, перший запис ще й піднімає модель. Поки
              озвучується відео, пісочниця чекати не стане — відмовить одразу. А цілий сценарій займає
              відеокарту на годину-півтори, і озвучка відео в цей час чекає черги.
            </p>
          </InfoTip>
        </div>
        <span className="text-muted-foreground font-mono text-xs">безкоштовно · клонує голос каналу</span>
      </div>

      <div className="grid gap-4">
        <Field
          label="Текст"
          meta={`${chars} зн. · Ctrl+Enter`}
          info="Спільний із моделями OpenRouter — у «Записах» перемикач «цей текст» ставить поруч, як його прочитала кожна. Рядок <---> — межа чанка, як у сценарії."
        >
          <Textarea
            value={text}
            rows={5}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                run();
              }
            }}
          />
        </Field>

        <div className="grid items-start gap-3 sm:grid-cols-2">
          <Field
            as="div"
            label="Голос"
            meta={voices.length ? String(voices.length) : undefined}
            info="Еталони з «Голосів озвучки» вище — ті самі, що обирають у задачі."
          >
            <div className="grid gap-2">
              {voices.length ? (
                <Select value={voice?.name ?? ""} onValueChange={setVoice}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {voices.map((v) => (
                      <SelectItem
                        key={v.name}
                        value={v.name}
                        hint={[v.durationSec ? `${v.durationSec.toFixed(1)} с` : null, v.isDefault ? "типовий" : null]
                          .filter(Boolean)
                          .join(" · ")}
                      >
                        {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Note className="text-xs">голосів немає</Note>
              )}
              {voice && <AudioPlayer key={voice.path} src={fileUrl(voice.path)} durationSec={voice.durationSec} />}
            </div>
          </Field>

          <Field
            label="Дублів"
            info="Кожен дубль — той самий текст з іншим зерном: модель щоразу читає трохи інакше. Ідуть по черзі; зупинка не обриває чанк, що вже генерується, — сервіс перезапускається."
          >
            <Input
              type="number"
              min={1}
              max={LocalVoice.maxTakes}
              value={count}
              onChange={(e) => setCount(String(e.target.value))}
            />
          </Field>
        </div>

        <ErrorNote error={start.error ?? cancel.error} />
        {mine && !running && lab?.error && <ErrorNote error={new Error(lab.error)} />}

        {running && lab ? (
          <RunState
            lab={lab}
            now={now}
            other={mine ? null : runLabel(lab.model, busyWith?.name)}
            stopping={cancel.isPending}
            onCancel={() => cancel.mutate()}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={!canRun} onClick={run}>
              Озвучити
            </Button>
            {chars > 0 && (
              <span className="text-muted-foreground font-mono text-xs tabular-nums" title="генерації на відеокарті">
                ≈{fmt.span(gpuSec)} GPU
              </span>
            )}
            {problem && <span className="text-xs text-amber-500">{problem}</span>}
          </div>
        )}

        {mine && lab && lab.log.length > 0 && (
          <LogBox className="max-h-32">
            {lab.log.slice(-20).map((line, i) => (
              <LogLine key={i} level={line.level} ts={line.ts}>
                {line.message}
              </LogLine>
            ))}
          </LogBox>
        )}
      </div>

      <TakesPanel
        model={LocalVoice.model}
        lab={lab}
        scope={scope}
        setScope={setScope}
        text={text}
        onText={setText}
      />
    </div>
  );
}
