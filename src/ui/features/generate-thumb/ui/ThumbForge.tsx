import { useState } from "react";
import { cx, fmt, useNow } from "@/shared/lib";
import { Button, ErrorNote, Field, Note, Row, TextArea, TextInput } from "@/shared/ui";
import { useCancelThumbTest, useStartThumbTest, useThumbBench } from "@/entities/catalog";

/**
 * Пісочниця мініатюр.
 *
 * Робить те саме, що крок 7: Клод пише композицію Remotion, Remotion її
 * рендерить. Задачі під цим немає, тека своя — тож підбирати вигляд можна
 * скільки завгодно, нічого не зачепивши.
 *
 * Дві кнопки замість однієї — тому що коштують вони різне, і саме це
 * співвідношення варто мати перед очима: перерендерити кадри з новим
 * заголовком це секунди, перемалювати макет — виклик моделі на кілька хвилин.
 */
export function ThumbForge() {
  const [title, setTitle] = useState("Чому локальний TTS розсипається");
  const [subtitle, setSubtitle] = useState("");
  const [badge, setBadge] = useState("");
  const [notes, setNotes] = useState("");
  const [variants, setVariants] = useState(3);

  const { data: bench } = useThumbBench();
  const start = useStartThumbTest();
  const cancel = useCancelThumbTest();

  const running = bench?.running ?? false;
  const now = useNow(running);
  const drawn = bench?.drawn ?? false;
  const words = title.trim().split(/\s+/).filter(Boolean).length;

  const payload = {
    title,
    subtitle: subtitle.trim() || null,
    badge: badge.trim() || null,
    notes: notes.trim(),
    variants,
  };

  return (
    <>
      <Field
        label="Заголовок"
        hint={
          words > 5
            ? `${words} слів — кегль підбереться під кадр, але дрібним; у стрічці мініатюра завширшки 168 пікселів`
            : "3–5 слів: у стрічці мініатюра завширшки 168 пікселів"
        }
      >
        <TextInput value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
      </Field>

      <Row>
        <Field label="Підзаголовок" className="grow">
          <TextInput
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="необов'язково"
          />
        </Field>
        <Field label="Бейдж" className="grow">
          <TextInput value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="розбір" />
        </Field>
      </Row>

      <Field
        label="Побажання до макета"
        hint={drawn ? "піде в перемальовування" : "з чого почати"}
      >
        <TextArea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="великий кадр праворуч, заголовок у два рядки на плашці, менше неону"
        />
      </Field>

      <Field label="Скільки варіантів">
        <TextInput
          type="number"
          min={1}
          max={6}
          value={variants}
          onChange={(e) => setVariants(Number(e.target.value))}
        />
      </Field>

      <ErrorNote error={start.error ?? cancel.error} />
      {bench?.error && <ErrorNote error={new Error(bench.error)} />}

      {running ? (
        <Progress bench={bench!} now={now} busy={cancel.isPending} onCancel={() => cancel.mutate()} />
      ) : (
        <div className="row submit">
          <Button
            disabled={start.isPending || !drawn}
            title={drawn ? "лише кадри, без моделі" : "спершу треба намалювати композицію"}
            onClick={() => start.mutate({ ...payload, stage: "render" })}
          >
            Перерендерити
          </Button>
          <Button
            variant="ghost"
            disabled={start.isPending}
            title="виклик Клода на кілька хвилин"
            onClick={() => start.mutate({ ...payload, stage: "design" })}
          >
            {drawn ? "Перемалювати" : "Намалювати"}
          </Button>
        </div>
      )}

      {bench && bench.log.length > 0 && (
        <div className="forge-log">
          {bench.log.slice(-30).map((line, i) => (
            <div key={i} className={cx("log-line", line.level)}>
              <span className="log-meta">{fmt.time(line.ts)} </span>
              {line.message}
            </div>
          ))}
        </div>
      )}

      <Note>
        Композиція лягає в <code>my-video/src/_thumbtest/Thumb.tsx</code> — її видно в
        Remotion Studio й можна правити руками. Те, що вийшло тут, у справжній задачі
        вийде так само: код спільний.
      </Note>
    </>
  );
}

function Progress({
  bench,
  now,
  busy,
  onCancel,
}: {
  bench: NonNullable<ReturnType<typeof useThumbBench>["data"]>;
  now: number;
  busy: boolean;
  onCancel: () => void;
}) {
  const p = bench.progress;
  const share = p && p.total > 0 ? Math.min(1, p.done / p.total) : 0;
  const since = bench.startedAt ? now - bench.startedAt : 0;

  return (
    <div className="submit">
      <div className="forge-head">
        <b>{p?.message ?? "працюю"}</b>
        <span className="note">{fmt.stopwatch(since)}</span>
      </div>

      <div className="bar">
        <span className="bar-fill" style={{ width: `${Math.round(share * 100)}%` }} />
      </div>

      <Button variant="ghost" block className="submit" disabled={busy} onClick={onCancel}>
        Зупинити
      </Button>
    </div>
  );
}
