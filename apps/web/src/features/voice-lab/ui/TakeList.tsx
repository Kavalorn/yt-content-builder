import { DownloadIcon } from "lucide-react";
import { fileUrl, type VoiceTake } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { AudioPlayer, Button } from "@/shared/ui";
import { takePrice } from "../model/pricing";

/** `fish-audio/s2.1-pro` → `s2.1-pro`: автор у підписі запису — зайве. */
export const shortModel = (id: string) => id.split("/").pop() ?? id;

/**
 * Записи пісочниці. Звучить рівно один — програвач сам зупиняє сусіда, — тож
 * порівнюють, клацаючи рядок за рядком. Під кожним — чим і за скільки
 * записано: моделі порівнюють і за ціною секунди, а не лише на слух.
 */
export function TakeList({
  takes,
  pending = 0,
  withModel = false,
  withText = true,
  text,
  onText,
}: {
  takes: VoiceTake[];
  /** Дублі прогону, яких ще немає: видно, скількох чекати. */
  pending?: number;
  /** Підписувати модель — у списку із записами різних моделей. */
  withModel?: boolean;
  withText?: boolean;
  /** Поточний текст у полі — кнопка «Текст у поле» лише там, де він інший. */
  text?: string;
  onText?: (text: string) => void;
}) {
  return (
    <div className="grid gap-2">
      {takes.map((t) => (
        <TakeRow
          key={t.path}
          take={t}
          withModel={withModel}
          withText={withText}
          onText={onText && t.text.trim() !== text?.trim() ? () => onText(t.text) : undefined}
        />
      ))}
      {Array.from({ length: pending }, (_, i) => (
        <div
          key={`pending-${i}`}
          className="text-muted-foreground rounded-md border border-dashed px-3 py-2.5 text-xs"
        >
          записується
        </div>
      ))}
    </div>
  );
}

function TakeRow({
  take,
  withModel,
  withText,
  onText,
}: {
  take: VoiceTake;
  withModel: boolean;
  withText: boolean;
  onText?: () => void;
}) {
  const src = fileUrl(take.path);
  const ext = take.path.split(".").pop() ?? "mp3";
  const price = takePrice(take);

  return (
    <div className="grid gap-1.5 rounded-md border px-3 py-2">
      <AudioPlayer src={src} durationSec={take.durationSec} />
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums">
        {withModel && <span className="text-foreground">{shortModel(take.model)}</span>}
        <span title={take.clone ? "клон еталонного голосу каналу" : undefined}>
          {take.clone ? `клон ${take.clone}` : (take.voice ?? "типовий голос")}
        </span>
        {take.speed !== undefined && <span>×{take.speed}</span>}
        {take.durationSec !== null && <span>{take.durationSec.toFixed(1)} с</span>}
        {price && (
          <span title={take.cost === null ? "оцінка за каталогом" : take.provider}>{price}</span>
        )}
        <span>{fmt.stamp(take.createdAt)}</span>
        <div className="ml-auto flex items-center gap-1">
          {onText && (
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={onText}>
              Текст у поле
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" asChild title="завантажити">
            <a href={src} download={`${shortModel(take.model)}-${take.createdAt}.${ext}`}>
              <DownloadIcon className="size-3.5" />
            </a>
          </Button>
        </div>
      </div>
      {withText && (
        <p className="text-muted-foreground line-clamp-2 text-xs" title={take.text}>
          {take.text}
        </p>
      )}
    </div>
  );
}
