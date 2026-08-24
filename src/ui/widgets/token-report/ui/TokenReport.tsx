import type { Job } from "@/shared/api";
import { Button, CopyChip, Note } from "@/shared/ui";
import { CallsTable, useCalls } from "@/entities/claude-call";
import { SessionReader, useInspectedSession } from "@/features/inspect-session";
import { useTokenReport } from "../model/store";

/**
 * Сесії відео і те, у скільки вони обійшлись.
 *
 * Сесій рівно дві на відео — сценарій і сцени, — і спільного контексту в них
 * немає: сторінки, які читав сценарій, авторові сцен не потрібні, а в одній
 * стрічці їхали б у префіксі кожного ходу.
 */
export function TokenReport({ job }: { job: Job }) {
  const open = useTokenReport((s) => s.open);
  const toggle = useTokenReport((s) => s.toggle);
  const inspected = useInspectedSession((s) => s.sessionId);
  const inspect = useInspectedSession((s) => s.toggle);
  const { data: calls } = useCalls(job.id, open);

  const sessions = [
    { label: "сценарій", id: job.script_session_id },
    { label: "сцени", id: job.scenes_session_id },
  ].filter((s): s is { label: string; id: string } => Boolean(s.id));

  if (sessions.length === 0 && !open) return null;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {sessions.map((s) => (
          <CopyChip key={s.label} label={s.label} value={s.id} />
        ))}
        <Button variant="ghost" size="sm" onClick={toggle}>
          {open ? "сховати витрати" : "куди пішли токени"}
        </Button>
      </div>

      {open && (
        <>
          {!calls && <Note>рахую…</Note>}
          {calls?.length === 0 && <Note>жодного звернення до Claude ще не було</Note>}
          {calls && calls.length > 0 && <CallsTable calls={calls} />}

          <div className="flex flex-wrap items-center gap-2">
            {sessions.map((s) => (
              <Button key={s.label} variant="outline" size="sm" onClick={() => inspect(s.id)}>
                {inspected === s.id ? `сховати стрічку «${s.label}»` : `переглянути «${s.label}»`}
              </Button>
            ))}
          </div>

          <SessionReader />
        </>
      )}
    </div>
  );
}
