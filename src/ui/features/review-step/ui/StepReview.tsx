import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { Note } from "@/shared/ui";
import { hasResult, isBlocked, isStartGate } from "@/entities/step";
import { artifactsOf, type AssetsArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { StartBar } from "./StartBar";
import { MusicReview } from "./MusicReview";
import { PublishReview } from "./PublishReview";
import { RenderReview } from "./RenderReview";
import { ThumbReview } from "./ThumbReview";
import { ScenesReview } from "./ScenesReview";
import { ScriptReview } from "./ScriptReview";
import { VoiceReview } from "./VoiceReview";

/**
 * Панель під кроком: артефакти, а на паузі — те, чим її знімають.
 *
 * Пауз дві за змістом. `waiting` — крок відпрацював і показує результат перед
 * тим, як пустити пайплайн далі. `awaiting_input` — крок ще нічого не робив,
 * бо без відповіді людини не має що робити; зараз це тільки вибір треку.
 */
export function StepReview({
  job,
  step,
  estimateSec,
}: {
  job: Job;
  step: Step;
  estimateSec?: number | null;
}) {
  /*
   * Ручна мініатюра живе поза чергою — і це головний виняток на цій сторінці.
   *
   * Воріт запуску в неї немає: там немає ні виклику, ні відеокарти, а
   * `awaiting_input` означає не «дозволь почати», а «принеси картинку». Але й
   * чекати свого місця в прогоні картинці нема за чим — вона ні від чого в
   * конвеєрі не залежить і буває готова ще до того, як почалась озвучка. Тому
   * панель показується на будь-якому стані кроку, навіть поки він у черзі:
   * файл кладуть наперед, а крок, дійшовши, бере те, що вже лежить, і йде далі.
   *
   * Виняток із винятку один: поки працює САМ крок мініатюри, він пише в ті самі
   * файли, і завантаження в цю мить сервер не прийме.
   */
  if (step.key === "thumb" && job.thumb_mode === "manual" && step.status !== "running") {
    return <ThumbReview job={job} step={step} />;
  }

  // Дозвіл на запуск питається до роботи, тож жодна панель результату тут ще
  // не має що показати.
  if (isStartGate(step)) {
    return (
      <StartBar
        jobId={job.id}
        step={step}
        estimateSec={estimateSec}
        note={
          step.key === "thumb"
            ? "Клод на лімітах? Перемкніть крок у «вручну» вгорі — тоді мініатюру можна " +
              "просто завантажити файлом, без моделі."
            : undefined
        }
      />
    );
  }

  if (step.key === "voice" && step.status === "running") {
    return <Note>Це найдовший крок: близько чотирьох секунд генерації на кожну секунду звуку.</Note>;
  }

  if (step.key === "publish" && step.status === "running") {
    return <Note>Вивантажую на канал — скільки мегабайтів пішло, видно в стрічці нижче.</Note>;
  }

  // Замовлена правка лежить у стані задачі, а не в артефактах кроку: поки її
  // вносять, показувати нема чого — крім неї самої, щоб було видно, чого чекати.
  if (step.key === "scenes" && job.state.scenesFix && !hasResult(step.status)) {
    return (
      <Note>
        {step.status === "running" ? "Вношу правку" : "Правка в черзі"}: {job.state.scenesFix}
        {job.state.scenesFixShot && (
          <>
            {" "}
            <a
              className="text-primary hover:underline"
              href={fileUrl(job.state.scenesFixShot)}
              target="_blank"
              rel="noreferrer"
            >
              (зі знімком)
            </a>
          </>
        )}
      </Note>
    );
  }

  // Публікація показує панель і після зриву: там видно, що саме не поїхало, і
  // звідти ж можна повернутись до перевірки. Решта кроків обходиться кнопкою
  // «перезапустити» в шапці.
  if (step.key === "publish" && step.status === "failed") {
    return <PublishReview job={job} step={step} />;
  }

  /*
   * Мініатюра — теж: саме сюди приводить вичерпаний ліміт моделі, і саме тут з
   * нього є вихід. Ховати панель за «перезапустити» означало б пропонувати
   * єдиний спосіб, який щойно не спрацював.
   */
  if (step.key === "thumb" && step.status === "failed") {
    return <ThumbReview job={job} step={step} />;
  }

  if (!hasResult(step.status) && !isBlocked(step.status)) return null;

  switch (step.key) {
    case "script":
      return <ScriptReview jobId={job.id} step={step} />;
    case "voice":
      return <VoiceReview jobId={job.id} step={step} />;
    case "music":
      return <MusicReview job={job} step={step} />;
    case "assets": {
      const a = artifactsOf<AssetsArtifacts>(step);
      return (
        <ContinueBar
          jobId={job.id}
          step={step}
          note={[a.voiceStatic, a.bedStatic].filter(Boolean).join(" · ")}
        />
      );
    }
    case "scenes":
      return <ScenesReview job={job} step={step} />;
    case "render":
      return <RenderReview jobId={job.id} step={step} />;
    case "thumb":
      return <ThumbReview job={job} step={step} />;
    case "publish":
      return <PublishReview job={job} step={step} />;
  }
}
