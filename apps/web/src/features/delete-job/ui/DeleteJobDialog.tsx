import { AlertCircleIcon, TriangleAlertIcon } from "lucide-react";
import type { Job, PurgeResult } from "@/shared/api";
import { fmt } from "@/shared/lib";
import {
  Alert,
  AlertDescription,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorNote,
  InfoTip,
  Note,
} from "@/shared/ui";
import { usePurgePlan } from "@/entities/job";

/**
 * «Ви впевнені?» — з переліком того, що зникне.
 *
 * Питання без списку тут було б порожньою формальністю: артефакти одного відео
 * розкидані по трьох проєктах, і на око ніхто не пам'ятає, що за задачею стоїть
 * 70 МБ і правки у двох чужих файлах. Тому спершу план, а вже потім кнопка.
 */
export function DeleteJobDialog({
  job,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  job: Job;
  busy: boolean;
  error: unknown;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { data: plan, isPending } = usePurgePlan(job.id);

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ви впевнені?</DialogTitle>
          <DialogDescription>
            <b className="text-foreground">«{job.title}»</b> зникне разом із файлами на диску. Це
            не скасовується.
          </DialogDescription>
        </DialogHeader>

        {isPending && <Note>рахую, що саме зникне…</Note>}

        {plan?.running && (
          <Alert variant="warning">
            <TriangleAlertIcon />
            <AlertDescription className="flex flex-row items-center gap-1">
              Задача працює — спершу зупиніть її
              <InfoTip>Інакше крок писатиме в теки, які в цю мить видаляються.</InfoTip>
            </AlertDescription>
          </Alert>
        )}

        {plan && plan.targets.length > 0 && (
          <ul className="bg-sunken grid gap-1 rounded-md border p-2.5 text-xs">
            {plan.targets.map((target) => (
              <li key={target.path} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3">
                <span className="font-medium">{target.label}</span>
                <span className="text-muted-foreground tabular-nums">
                  {target.bytes > 0 ? fmt.megabytes(target.bytes) : "—"}
                </span>
                <span
                  className="text-muted-foreground col-span-2 truncate font-mono"
                  title={target.path}
                >
                  {target.path}
                </span>
              </li>
            ))}
          </ul>
        )}

        {plan && plan.targets.length === 0 && !isPending && (
          <Note>На диску нічого немає — піде тільки запис</Note>
        )}

        {plan && plan.edits.length > 0 && (
          <Note className="flex flex-wrap items-center gap-x-1">
            Плюс правки: {plan.edits.map((e) => e.label).join(", ")}
            <InfoTip>
              Композицію треба зняти з <code>Root.tsx</code> обов'язково — інакше зникла тека
              погасить усі відео проєкту, не тільки це.
            </InfoTip>
          </Note>
        )}

        {plan?.kept.map((reason) => (
          <Note key={reason}>лишається: {reason}</Note>
        ))}

        <ErrorNote error={error} />

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            Скасувати
          </Button>
          <Button variant="destructive" disabled={busy || plan?.running} onClick={onConfirm}>
            {busy
              ? "видаляю…"
              : plan && plan.bytes > 0
                ? `Видалити все — ${fmt.megabytes(plan.bytes)}`
                : "Видалити"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Підсумок після видалення — показується, лише якщо є про що сказати. */
export function DeleteReport({ report, onClose }: { report: PurgeResult; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Видалено, але не все</DialogTitle>
          <DialogDescription>Прибрано {report.removed.length} шляхів.</DialogDescription>
        </DialogHeader>

        {report.failed.map((f) => (
          <Alert variant="destructive" key={f.path}>
            <AlertCircleIcon />
            <AlertDescription>
              {f.path}: {f.error}
            </AlertDescription>
          </Alert>
        ))}

        {report.notes.map((note) => (
          <Alert variant="warning" key={note}>
            <TriangleAlertIcon />
            <AlertDescription>{note}</AlertDescription>
          </Alert>
        ))}

        <DialogFooter>
          <Button onClick={onClose}>Зрозуміло</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
