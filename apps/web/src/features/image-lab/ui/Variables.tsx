import { THUMB_VARIABLES, type JobSummary } from "@/shared/api";
import { cn } from "@/shared/lib";
import { InfoTip, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

/**
 * Змінні шаблону під полем промпту: клік вставляє `{{назва}}` туди, де курсор.
 * Уже вжиті підсвічені; одруківки (`{{scenrio}}`) названо окремо — модель їх
 * побачила б буквально.
 */
export function VariableChips({
  used,
  unknown,
  onInsert,
}: {
  used: string[];
  unknown: string[];
  onInsert: (name: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground flex items-center gap-1">
        змінні
        <InfoTip>
          Змінні підставляються з задачі: на кроці мініатюри — з її власної, тут, у пісочниці, — з
          тієї, що обрано нижче. Промпт іде моделі вже з ними, без Клода. {"{{scenario}}"} — весь
          сценарій: моделі, що читають довгий текст (Gemini, Muse), самі вирішують, що малювати.
        </InfoTip>
      </span>
      {THUMB_VARIABLES.map((v) => (
        <button
          key={v.name}
          type="button"
          title={v.hint}
          onClick={() => onInsert(v.name)}
          className={cn(
            "rounded border px-1.5 py-0.5 font-mono transition-colors",
            used.includes(v.name)
              ? "border-primary/60 text-primary"
              : "text-muted-foreground hover:border-primary/40 hover:text-foreground",
          )}
        >
          {`{{${v.name}}}`}
        </button>
      ))}
      {unknown.length > 0 && (
        <span className="text-amber-500">невідомі: {unknown.map((n) => `{{${n}}}`).join(", ")}</span>
      )}
    </div>
  );
}

const NONE = "__none";

/** З якої задачі брати значення змінних у пісочниці. */
export function JobPicker({
  jobs,
  jobId,
  onChange,
  length,
  missing,
  loading,
}: {
  jobs: JobSummary[];
  jobId: string | null;
  onChange: (id: string | null) => void;
  /** Довжина промпту з підставленими значеннями. */
  length: number | null;
  /** Змінні, яким у цій задачі нема значення (сценарій ще не написано). */
  missing: string[];
  loading: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted-foreground">змінні з задачі</span>
      <Select value={jobId ?? NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
        <SelectTrigger className="h-8 max-w-72 min-w-48 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>не обрано</SelectItem>
          {jobs.map((j) => (
            <SelectItem key={j.id} value={j.id}>
              {j.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {loading ? (
        <span className="text-muted-foreground">читаю сценарій…</span>
      ) : length !== null ? (
        <span className="text-muted-foreground font-mono tabular-nums">промпт {length} знаків</span>
      ) : (
        <span className="text-amber-500">без задачі змінним нема звідки взятись</span>
      )}
      {missing.length > 0 && (
        <span className="text-amber-500">порожні: {missing.map((n) => `{{${n}}}`).join(", ")}</span>
      )}
    </div>
  );
}
