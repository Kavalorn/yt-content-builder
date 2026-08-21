import { useState } from "react";
import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cx } from "@/shared/lib";
import { Button, ErrorNote, Field, Note, TextArea, TextInput } from "@/shared/ui";
import { useThumb, useUploadThumb } from "@/entities/job";
import { artifactsOf, type ThumbArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Мініатюра: заголовок і варіанти макета на вибір — або своя картинка.
 *
 * Намальована композиція не єдиний вхід: готовий файл із комп'ютера дає той
 * самий `thumb.png` у тій самій теці, і решта пайплайну про різницю не знає.
 *
 * Дві кнопки розділені навмисно, бо коштують вони по-різному. «Перезібрати» —
 * це кадри Remotion із наявної композиції, секунди; «перемалювати» — виклик
 * Клода на кілька хвилин. Якби кнопка була одна, кожна правка коми в заголовку
 * коштувала б як нова робота.
 */
export function ThumbReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ThumbArtifacts>(step);
  const thumb = useThumb(job.id);
  const upload = useUploadThumb(job.id);

  const [title, setTitle] = useState(a.title ?? job.title);
  const [notes, setNotes] = useState("");
  const candidates = a.candidates ?? [];
  const pick = a.pick ?? 0;
  const dirty = title.trim() !== (a.title ?? job.title).trim();

  return (
    <div className="continue">
      <Field
        label="Заголовок на мініатюрі"
        hint={
          title.trim().split(/\s+/).filter(Boolean).length > 5
            ? "довше за п'ять слів — кегль підбереться, але дрібним"
            : undefined
        }
      >
        <TextInput
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && dirty) thumb.mutate({ title, action: "recompose" });
          }}
        />
      </Field>

      {(a.suggestions?.length ?? 0) > 0 && (
        <div className="chips">
          {a.suggestions!.map((s) => (
            <button key={s} className={cx("chip", title === s && "on")} onClick={() => setTitle(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <Field label="Побажання до макета" hint="піде в перемальовування">
        <TextArea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="кадр із відео на весь правий бік, заголовок у два рядки на плашці"
        />
      </Field>

      {a.custom && a.path && (
        <div className="candidate custom">
          <img src={`${fileUrl(a.path)}&v=${step.finished_at ?? 0}`} alt="своя мініатюра" />
          <div className="candidate-foot">
            <span className="note">своя картинка — намальовані варіанти нижче не діють</span>
          </div>
        </div>
      )}

      {candidates.length > 0 && (
        <div className="thumbs">
          {candidates.map((src, i) => (
            <button
              key={src}
              className={cx("thumb-shot", i === pick && "picked")}
              title={i === pick ? "обрано" : "зробити обраним"}
              disabled={thumb.isPending}
              onClick={() => thumb.mutate({ pick: i })}
            >
              <img src={fileUrl(src)} alt={`варіант ${i + 1}`} />
            </button>
          ))}
        </div>
      )}

      <div className="row">
        <Button
          disabled={thumb.isPending}
          onClick={() => thumb.mutate({ title, action: "recompose" })}
        >
          Перезібрати
        </Button>
        <Button
          variant="ghost"
          disabled={thumb.isPending}
          title="виклик Клода на кілька хвилин"
          onClick={() => thumb.mutate({ title, notes, action: "redraw" })}
        >
          Перемалювати
        </Button>
        <Button
          variant="quiet"
          disabled={thumb.isPending}
          onClick={() => thumb.mutate({ action: "suggest" })}
        >
          Заголовки від моделі
        </Button>
      </div>

      <label className={cx("upload", upload.isPending && "busy")}>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={upload.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload.mutate(file, { onSuccess: () => (e.target.value = "") });
          }}
        />
        {upload.isPending ? "завантажую…" : "Вставити свою картинку"}
        <span className="note">png, jpg або webp — впишеться в 1280×720</span>
      </label>

      <ErrorNote error={upload.error} />

      {dirty && <Note>Заголовок змінено — натисніть «Перезібрати», щоб побачити його на кадрі.</Note>}
      {a.component && (
        <Note>
          Композиція: <code>{a.component}</code> — її видно в Remotion Studio й можна
          правити руками.
        </Note>
      )}
      {a.jpg && (
        <Note>
          Для завантаження: <code>{a.jpg}</code> — PNG 1280×720 із фотофоном не влазить у
          дозволені YouTube два мегабайти, тому поруч лежить jpeg.
        </Note>
      )}

      <ErrorNote error={thumb.error} />
      <ContinueBar jobId={job.id} step={step} />
    </div>
  );
}
