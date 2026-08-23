import { useState } from "react";
import type { Job, Step } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Button, ErrorNote, Field, Note, TextArea } from "@/shared/ui";
import { useFixScenes } from "@/entities/job";
import { artifactsOf, type ScenesArtifacts } from "../model/artifacts";

/**
 * Правка композиції словами.
 *
 * Кнопка «Переписати» в шапці кроку є й без цього, але вона про інше: вона
 * викидає годину роботи й дає нове відео, а не виправлене. Тут — те, заради
 * чого людина взагалі дивиться кадри: побачила одне місце, сказала про нього
 * своїми словами, решта лишилась як була.
 *
 * Таблетки актів не фільтр і не вибір — вони просто дописують номер із часом,
 * щоб «в акті такому-то» не доводилось згадувати, дивлячись на кадр.
 */
export function ScenesFix({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ScenesArtifacts>(step);
  const fix = useFixScenes(job.id);
  const [text, setText] = useState("");

  const acts = a.acts ?? [];
  const fixes = a.fixes ?? [];

  // Черга на сервері одна: поки задача в роботі, правку не приймуть — і кнопка
  // має гаснути одразу, а не після 409 у відповідь.
  const busy = fix.isPending || job.status === "running" || job.status === "pending";

  const mention = (label: string) =>
    setText((was) => (was.trim() ? `${was.trim()}\n${label}: ` : `${label}: `));

  return (
    <div className="continue">
      <Field label="Що виправити">
        <TextArea
          value={text}
          rows={3}
          maxLength={4000}
          disabled={busy}
          placeholder="в акті 3 підпис налазить на графік — підніми його вище"
          onChange={(e) => setText(e.target.value)}
        />
      </Field>

      {acts.length > 0 && (
        <div className="chips">
          {acts.map((act) => (
            <button
              key={act.act}
              className="chip"
              disabled={busy}
              title={`${fmt.clock(act.start)}–${fmt.clock(act.end)}`}
              onClick={() =>
                mention(`Акт ${act.act} (${fmt.clock(act.start)}–${fmt.clock(act.end)})`)
              }
            >
              Акт {act.act}
            </button>
          ))}
          <button className="chip" disabled={busy} onClick={() => mention("Кінцівка")}>
            Кінцівка
          </button>
        </div>
      )}

      <ErrorNote error={fix.error} />

      <div className="row">
        <Button
          disabled={busy || !text.trim()}
          title={busy ? "задача працює — дочекайтесь або зупиніть її" : undefined}
          onClick={() => fix.mutate({ notes: text }, { onSuccess: () => setText("") })}
        >
          Виправити
        </Button>
        <Note>
          Один виклик моделі: поправить лише назване, перевірить типи й перезніме кадри.
          Крок спиниться на них іще раз — буде видно, що вийшло.
        </Note>
      </div>

      {fixes.length > 0 && (
        <div className="fix-log">
          <span className="field-label">Уже виправлено</span>
          {fixes.map((done) => (
            <div key={done.at} className="fix-line">
              <span className="log-meta">{fmt.time(done.at)}</span>
              {done.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
