import { useEffect, useState } from "react";
import { PencilIcon, PlusIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { fileUrl, type VoiceAnchor } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  AudioPlayer,
  Badge,
  Button,
  ConfirmDialog,
  ErrorNote,
  Field,
  FieldRow,
  Input,
  Note,
  Textarea,
} from "@/shared/ui";
import { useAddVoice, useEditVoice, useRemoveVoice, useVoiceAnchors } from "@/entities/speech";

/** Перевірений діапазон запису — заміри `qwen3tts.anchor.GOOD_SEC`. */
const GOOD_SEC = [6, 18] as const;

/** Ім'я голосу з імені файлу: те, що сервер прийме, — літери, цифри, `_`, `-`, `.`. */
const nameFromFile = (file: string) =>
  file
    .replace(/\.[^.]+$/, "")
    .replace(/[^\p{L}\p{N}_.-]+/gu, "_")
    .replace(/^[_.-]+|_+$/g, "")
    .slice(0, 40);

/**
 * Голоси локальної озвучки — ті, що обирають у задачі. Новий робиться зі свого
 * запису й точного тексту до нього; текст виправляють будь-якому, а
 * перейменувати й прибрати можна лише доданий тут.
 */
export function VoiceAnchors() {
  const { data: voices = [], isPending } = useVoiceAnchors();
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [doomed, setDoomed] = useState<VoiceAnchor | null>(null);
  const remove = useRemoveVoice();

  if (isPending) return <Note>читаю голоси…</Note>;

  return (
    <div className="grid gap-4">
      {voices.length === 0 ? (
        <Note>Голосів немає — додайте перший зі свого запису</Note>
      ) : (
        <div className="grid gap-1.5">
          {voices.map((v) => (
            <VoiceRow
              key={v.name}
              voice={v}
              open={open === v.name}
              onToggle={() => setOpen((was) => (was === v.name ? null : v.name))}
              onOpen={() => setOpen(v.name)}
              onEdited={setOpen}
              onRemove={v.removable ? () => setDoomed(v) : undefined}
            />
          ))}
        </div>
      )}

      {adding || voices.length === 0 ? (
        <AddVoice
          onDone={(name) => {
            setAdding(false);
            setOpen(name);
          }}
          onCancel={voices.length ? () => setAdding(false) : undefined}
        />
      ) : (
        <Button variant="outline" size="sm" className="w-fit" onClick={() => setAdding(true)}>
          <PlusIcon />
          Додати голос
        </Button>
      )}

      <ConfirmDialog
        open={doomed !== null}
        title={`Прибрати голос «${doomed?.name ?? ""}»?`}
        action="Прибрати"
        busy={remove.isPending}
        error={remove.error}
        onCancel={() => {
          setDoomed(null);
          remove.reset();
        }}
        onConfirm={() => doomed && remove.mutate(doomed.name, { onSuccess: () => setDoomed(null) })}
      >
        Запис і anchor зникнуть з диска й з вибору голосу.
      </ConfirmDialog>
    </div>
  );
}

function VoiceRow({
  voice: v,
  open,
  onToggle,
  onOpen,
  onEdited,
  onRemove,
}: {
  voice: VoiceAnchor;
  open: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** Нове ім'я — рядок перемонтується під ним, і розкритим має лишитись він. */
  onEdited: (name: string) => void;
  onRemove?: () => void;
}) {
  const busy = v.activeUse > 0;
  const [editing, setEditing] = useState(false);

  // Згорнутий рядок кидає незбережене: наступного разу він розкривається просто записом.
  useEffect(() => {
    if (!open) setEditing(false);
  }, [open]);

  return (
    <div className={cn("grid gap-2 rounded-md border px-2.5 py-1.5", open && "border-primary/50")}>
      <div className="flex min-h-7 items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          onClick={onToggle}
        >
          <span className={cn("truncate text-sm font-medium", open && "text-primary")}>{v.name}</span>
          {v.isDefault && <Badge variant="secondary">типовий</Badge>}
          <span className="text-muted-foreground ml-auto flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums">
            {v.usedBy > 0 && <span title="задач із цим голосом">задач: {v.usedBy}</span>}
            <span
              className={cn(!v.goodLength && "text-warning")}
              title={v.goodLength ? undefined : `найкраще ${GOOD_SEC[0]}–${GOOD_SEC[1]} с`}
            >
              {v.durationSec !== null ? fmt.clock(v.durationSec) : "—"}
            </span>
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon-sm"
          title={busy ? "голосом озвучується задача в роботі" : "змінити ім'я чи текст"}
          disabled={busy}
          onClick={() => {
            setEditing(true);
            onOpen();
          }}
        >
          <PencilIcon className="size-3.5" />
        </Button>
        {onRemove && (
          <Button
            variant="ghost"
            size="icon-sm"
            title={busy ? "голосом озвучується задача в роботі" : "прибрати голос"}
            disabled={busy}
            onClick={onRemove}
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        )}
      </div>

      {open && (
        <>
          <AudioPlayer src={fileUrl(v.path)} durationSec={v.durationSec} />
          {editing ? (
            <EditVoice
              voice={v}
              onDone={(name) => {
                setEditing(false);
                onEdited(name);
              }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            v.text && (
              <p className="text-muted-foreground max-h-32 overflow-y-auto text-xs whitespace-pre-wrap">{v.text}</p>
            )
          )}
        </>
      )}
    </div>
  );
}

/** Ім'я — лише доданому тут голосу; текст — будь-якому, а запис лишається той самий. */
function EditVoice({
  voice: v,
  onDone,
  onCancel,
}: {
  voice: VoiceAnchor;
  onDone: (name: string) => void;
  onCancel: () => void;
}) {
  const edit = useEditVoice();
  const [name, setName] = useState(v.name);
  const [text, setText] = useState(v.text);

  const to = name.trim();
  const typed = text.trim();
  const ready = to !== "" && typed !== "" && (to !== v.name || typed !== v.text);

  return (
    <div className="bg-sunken grid gap-3 rounded-md border p-3">
      <Field
        label="Ім'я"
        info={
          <p>
            Під цим ім&apos;ям голос стоїть у виборі голосу задачі; задачі, озвучені ним, переходять на нове. Літери,
            цифри, «_», «-» і «.». Вбудовані голоси й типовий із config.json не перейменовуються.
          </p>
        }
      >
        <Input
          value={name}
          maxLength={40}
          disabled={!v.removable || edit.isPending}
          title={v.removable ? undefined : v.isDefault ? "типовий голос" : "вбудований голос"}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>

      <Field
        label="Текст запису"
        info={
          <p>
            Що сказано в записі — слово в слово. Запис не змінюється: виправляють текст, коли він розійшовся зі звуком.
            Готові чанки задач лишаються як є — новий текст діє з наступної озвучки.
          </p>
        }
        meta={typed && `${typed.length} симв.`}
      >
        <Textarea rows={4} value={text} disabled={edit.isPending} onChange={(e) => setText(e.target.value)} />
      </Field>

      <ErrorNote error={edit.error} />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={!ready || edit.isPending}
          onClick={() =>
            edit.mutate(
              {
                voice: v.name,
                ...(to !== v.name && { name: to }),
                ...(typed !== v.text && { text: typed }),
              },
              { onSuccess: () => onDone(to) },
            )
          }
        >
          {edit.isPending ? "зберігаю…" : "Зберегти"}
        </Button>
        <Button variant="ghost" size="sm" disabled={edit.isPending} onClick={onCancel}>
          скасувати
        </Button>
      </div>
    </div>
  );
}

/** Запис, ім'я й текст — і сервер робить з них голос. Поки текст набирають, запис можна слухати. */
function AddVoice({ onDone, onCancel }: { onDone: (name: string) => void; onCancel?: () => void }) {
  const add = useAddVoice();
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState<string | null>(null);
  const [sec, setSec] = useState<number | null>(null);

  // Свій запис грається з пам'яті браузера — на сервер він їде лише кнопкою.
  useEffect(() => {
    if (!file) return;
    const next = URL.createObjectURL(file);
    setUrl(next);
    setSec(null);
    const probe = new Audio();
    probe.preload = "metadata";
    probe.onloadedmetadata = () => setSec(Number.isFinite(probe.duration) ? probe.duration : null);
    probe.src = next;
    return () => {
      probe.src = "";
      URL.revokeObjectURL(next);
    };
  }, [file]);

  const typed = text.trim();
  const ready = file !== null && name.trim() !== "" && typed !== "";
  const good = sec === null || (sec >= GOOD_SEC[0] && sec <= GOOD_SEC[1]);

  return (
    <div className="bg-sunken grid gap-3 rounded-md border p-3">
      <FieldRow>
        <Field
          label="Ім'я"
          info="Під цим ім'ям голос з'явиться у виборі голосу задачі. Літери, цифри, «_», «-» і «.»."
        >
          <Input value={name} maxLength={40} placeholder="my_voice" onChange={(e) => setName(e.target.value)} />
        </Field>

        <Field
          as="div"
          label="Запис"
          info={
            <p>
              Чистий голос без музики й шумів, одна людина. Найкраще {GOOD_SEC[0]}–{GOOD_SEC[1]} секунд: коротший
              запис передає мало, довший модель тримає гірше. Звук або відео — звук береться з контейнера.
            </p>
          }
          meta={sec !== null && <span className={cn(!good && "text-warning")}>{fmt.clock(sec)}</span>}
        >
          <label
            className={cn(
              "hover:border-primary/50 flex h-9 cursor-pointer items-center gap-2 rounded-md border border-dashed px-3 text-sm transition-colors",
              add.isPending && "pointer-events-none opacity-50",
            )}
          >
            <input
              type="file"
              className="sr-only"
              accept="audio/*,video/*,.mkv"
              disabled={add.isPending}
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null;
                e.target.value = "";
                if (!picked) return;
                setFile(picked);
                if (!name.trim()) setName(nameFromFile(picked.name));
              }}
            />
            <UploadIcon className="text-primary size-4 shrink-0" />
            <span className="truncate">{file ? file.name : "обрати файл"}</span>
          </label>
        </Field>
      </FieldRow>

      {/* Тривалість доходить після метаданих, а програвач бере її лише на старті. */}
      {url && <AudioPlayer key={`${url}|${sec ?? ""}`} src={url} durationSec={sec} />}

      <Field
        label="Текст запису"
        info={
          <p>
            Що сказано в записі — слово в слово, з тими самими числами й назвами. Модель зіставляє текст зі звуком:
            пропущене чи зайве слово псує голос у кожному чанку озвучки.
          </p>
        }
        meta={typed && `${typed.length} симв.`}
      >
        <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>

      <ErrorNote error={add.error} />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={!ready || add.isPending}
          onClick={() =>
            file &&
            add.mutate({ name: name.trim(), text: typed, file }, { onSuccess: () => onDone(name.trim()) })
          }
        >
          {add.isPending ? "роблю голос…" : "Додати голос"}
        </Button>
        {onCancel && (
          <Button variant="ghost" size="sm" disabled={add.isPending} onClick={onCancel}>
            скасувати
          </Button>
        )}
      </div>
    </div>
  );
}
