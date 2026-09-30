import { fileUrl, type ThumbLibraryPlan } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Checkbox, ErrorNote, InfoTip, Label } from "@/shared/ui";

/** Тло каналу — на ньому знаки й стоятимуть у кадрі, як на сторінці бібліотеки. */
const CHANNEL_BG = "#1a1e23";

/**
 * Файли бібліотеки, що підуть із цим промптом, — видно до прогону, з тими
 * самими номерами, під якими модель їх отримає. Так відрізняється «логотип
 * пішов референсом» від «модель намалювала його з пам'яті».
 */
export function LibraryRefs({
  on,
  onToggle,
  plan,
  first,
  error,
}: {
  on: boolean;
  onToggle: (on: boolean) => void;
  plan: ThumbLibraryPlan | undefined;
  /** Скільки своїх референсів іде перед файлами бібліотеки. */
  first: number;
  error: unknown;
}) {
  const files = on ? (plan?.files ?? []) : [];
  const found = plan?.found ?? 0;
  const state = !on
    ? "вимкнено"
    : !plan
      ? "шукаю…"
      : found === 0
        ? "нічого не знайшлось"
        : files.length < found
          ? `${files.length} з ${found} — решта не влізла`
          : `${files.length}`;

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Checkbox id="lab-library" checked={on} onCheckedChange={(v) => onToggle(v === true)} />
        <Label htmlFor="lab-library">З бібліотеки</Label>
        <InfoTip>
          Файли наборів бібліотеки, чию назву знайдено в написі — тексті промпту в лапках, як
          «Top text: &quot;AMD&quot;», — а з обраною задачею ще й у її назві, описі й сценарії. Решта
          промпту не рахується: «YouTube thumbnail» не тягне знак YouTube. Ідуть після своїх референсів,
          скільки влізе в ліміт моделі, і промпт дізнається, котра картинка що. Галочка зберігається в
          шаблоні: крок мініатюри підкладає файли так само — лише якщо вона стоїть у його шаблоні.
          Набори й назви файлів — на сторінці «Бібліотека».
        </InfoTip>
        <span
          className={cn(
            "ml-auto text-xs font-normal tabular-nums",
            on && plan && files.length < found ? "text-amber-500" : "text-muted-foreground",
          )}
        >
          {state}
        </span>
      </div>

      {files.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
          {files.map((file, i) => {
            const raster = !file.path.toLowerCase().endsWith(".svg");
            return (
              <div
                key={file.path}
                title={`${first + i + 1}: ${file.label} · ${file.set}`}
                className="border-primary/60 relative grid aspect-video place-items-center overflow-hidden rounded-md border-2 border-dashed p-3"
                style={{ background: CHANNEL_BG }}
              >
                <img
                  src={raster ? `${fileUrl(file.path)}&w=320` : fileUrl(file.path)}
                  alt={file.label}
                  className="max-h-full max-w-full object-contain"
                  loading="lazy"
                />
                <span className="bg-primary text-primary-foreground absolute top-1 left-1 grid size-5 place-items-center rounded-full text-[11px] font-semibold tabular-nums">
                  {first + i + 1}
                </span>
                <span className="absolute right-1 bottom-0.5 left-1 truncate text-center text-[11px] text-white/80">
                  {file.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <ErrorNote error={on ? error : null} />
    </div>
  );
}
