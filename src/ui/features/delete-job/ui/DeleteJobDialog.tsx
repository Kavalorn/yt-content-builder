import type { Job, PurgeResult } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Alert, Button, ErrorNote, Modal, Note } from "@/shared/ui";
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
    <Modal title="Ви впевнені?" onClose={busy ? () => {} : onClose}>
      <Note>
        Задача <b>«{job.title}»</b> буде видалена разом з усім, що вона лишила на диску.
        Це не скасовується.
      </Note>

      {isPending && <Note>рахую, що саме зникне…</Note>}

      {plan?.running && (
        <Alert tone="warn">
          Задача зараз працює. Спершу зупиніть її — інакше крок писатиме у теки, які ми
          в цю мить видаляємо.
        </Alert>
      )}

      {plan && plan.targets.length > 0 && (
        <ul className="purge-list">
          {plan.targets.map((target) => (
            <li key={target.path}>
              <span className="purge-label">{target.label}</span>
              <span className="purge-path" title={target.path}>
                {target.path}
              </span>
              <span className="purge-size">
                {target.bytes > 0 ? fmt.megabytes(target.bytes) : "—"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {plan && plan.targets.length === 0 && !isPending && (
        <Note>На диску від цієї задачі нічого не лишилось — піде тільки запис.</Note>
      )}

      {plan && plan.edits.length > 0 && (
        <Note>
          Плюс правки: {plan.edits.map((e) => e.label).join(", ")}. Композицію треба зняти
          з <code>Root.tsx</code> обов'язково — інакше зникла тека погасить усі відео
          проєкту, не тільки це.
        </Note>
      )}

      {plan?.kept.map((reason) => (
        <Note key={reason}>лишається: {reason}</Note>
      ))}

      <ErrorNote error={error} />

      <div className="row modal-actions">
        <Button variant="ghost" disabled={busy} onClick={onClose}>
          Скасувати
        </Button>
        <Button className="btn-danger" disabled={busy || plan?.running} onClick={onConfirm}>
          {busy
            ? "видаляю…"
            : plan && plan.bytes > 0
              ? `Видалити все — ${fmt.megabytes(plan.bytes)}`
              : "Видалити"}
        </Button>
      </div>
    </Modal>
  );
}

/** Підсумок після видалення — показується, лише якщо є про що сказати. */
export function DeleteReport({ report, onClose }: { report: PurgeResult; onClose: () => void }) {
  return (
    <Modal title="Видалено, але не все" onClose={onClose}>
      <Note>Прибрано {report.removed.length} шляхів.</Note>

      {report.failed.map((f) => (
        <Alert key={f.path}>
          {f.path}: {f.error}
        </Alert>
      ))}

      {report.notes.map((note) => (
        <Alert tone="warn" key={note}>
          {note}
        </Alert>
      ))}

      <div className="row modal-actions">
        <Button onClick={onClose}>Зрозуміло</Button>
      </div>
    </Modal>
  );
}
