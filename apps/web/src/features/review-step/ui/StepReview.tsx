import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { Note } from "@/shared/ui";
import { hasResult, isBlocked, isStartGate } from "@/entities/step";
import { AssetsReview } from "./AssetsReview";
import { StartBar } from "./StartBar";
import { MusicReview } from "./MusicReview";
import { PublishReview } from "./PublishReview";
import { RenderReview } from "./RenderReview";
import { ThumbReview } from "./ThumbReview";
import { ScenesReview } from "./ScenesReview";
import { ScriptReview } from "./ScriptReview";
import { StoryboardReview } from "./StoryboardReview";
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
   * Мініатюра живе поза чергою — і це головний виняток на цій сторінці.
   *
   * Ні промпт, ні своя картинка ні від чого в конвеєрі не залежать: і те, і те
   * буває готове ще до того, як почалась озвучка. Тому панель показується на
   * будь-якому стані кроку, навіть поки він у черзі: промпт вписують наперед,
   * а крок, дійшовши, бере те, що вже лежить, і йде далі. `awaiting_input` тут
   * означає не «дозволь почати», а «дай промпт» або «принеси картинку».
   *
   * Виняток із винятку один: поки працює САМ крок мініатюри, він пише в ті самі
   * файли, і ні завантаження, ні перезапуск у цю мить сервер не прийме.
   */
  if (step.key === "thumb" && step.status !== "running") {
    return <ThumbReview job={job} step={step} />;
  }

  // Дозвіл на запуск питається до роботи, тож жодна панель результату тут ще
  // не має що показати.
  if (isStartGate(step)) {
    return (
      <StartBar jobId={job.id} step={step} estimateSec={estimateSec} />
    );
  }

  // Новий дубль чанка — прогін того самого кроку: поки він іде, видно, чого чекати.
  const regen = job.state.voiceRegen ?? [];
  if (step.key === "voice" && regen.length > 0 && (step.status === "pending" || step.status === "running")) {
    return (
      <Note>
        {step.status === "running" ? "Новий дубль" : "Дубль у черзі"}: чанк {regen.map((id) => `#${id}`).join(", ")}
      </Note>
    );
  }

  if (step.key === "voice" && step.status === "running") {
    return <Note>Найдовший крок — близько 4 с генерації на секунду звуку</Note>;
  }

  if (step.key === "publish" && step.status === "running") {
    return <Note>Вивантажую на канал — прогрес у стрічці нижче</Note>;
  }

  /*
   * Картка публікації — так само, як і мініатюра: відкрита на будь-якому стані
   * кроку, крім `running`.
   *
   * Назва, опис, теги й година виходу ні від чого в конвеєрі не залежать, а
   * писати їх у ту мить, коли відео вже відрендерене й чекає, — це заповнювати
   * форму замість того, щоб дивитись на результат. Вивантаження від цього
   * ближчим не стає: воно й далі буває тільки на самому кроці й тільки з
   * готовим відео.
   */
  if (step.key === "publish" && step.status !== "running") {
    return <PublishReview job={job} step={step} />;
  }

  // Замовлена правка лежить у стані задачі, а не в артефактах кроку: поки її
  // вносять, показувати нема чого — крім неї самої, щоб було видно, чого чекати.
  if (step.key === "scenes" && job.state.scenesFix && !hasResult(step.status)) {
    return (
      <Note>
        {step.status === "running" ? "Вношу правку" : "Правка в черзі"}: {job.state.scenesFix}
        {job.state.scenesFixProfile && (
          <>
            {" "}
            <span className="font-mono text-xs">
              (на {job.state.scenesFixProfile.model}
              {job.state.scenesFixProfile.effort ? ` · ${job.state.scenesFixProfile.effort}` : ""})
            </span>
          </>
        )}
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

  // Сцени — теж. Зрив тут найчастіше означає ліміт моделі, і саме тоді потрібне
  // те, чого немає в шапці: подивитись на вже знятi кадри й вирішити, чи варто
  // взагалі доганяти композицію новими викликами.
  if (step.key === "scenes" && step.status === "failed") {
    return <ScenesReview job={job} step={step} />;
  }

  // Опис сцен не вийшов у моделі (найчастіше — ліміт): свій вставлений теж знімає зрив.
  if (step.key === "storyboard" && step.status === "failed") {
    return <StoryboardReview jobId={job.id} step={step} />;
  }

  if (!hasResult(step.status) && !isBlocked(step.status)) return null;

  switch (step.key) {
    case "script":
      return <ScriptReview jobId={job.id} step={step} />;
    case "voice":
      return (
        <VoiceReview
          jobId={job.id}
          step={step}
          jobBusy={job.status === "running" || job.status === "pending"}
          editedIds={Object.keys(job.state.voiceEdits ?? {}).map(Number)}
          markedIds={job.state.voiceMarked ?? []}
          scriptPath={job.state.scriptPath}
        />
      );
    case "storyboard":
      return <StoryboardReview jobId={job.id} step={step} />;
    case "music":
      return <MusicReview job={job} step={step} />;
    case "assets":
      return <AssetsReview jobId={job.id} step={step} />;
    case "scenes":
      return <ScenesReview job={job} step={step} />;
    case "render":
      return <RenderReview jobId={job.id} step={step} />;
    // Мініатюра сюди не доходить: її панель віддана вище, на будь-якому стані
    // кроку, крім `running`, — а `running` до цього місця не доживає.
    case "thumb":
      return null;
    // Публікація сюди не доходить: її панель віддана вище, на будь-якому стані
    // кроку, крім `running`, — а `running` до цього місця не доживає.
    case "publish":
      return null;
  }
}
