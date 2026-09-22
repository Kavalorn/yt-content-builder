import { useEffect, useMemo, useRef, useState } from "react";
import { MaximizeIcon, MinimizeIcon } from "lucide-react";
import { cn } from "@/shared/lib";
import { Button, Checkbox, Label, LogBox, LogLine, Note } from "@/shared/ui";
import { LiveIndicator, useLiveCall } from "@/entities/claude-call";
import { useSaveSettings, useSettings } from "@/entities/settings";
import { useJobLog } from "@/features/job-stream";

/**
 * Журнал кроків.
 *
 * Прокрутка тримається внизу, доки людина сама не відгорнула вгору: під час
 * годинного кроку рядки йдуть постійно, і смикати читача до кінця, коли він
 * щось розглядає, — найшвидший спосіб зробити журнал непридатним.
 *
 * Галочка стоїть тут, а не в налаштуваннях, хоч і зберігається на сервері:
 * вмикають її не заздалегідь, а в ту хвилину, коли крок затягнувся і хочеться
 * побачити, чим модель зайнята. Вона ж і фільтр — знята, вона ховає й ті
 * репліки, що вже лежать у стрічці з попереднього разу.
 *
 * Розгорнутий стан — місцевий: це не властивість задачі, а те, як людина
 * дивиться на неї просто зараз. Перемикання задачі його скидає, і це правильно.
 */
export function JobLog({ jobId }: { jobId: string }) {
  const all = useJobLog(jobId);
  /*
   * Той самий знімок, що й угорі картки.
   *
   * Дублювання тут навмисне: журнал розгортають на весь екран і читають саме
   * його, а плашка лишається вгорі сторінки — тобто там, куди в цей момент
   * ніхто не дивиться. Запит один на двох: ключ той самий, кеш спільний.
   */
  const { data: live } = useLiveCall(jobId);
  const { data: settings } = useSettings();
  const save = useSaveSettings();
  const [full, setFull] = useState(false);

  const talk = settings?.logTalk ?? false;
  const events = useMemo(() => (talk ? all : all.filter((e) => e.level !== "talk")), [all, talk]);

  const box = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  // Розгортання міняє висоту вікна журналу, тож низ доводиться ловити знову.
  useEffect(() => {
    const el = box.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [events, full]);

  useEffect(() => {
    if (!full) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    document.addEventListener("keydown", onKey);

    // Сторінка під журналом усе одно не видна, а коліщатко возило б її під ним.
    const kept = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = kept;
    };
  }, [full]);

  return (
    <div
      className={cn(
        "grid gap-2",
        full && "bg-background fixed inset-0 z-50 grid-rows-[auto_1fr] p-4 md:p-6",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Label asChild>
          <span>Журнал</span>
        </Label>

        {live && <LiveIndicator live={live} />}

        <label className="text-muted-foreground ml-auto flex items-center gap-2 text-xs">
          <Checkbox
            checked={talk}
            disabled={save.isPending || !settings}
            onCheckedChange={(next) => save.mutate({ logTalk: next === true })}
          />
          показувати, що модель каже по ходу
        </label>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setFull((on) => !on)}
          title={full ? "згорнути — або Esc" : "на весь екран"}
          aria-label={full ? "згорнути журнал" : "журнал на весь екран"}
        >
          {full ? <MinimizeIcon /> : <MaximizeIcon />}
        </Button>
      </div>

      <LogBox
        className={cn(full ? "h-full" : "max-h-72")}
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
      >
        {events.length === 0 && <Note>журнал порожній</Note>}
        {events.map((event) => (
          <LogLine
            key={event.id}
            level={event.level}
            ts={event.ts}
            prefix={event.step_key ? `[${event.step_key}]` : undefined}
          >
            {event.message}
          </LogLine>
        ))}
      </LogBox>
    </div>
  );
}
