import { useRef, useState } from "react";
import { Trash2Icon, UploadIcon } from "lucide-react";
import { fileUrl, type EnhanceSource, type EnhanceSourceKind } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { AudioPlayer, Button, ErrorNote, InfoTip, Label, Note } from "@/shared/ui";
import { useAddEnhanceSource, useEnhanceSources, useRemoveEnhanceSource } from "@/entities/enhance";

const GROUPS: { kind: EnhanceSourceKind; title: string; info: string }[] = [
  {
    kind: "upload",
    title: "Мої записи",
    info:
      "Те, що записано на свій мікрофон. Приймає звук і відео (звук береться з контейнера) " +
      "і зберігає без втрат у FLAC у даних пісочниці.",
  },
  {
    kind: "record",
    title: "Еталони голосу",
    info: "Сирі записи, з яких озвучка клонує голос каналу (records/ у даних Qwen3-TTS).",
  },
  {
    kind: "tts",
    title: "Qwen3-TTS",
    info: "Фінали озвучки відео — 24 кГц моно, свіжі зверху.",
  },
];

/** Скільки фіналів видно, доки список не розгорнули. */
const FOLD = 4;

/**
 * Звідки брати звук. Обраний рядок розгортає програвач — послухати джерело
 * перед прогоном і знайти секунди фрагмента.
 */
export function SourcePicker({ value, onChange }: { value: string | null; onChange: (path: string) => void }) {
  const { data: sources, isLoading } = useEnhanceSources();
  const add = useAddEnhanceSource();
  const remove = useRemoveEnhanceSource();
  const input = useRef<HTMLInputElement>(null);
  const [unfolded, setUnfolded] = useState(false);

  if (isLoading) return <Note>завантажую…</Note>;

  return (
    <div className="grid gap-4">
      {GROUPS.map((group) => {
        const all = (sources ?? []).filter((s) => s.kind === group.kind);
        const folded = group.kind === "tts" && !unfolded && all.length > FOLD;
        // Обраний рядок лишається видно, навіть коли список згорнуто.
        const shown = folded ? all.filter((s, i) => i < FOLD || s.path === value) : all;

        return (
          <div key={group.kind} className="grid gap-1.5">
            <div className="flex items-center gap-1">
              <Label asChild>
                <span>{group.title}</span>
              </Label>
              <InfoTip>{group.info}</InfoTip>
              {group.kind === "upload" && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto h-6 px-2 text-xs"
                    disabled={add.isPending}
                    onClick={() => input.current?.click()}
                  >
                    <UploadIcon className="size-3.5" />
                    {add.isPending ? "завантажую…" : "Завантажити"}
                  </Button>
                  <input
                    ref={input}
                    type="file"
                    accept="audio/*,video/*,.mkv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) add.mutate(file, { onSuccess: (list) => pickNewest(list, onChange) });
                    }}
                  />
                </>
              )}
            </div>

            {group.kind === "upload" && <ErrorNote error={add.error ?? remove.error} />}
            {all.length === 0 && <Note className="text-xs">порожньо</Note>}

            {shown.map((s) => (
              <SourceRow
                key={s.path}
                source={s}
                selected={s.path === value}
                onSelect={() => onChange(s.path)}
                onRemove={s.kind === "upload" ? () => remove.mutate(s.path) : undefined}
              />
            ))}

            {group.kind === "tts" && all.length > FOLD && (
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground w-fit text-xs"
                onClick={() => setUnfolded((was) => !was)}
              >
                {unfolded ? "згорнути" : `ще ${all.length - FOLD}`}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Щойно завантажений запис — одразу обраний: його ж для того й несли. */
function pickNewest(list: EnhanceSource[], onChange: (path: string) => void) {
  const newest = list.filter((s) => s.kind === "upload").sort((a, b) => b.createdAt - a.createdAt)[0];
  if (newest) onChange(newest.path);
}

function SourceRow({
  source: s,
  selected,
  onSelect,
  onRemove,
}: {
  source: EnhanceSource;
  selected: boolean;
  onSelect: () => void;
  onRemove?: () => void;
}) {
  return (
    <div className={cn("grid gap-1.5 rounded-md border px-2.5 py-1.5", selected && "border-primary bg-primary/5")}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={selected}
          className="flex min-w-0 flex-1 items-baseline gap-2 text-left"
          onClick={onSelect}
        >
          <span className={cn("truncate text-sm", selected && "text-primary")}>{s.label}</span>
          <span className="text-muted-foreground ml-auto shrink-0 font-mono text-[11px] tabular-nums">
            {s.durationSec !== null ? fmt.clock(s.durationSec) : "—"} · {fmt.stamp(s.createdAt)}
          </span>
        </button>
        {onRemove && (
          <Button variant="ghost" size="icon-sm" title="видалити запис" onClick={onRemove}>
            <Trash2Icon className="size-3.5" />
          </Button>
        )}
      </div>
      {selected && <AudioPlayer src={fileUrl(s.path)} durationSec={s.durationSec} />}
    </div>
  );
}
