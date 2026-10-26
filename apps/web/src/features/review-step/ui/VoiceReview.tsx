import { useState } from "react";
import { CHARS_PER_SEC } from "@ycb/contracts";
import { ChevronDownIcon, ChevronRightIcon, PencilIcon, RefreshCwIcon, Undo2Icon } from "lucide-react";
import type { Step, VoiceChunk } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  AudioPlayer,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  ErrorNote,
  InfoTip,
  Label,
  Note,
  Stat,
  Stats,
  Textarea,
} from "@/shared/ui";
import {
  useEditChunk,
  useMarkChunks,
  useRegenChunk,
  useRegenMarked,
  useRegenVoice,
  useVoiceChunks,
} from "@/entities/job";
import { artifactsOf, type VoiceArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/** Секунд відеокарти на секунду озвучки: 0.233 с/символ × 17.5 символа/с, заміряно на yt-video-3. */
const GPU_PER_AUDIO_SEC = 4;
/** Довший фрагмент чанкер поділить — і номери всіх наступних чанків зсунуться; сервер такого не прийме. */
const BLOCK_SPLIT_AT = 3150;

/**
 * Озвучка перед «далі»: склейка цілком і кожен чанк окремо.
 *
 * Шляхи до файлів сталі, а вміст переписує кожен прогін кроку — тож версія в
 * адресі береться з початку прогону. Інакше після нового дубля програвач грав
 * би старий звук із кешу браузера.
 *
 * Текст фрагмента правиться тут же: новий лягає в сценарій, а звук лишається
 * старим, доки фрагмент не переозвучать, — тому змінене підсвічено, а «далі»
 * чекає переозвучки.
 *
 * Переозвучити можна й незмінене: галочка біля фрагмента — і він піде тим
 * самим прогоном, що й змінені. Змінені відмічені завжди: без переозвучки «далі»
 * однаково не пустить. Галочки лежать у стані задачі й переживають
 * перезавантаження; знімає їх прогін, що ці фрагменти переозвучив.
 */
export function VoiceReview({
  jobId,
  step,
  jobBusy,
  editedIds,
  markedIds,
  scriptPath,
}: {
  jobId: string;
  step: Step;
  jobBusy: boolean;
  /** Фрагменти, текст яких змінено й ще не переозвучено. */
  editedIds: number[];
  /** Відмічені галочкою — зі стану задачі. */
  markedIds: number[];
  scriptPath?: string;
}) {
  const a = artifactsOf<VoiceArtifacts>(step);
  const audio = a.mp3 ?? a.wav;
  const version = step.started_at ?? 0;
  const waiting = step.status === "waiting";

  const mark = useMarkChunks(jobId);
  // Поки запит іде — те, що надіслали: галочка ставиться одразу, а не після відповіді.
  const marked = mark.isPending && mark.variables ? mark.variables : markedIds;
  /** Відмічені вручну — серед незмінених: змінені відмічені й так. */
  const picked = marked.filter((id) => !editedIds.includes(id));
  const toggle = (id: number) => {
    mark.reset();
    mark.mutate(marked.includes(id) ? marked.filter((x) => x !== id) : [...marked, id]);
  };

  const actions = (
    <>
      {editedIds.length + picked.length > 0 && (
        <RegenMarked
          jobId={jobId}
          waiting={waiting}
          edited={editedIds.length}
          picked={picked.length}
          disabled={jobBusy}
        />
      )}
      <RegenAll jobId={jobId} waiting={waiting} durationSec={a.durationSec ?? 0} disabled={jobBusy} />
    </>
  );

  return (
    <div className="grid gap-3">
      <Stats>
        <Stat label="тривалість">{fmt.clock(a.durationSec ?? 0)}</Stat>
        <Stat label="речень">{a.sentences}</Stat>
        <Stat label="слів">{a.words}</Stat>
        {(a.problems?.length ?? 0) > 0 && (
          <Stat label="зауваження QC">{a.problems!.join(", ")}</Stat>
        )}
      </Stats>

      {audio && (
        <AudioPlayer
          key={version}
          src={`${fileUrl(audio)}&v=${version}`}
          durationSec={a.durationSec ?? null}
        />
      )}

      <ChunkList
        jobId={jobId}
        step={step}
        version={version}
        editable={!jobBusy}
        scriptPath={scriptPath}
        picked={picked}
        onToggle={toggle}
      />
      <ErrorNote error={mark.error} />

      <ContinueBar
        jobId={jobId}
        step={step}
        blocked={editedIds.length > 0 ? "змінені фрагменти ще не переозвучені" : undefined}
      >
        {actions}
      </ContinueBar>
      {step.status === "done" && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
    </div>
  );
}

/** Що саме піде в переозвучку — так і підписано на кнопці. */
const markedLabel = (edited: number, picked: number) =>
  edited && picked ? "змінені й відмічені" : edited ? "змінені" : "відмічені";

/**
 * Змінені й відмічені фрагменти — новими дублями одним прогоном. На пройденій
 * озвучці по старих таймінгах уже пішли музика й сцени: вони теж пройдуть
 * наново, тож там спершу питаємо.
 */
function RegenMarked({
  jobId,
  waiting,
  edited,
  picked,
  disabled,
}: {
  jobId: string;
  waiting: boolean;
  /** Скільки змінених. */
  edited: number;
  /** Скільки відмічено галочкою серед незмінених. */
  picked: number;
  disabled: boolean;
}) {
  const regen = useRegenMarked(jobId);
  const [ask, setAsk] = useState(false);
  const run = () => regen.mutate(undefined, { onSuccess: () => setAsk(false) });

  return (
    <span className="flex items-center gap-1">
      <Button
        disabled={disabled || regen.isPending}
        title={disabled ? "задача працює — дочекайтесь або зупиніть її" : undefined}
        onClick={() => {
          regen.reset();
          if (waiting) run();
          else setAsk(true);
        }}
      >
        <RefreshCwIcon className="size-4" />
        Перегенерувати {markedLabel(edited, picked)} ({edited + picked})
      </Button>
      <InfoTip>
        Змінені фрагменти й ті, що відмічено галочкою, — кожен новим дублем, одним прогоном. Решта лишається як
        є, склейка й таймінги слів перераховуються. Після цього озвучка знову чекає «далі».
      </InfoTip>
      <ErrorNote error={waiting ? regen.error : null} />
      <ConfirmDialog
        open={ask}
        title={`Перегенерувати ${markedLabel(edited, picked)} фрагменти?`}
        action="Перегенерувати"
        busy={regen.isPending}
        error={regen.error}
        onCancel={() => setAsk(false)}
        onConfirm={run}
      >
        Музика, сцени й усе після озвучки пройдуть наново.
      </ConfirmDialog>
    </span>
  );
}

/**
 * Уся озвучка наново, кожен чанк — новим дублем.
 *
 * «Перезапустити» в шапці кроку бере готові чанки з диска, і той самий seed дав
 * би той самий звук, тож переозвучити ним нічого не можна. Тут — як «Новий
 * дубль», лише всі чанки. На пройденій озвучці по старих таймінгах уже пішли
 * музика й сцени: вони теж пройдуть наново, про що й питає підтвердження.
 */
function RegenAll({
  jobId,
  waiting,
  durationSec,
  disabled,
}: {
  jobId: string;
  waiting: boolean;
  durationSec: number;
  /** Задача саме в роботі: черга одна, і сервер такого не прийме. */
  disabled: boolean;
}) {
  const regen = useRegenVoice(jobId);
  const [ask, setAsk] = useState(false);
  const gpuMin = Math.max(1, Math.round((durationSec * GPU_PER_AUDIO_SEC) / 60));

  return (
    <span className="flex items-center gap-1">
      <Button
        variant="outline"
        disabled={disabled || regen.isPending}
        title={disabled ? "задача працює — дочекайтесь або зупиніть її" : undefined}
        onClick={() => {
          regen.reset();
          setAsk(true);
        }}
      >
        <RefreshCwIcon className="size-4" />
        Перегенерувати повністю
      </Button>
      <InfoTip>
        <p>
          Кожен чанк генерується наново з іншим seed — як «Новий дубль», лише всі. «Перезапустити» в шапці
          кроку так не вміє: воно бере готові чанки з диска, і звук виходить той самий.
        </p>
        <p>Після переозвучки крок зупиняється на прослуховуванні, навіть якщо він на «авто».</p>
        <p>
          Якщо озвучку вже прийнято, по її таймінгах пішли музика й сцени — вони теж пройдуть наново, разом
          з усім після них.
        </p>
      </InfoTip>
      <ConfirmDialog
        open={ask}
        title="Перегенерувати озвучку повністю?"
        action="Перегенерувати"
        busy={regen.isPending}
        error={regen.error}
        onCancel={() => setAsk(false)}
        onConfirm={() => regen.mutate(undefined, { onSuccess: () => setAsk(false) })}
      >
        <span className="block">
          {waiting ? "Усі чанки озвучаться наново, новими дублями." : "Озвучка й усі кроки після неї пройдуть наново."}
        </span>
        <span className="block tabular-nums">≈ {gpuMin} хв відеокарти</span>
      </ConfirmDialog>
    </span>
  );
}

/**
 * Чанки — розгорнуті, поки озвучка чекає «далі»: саме тоді їх слухають і
 * переробляють. Новий дубль — лише на паузі: після «далі» він розійшовся б із
 * музикою й сценами. Текст правиться і після: переозвучка змінених тоді сама
 * скине кроки за озвучкою.
 */
function ChunkList({
  jobId,
  step,
  version,
  editable,
  scriptPath,
  picked,
  onToggle,
}: {
  jobId: string;
  step: Step;
  version: number;
  /** Задача саме в роботі — правити не можна: сервіс озвучки читатиме цей сценарій. */
  editable: boolean;
  scriptPath?: string;
  /** Відмічені для переозвучки серед незмінених. */
  picked: number[];
  onToggle: (id: number) => void;
}) {
  const waiting = step.status === "waiting";
  const [open, setOpen] = useState(waiting);
  const chunks = useVoiceChunks(jobId, step.started_at);
  const regen = useRegenChunk(jobId);
  const list = chunks.data ?? [];
  const edited = list.filter((c) => c.edited).length;

  if (chunks.isSuccess && list.length === 0) return null;

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="hover:text-foreground flex items-center gap-1"
          onClick={() => setOpen((was) => !was)}
        >
          {open ? <ChevronDownIcon className="size-3.5" /> : <ChevronRightIcon className="size-3.5" />}
          <Label asChild>
            <span>Чанки</span>
          </Label>
        </button>
        <InfoTip>
          <p>Кожен чанк — окремий прохід моделі; межі — місце чанка у склейці.</p>
          <p>
            «Новий дубль» генерує чанк наново з іншим seed і замінює старий. Решта лишається як є,
            склейка й таймінги слів перераховуються. Це кілька хвилин відеокарти, після чого озвучка
            знову чекає «далі».
          </p>
          <p>
            «Правити» — текст фрагмента: новий лягає в сценарій на місце свого блоку, а звук лишається
            старим, доки фрагмент не переозвучать. Такі фрагменти підсвічено; «повернути» повертає
            озвучений текст.
          </p>
          <p>
            Галочка — переозвучити фрагмент, навіть якщо текст не мінявся. Змінені відмічені завжди.
            «Перегенерувати змінені й відмічені» переозвучує їх усі одним прогоном.
          </p>
        </InfoTip>
        {edited > 0 && <Badge className="ml-1">змінено: {edited}</Badge>}
        {picked.length > 0 && (
          <Badge variant="secondary" className="ml-1">
            відмічено: {picked.length}
          </Badge>
        )}
        {list.length > 0 && (
          <span className="text-muted-foreground ml-auto text-xs tabular-nums">{list.length}</span>
        )}
      </div>

      {open && (
        <div className="grid gap-2">
          {list.map((c) => (
            <ChunkRow
              key={c.id}
              jobId={jobId}
              chunk={c}
              version={version}
              onRegen={waiting ? () => regen.mutate(c.id) : undefined}
              busy={regen.isPending}
              editable={editable}
              scriptPath={scriptPath}
              picked={c.edited || picked.includes(c.id)}
              onToggle={() => onToggle(c.id)}
            />
          ))}
          {list.length > 0 && list.every((c) => c.script === null) && editable && (
            <Note className="text-xs">чанки не збігаються з блоками сценарію — правки тут немає</Note>
          )}
          <ErrorNote error={chunks.error ?? regen.error} />
        </div>
      )}
    </div>
  );
}

function ChunkRow({
  jobId,
  chunk: c,
  version,
  onRegen,
  busy,
  editable,
  scriptPath,
  picked,
  onToggle,
}: {
  jobId: string;
  chunk: VoiceChunk;
  version: number;
  /** Немає — дубль зараз не замовити. */
  onRegen?: () => void;
  busy: boolean;
  editable: boolean;
  scriptPath?: string;
  /** Піде в «перегенерувати змінені й відмічені»: змінений — завжди. */
  picked: boolean;
  onToggle: () => void;
}) {
  const [full, setFull] = useState(false);
  /** Текст, який зараз правлять. `null` — не правлять. */
  const [draft, setDraft] = useState<string | null>(null);
  const save = useEditChunk(jobId);
  const canEdit = editable && c.script !== null;
  // Змінений фрагмент показує новий текст — саме його й озвучать.
  const shown = c.edited && c.script !== null ? c.script : c.text;

  const commit = (text: string) => {
    if (save.isPending || !text.trim()) return;
    save.mutate({ chunk: c.id, text, scriptPath }, { onSuccess: () => setDraft(null) });
  };

  const length = draft?.trim().length ?? 0;
  const unchanged = draft !== null && draft.trim() === c.script;

  return (
    <div
      className={cn(
        "grid gap-1.5 rounded-md border px-3 py-2",
        // Змінений і відмічений — однаково: обидва підуть у переозвучку.
        picked ? "border-l-primary bg-primary/5 border-l-2" : c.problems.length > 0 && "border-l-warning border-l-2",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums">
          <Checkbox
            checked={picked}
            disabled={!editable || c.edited}
            aria-label={`переозвучити фрагмент #${c.id}`}
            title={c.edited ? "змінений фрагмент переозвучиться в будь-якому разі" : "переозвучити цей фрагмент"}
            onCheckedChange={onToggle}
          />
          <span className="text-foreground">#{c.id}</span>
          <span>
            {fmt.clock(c.start)}–{fmt.clock(c.end)}
          </span>
          {c.similarity !== null && (
            <span title="схожість із еталоном голосу">sim {c.similarity.toFixed(3)}</span>
          )}
          {c.problems.map((p) => (
            <Badge key={p} variant="warning">
              {p}
            </Badge>
          ))}
          {c.edited && <Badge title="аудіо ще зі старим текстом — перегенеруйте фрагмент">текст змінено</Badge>}
        </div>
        <AudioPlayer
          key={version}
          className="min-w-48 flex-1"
          src={`${fileUrl(c.wav)}&v=${version}`}
          durationSec={c.end - c.start}
        />
        {canEdit && draft === null && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            disabled={save.isPending}
            onClick={() => {
              save.reset();
              setDraft(c.script);
            }}
          >
            <PencilIcon className="size-3.5" />
            Правити
          </Button>
        )}
        {canEdit && draft === null && c.edited && c.original !== null && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            title="повернути текст, з яким фрагмент озвучено"
            disabled={save.isPending}
            onClick={() => commit(c.original!)}
          >
            <Undo2Icon className="size-3.5" />
            повернути
          </Button>
        )}
        {onRegen && (
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" disabled={busy} onClick={onRegen}>
            <RefreshCwIcon className="size-3.5" />
            Новий дубль
          </Button>
        )}
      </div>

      {draft === null ? (
        <button
          type="button"
          className={cn("text-muted-foreground text-left text-xs", !full && "line-clamp-2", c.edited && "text-foreground")}
          onClick={() => setFull((was) => !was)}
        >
          {shown}
        </button>
      ) : (
        <div className="grid gap-1.5">
          <Textarea
            value={draft}
            rows={6}
            autoFocus
            spellCheck={false}
            className="resize-y text-xs leading-relaxed"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                if (!unchanged && length <= BLOCK_SPLIT_AT) commit(draft);
              }
              if (e.key === "Escape") setDraft(null);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={save.isPending || length === 0 || unchanged || length > BLOCK_SPLIT_AT}
              onClick={() => commit(draft)}
            >
              {save.isPending ? "зберігаю…" : "Зберегти"}
            </Button>
            <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => setDraft(null)}>
              Скасувати
            </Button>
            <span className="text-muted-foreground ml-auto text-xs tabular-nums">
              {length} симв. ≈ {fmt.clock(Math.round(length / CHARS_PER_SEC))}
            </span>
          </div>
          {length > BLOCK_SPLIT_AT && (
            <Note className="text-warning text-xs">довше за {BLOCK_SPLIT_AT} симв. — чанкер поділить фрагмент</Note>
          )}
        </div>
      )}
      <ErrorNote error={save.error} />
    </div>
  );
}
