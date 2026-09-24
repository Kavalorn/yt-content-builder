import type { ComponentProps } from "react";
import { AlertCircleIcon } from "lucide-react";
import { cn } from "@/shared/lib";
import { Alert, AlertDescription } from "./alert";

/**
 * Приглушений рядок стану: «порожньо», «завантажую…», «обнулиться о 10:00».
 *
 * Не для пояснень. Як і чому щось працює — у `InfoTip` поруч із тим, що
 * пояснюється; `bun run lint` не пропустить тут абзацу.
 */
function Note({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="note"
      className={cn("text-muted-foreground text-sm leading-snug", className)}
      {...props}
    />
  );
}

/** Помилка мутації або запиту — приймає те, що прилетіло в catch. */
function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;

  return (
    <Alert variant="destructive">
      <AlertCircleIcon />
      <AlertDescription>{error instanceof Error ? error.message : String(error)}</AlertDescription>
    </Alert>
  );
}

export { Note, ErrorNote };
