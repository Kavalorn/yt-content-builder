import { fileUrl, type ImageShot } from "@/shared/api";
import { fmt } from "@/shared/lib";

/**
 * Сітка кадрів пісочниці. Плитки однакові (16:9, кадр вписаний цілим), а під
 * кожною — розмір і ціна: моделі порівнюють і за тим, що вони віддали, а не
 * лише за картинкою. Плитка — зменшена копія: кадр OpenRouter важить
 * мегабайти, а сітка їх десятки.
 */
export function ShotGrid({
  shots,
  pending = 0,
  withModel = false,
  onOpen,
}: {
  shots: ImageShot[];
  /** Кадри прогону, яких ще немає: видно, скількох чекати. */
  pending?: number;
  /** Підписувати модель — у сітці з кадрами різних моделей. */
  withModel?: boolean;
  onOpen: (index: number) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      {shots.map((s, i) => (
        <button
          key={s.path}
          type="button"
          title={describe(s)}
          onClick={() => onOpen(i)}
          className="group grid min-w-0 gap-1 text-left"
        >
          <div className="bg-sunken group-hover:border-primary/60 aspect-video overflow-hidden rounded-md border transition-colors">
            <img
              src={`${fileUrl(s.path)}&w=420`}
              alt="кадр"
              className="size-full object-contain"
              loading="lazy"
            />
          </div>
          <span className="text-muted-foreground truncate font-mono text-[11px] tabular-nums">
            {caption(s, withModel)}
          </span>
        </button>
      ))}
      {Array.from({ length: pending }, (_, i) => (
        <div
          key={`pending-${i}`}
          className="bg-sunken text-muted-foreground flex aspect-video items-center justify-center rounded-md border border-dashed text-xs"
        >
          малюється
        </div>
      ))}
    </div>
  );
}

/** «0.007», а не «0.0070»: хвостові нулі читаються як точність, якої немає. */
export const usd = (value: number) => String(Number(value.toFixed(4)));

/** `google/gemini-3.1-flash-image` → `gemini-3.1-flash-image`: автор у підписі плитки — зайве. */
export const shortModel = (id: string) => id.split("/").pop() ?? id;

export const dims = (s: ImageShot) =>
  s.width && s.height
    ? `${s.width}×${s.height}${s.native ? ` (модель дала ${s.native.width}×${s.native.height})` : ""}`
    : "";

const caption = (s: ImageShot, withModel: boolean) =>
  [
    withModel ? shortModel(s.model) : null,
    s.width && s.height ? `${s.width}×${s.height}` : null,
    s.cost !== null ? `$${usd(s.cost)}` : null,
  ]
    .filter(Boolean)
    .join(" · ") || fmt.stamp(s.createdAt);

export const describe = (s: ImageShot) =>
  [
    fmt.stamp(s.createdAt),
    s.model,
    [dims(s), s.cost !== null ? `$${usd(s.cost)}` : null].filter(Boolean).join(" · ") || null,
    Object.entries(s.params)
      .map(([k, v]) => `${k}=${v}`)
      .join(", ") || null,
    s.refs?.length ? `референсів: ${s.refs.length}` : null,
    s.prompt,
  ]
    .filter(Boolean)
    .join("\n");
