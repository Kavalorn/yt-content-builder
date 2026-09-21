import { useNavigate } from "@tanstack/react-router";
import { SparklesIcon } from "lucide-react";
import { Button } from "@/shared/ui";
import { useDraft } from "@/features/create-job";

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
 * Посилання на чуже відео йде в джерела навмисно: сценарій пишеться за
 * джерелами, і найкорисніше з них тут — те саме відео, з якого тема й узялась.
 */
export function PlanButton({
  title,
  source,
  label = "Зробити відео",
  variant = "outline",
  className,
}: {
  title: string;
  /** Посилання, яке варто покласти в джерела: чуже відео або пошук по фразі. */
  source?: string;
  label?: string;
  variant?: "default" | "outline" | "ghost";
  className?: string;
}) {
  const navigate = useNavigate();
  const patch = useDraft((s) => s.patch);

  return (
    <Button
      size="sm"
      variant={variant}
      className={className}
      onClick={() => {
        patch({ title, refs: source ?? "" });
        void navigate({ to: "/new" });
      }}
      title="перенести в чернетку нового відео"
    >
      <SparklesIcon />
      {label}
    </Button>
  );
}
