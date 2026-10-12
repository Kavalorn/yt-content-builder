import { useRouter } from "next/navigation";
import { SparklesIcon } from "lucide-react";
import { Button } from "@/shared/ui";
import { cn } from "@/shared/lib";
import { draftFilled, useDraft, useSaveDraft } from "@/features/create-job";

/**
 * Із чужої ідеї — у власну задачу.
 *
 * Дошка трендів має сенс рівно доти, доки з неї є вихід. Знайти тему й потім
 * вручну переносити назву в іншу вкладку — це той самий розрив, через який
 * підбірки посилань живуть у нотатнику й вмирають там же.
 *
 * Заповнюємо чернетку, а не створюємо задачу: тема — це ще не відео. Опис,
 * тривалість і джерела людина допише у формі, і саме там ухвалюється рішення
 * знімати. Кнопка лише переносить те, що вже набране.
 *
 * Форма при цьому починається з чистого аркуша. Раніше тема лягала поверх
 * того, що вже було у формі, і виходила химера: нова назва зі старим описом,
 * а збереження затирало відкриту чернетку. Тепер написане руками спершу
 * лягає окремою чернеткою на сервер — і нічого не губиться.
 *
 * Посилання на чуже відео йде в джерела навмисно: сценарій пишеться за
 * джерелами, і найкорисніше з них тут — те саме відео, з якого тема й узялась.
 */

/**
 * Що кнопка сама поклала у форму востаннє.
 *
 * Таку форму зберігати нема чого: це ще не робота людини, а попередня тема з
 * дошки, від якої вона передумала. Інакше кожна друга тема лишала б по собі
 * чернетку.
 */
let placed: { title: string; refs: string } | null = null;

export function PlanButton({
  title,
  source,
  label = "Зробити відео",
  variant = "outline",
  className,
}: {
  title: string;
  /** Посилання, яке варто покласти в джерела: чуже відео або новина. */
  source?: string;
  label?: string;
  variant?: "default" | "outline" | "ghost";
  className?: string;
}) {
  const router = useRouter();
  const save = useSaveDraft();

  const plan = async () => {
    const form = useDraft.getState();
    const untouched =
      placed !== null &&
      form.savedId === null &&
      form.title === placed.title &&
      form.refs === placed.refs &&
      !form.description.trim() &&
      !form.scriptText.trim() &&
      !form.research;

    if (draftFilled(form) && !untouched) {
      try {
        await save.mutateAsync(form);
      } catch {
        // Не вдалося відкласти написане — форму не чіпаємо: краще без нової
        // теми, ніж без того, що людина писала.
        return;
      }
    }

    // Чиститься лише написане. Голос, тривалість і моделі — це звички, а не
    // зміст старої теми, і вибирати їх заново заради нової нема за що.
    const refs = source ?? "";
    form.patch({ savedId: null, title, refs, description: "", scriptText: "", research: null });
    placed = { title, refs };
    router.push("/new");
  };

  return (
    <Button
      size="sm"
      variant={variant}
      className={cn(save.isError && "text-destructive", className)}
      disabled={save.isPending}
      onClick={() => void plan()}
      title={
        save.isError
          ? "не вдалося зберегти те, що вже є у формі, — спробуйте ще раз"
          : "у чернетку нового відео"
      }
      aria-label={label || "Зробити відео"}
    >
      <SparklesIcon />
      {label}
    </Button>
  );
}
