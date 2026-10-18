import type { ReactNode } from "react";
import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { ErrorNote } from "./note";

/**
 * «Ви впевнені?» перед дією, яку не скасувати, — одним реченням про наслідки.
 *
 * Заведено 2026-10-18 після того, як блог зі списку джерел прибрався одним
 * випадковим клацанням разом зі своїми статтями.
 */
export function ConfirmDialog({
  open,
  title = "Ви впевнені?",
  children,
  action,
  busy = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title?: string;
  /** Що станеться — одне речення. */
  children: ReactNode;
  /** Підпис кнопки згоди: дієсловом, не «Так». */
  action: string;
  busy?: boolean;
  error?: unknown;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{children}</DialogDescription>
        </DialogHeader>
        <ErrorNote error={error} />
        <DialogFooter>
          <Button variant="ghost" disabled={busy} onClick={onCancel}>
            Скасувати
          </Button>
          <Button variant="destructive" disabled={busy} onClick={onConfirm}>
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
