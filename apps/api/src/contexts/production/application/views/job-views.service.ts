import { Injectable } from "@nestjs/common";
import type { StepKey } from "../../../../platform/config";
import { fileTime } from "../../../../platform/files";
import { AbTestService, CardRules, CardService, ChannelCatalog } from "../../../publishing/public-api";
import type { Job, JobState, JobStep } from "../../domain/job";
import { References } from "../../domain/refs";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobNoteRepository } from "../../infrastructure/persistence/job-note.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { EstimateService } from "../estimate.service";
import { JobQueue } from "../queue/job-queue.service";

type Artifacts = Record<string, unknown>;

/**
 * Задача очима інтерфейсу: картка з кроками й рядок списку. Форма відповідей —
 * договір з інтерфейсом, тож поля тут не «покращуються».
 */
@Injectable()
export class JobViews {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly notes: JobNoteRepository,
    private readonly estimates: EstimateService,
    private readonly queue: JobQueue,
    private readonly channels: ChannelCatalog,
    private readonly cards: CardService,
    private readonly abTests: AbTestService,
  ) {}

  payload(id: string) {
    const job = this.jobs.get(id);
    if (!job) return null;
    const steps = this.steps.list(id);
    const state = this.jobs.state(id);
    // Ручний сценарій і звіт дослідження не віддаються: десятки кілобайт у кожній
    // відповіді, а показується файл із диска — те, що з ними зробив крок сценарію.
    const { script_text: _text, research_doc_name: _doc, research_doc_text: _docText, ...card } = job;

    return {
      job: { ...card, state, refs: References.fromJson(job.refs_json) },
      steps: steps.map((s) => ({ ...s, artifacts: this.artifactsOf(job, state, s) })),
      // Пройдене не входить у «лишилось».
      estimate: this.estimates.forJob(job, state, JobViews.done(steps)),
      notes: this.notes.list(id),
      queue: this.queue.slotOf(id),
    };
  }

  /** Прогноз — лише для живих задач: кожен виклик обходить усі минулі прогони. */
  summary(job: Job) {
    const state = JSON.parse(job.state_json) as JobState;
    const steps = this.steps.list(job.id);
    const live =
      job.status === "scheduled" || job.status === "pending" || job.status === "running" || job.status === "waiting";

    return {
      id: job.id,
      title: job.title,
      status: job.status,
      target_sec: job.target_sec,
      cost_usd: job.cost_usd,
      created_at: job.created_at,
      error: job.error,
      durationSec: state.voiceSec ?? null,
      thumb: state.thumbJpg ?? state.thumbPath ?? state.thumbCandidates?.[state.thumbPick ?? 0] ?? null,
      // Ключ кешу: шлях до мініатюри сталий, а файл за ним перемальовується.
      thumbAt: steps.find((s) => s.key === "thumb")?.finished_at ?? job.updated_at,
      leftSec: live ? this.estimates.forJob(job, state, JobViews.done(steps)).leftSec : null,
      startAt: job.status === "scheduled" ? (state.startAt ?? null) : null,
      publish: {
        videoId: state.publishVideoId ?? null,
        url: state.publishUrl ?? null,
        privacy: state.publishStatus ?? null,
        publishedAt: state.publishedAt ?? null,
        scheduledAt: state.publishAt ?? null,
        thumbOk: state.publishThumbOk ?? false,
      },
      steps: steps.map((s) => ({ key: s.key, status: s.status, mode: s.mode, error: s.error })),
      queue: this.queue.slotOf(job.id),
    };
  }

  static done(steps: JobStep[]): Set<StepKey> {
    return new Set(steps.filter((s) => s.status === "done" || s.status === "skipped").map((s) => s.key));
  }

  private artifactsOf(job: Job, state: JobState, step: JobStep): Artifacts {
    const artifacts = JSON.parse(step.artifacts_json) as Artifacts;
    if (step.key === "publish") return this.publishPreview(job, state, artifacts);
    // Шлях `thumb.png` сталий, а файл за ним переписують — час зміни і є версією.
    if (step.key === "thumb") return { ...artifacts, at: state.thumbPath ? fileTime(state.thumbPath) : 0 };
    return artifacts;
  }

  /**
   * Картка публікації складається наново, доки відео не поїхало: панель
   * відкрита наперед, а канал чи його пошта могли змінитись. Канал і A/B-тест —
   * завжди свіжі.
   */
  private publishPreview(job: Job, state: JobState, artifacts: Artifacts): Artifacts {
    const chaptersReady = Boolean(state.timelineCsv || state.acts?.length);
    const channel = this.channels.channelOf(job.channel_id);
    const live = { channel, connected: channel?.state === "ok" };

    if (artifacts.card && state.publishVideoId) {
      return { ...artifacts, ...live, chaptersReady, abTest: this.abTests.of(state.publishVideoId) };
    }

    const card = this.cards.of(job, state);
    // Мініатюра — зі стану: після проходу кроку її могли поміняти.
    const jpg = state.thumbJpg ?? state.thumbPath ?? null;
    const at = jpg ? fileTime(jpg) : 0;
    return {
      ...artifacts,
      ...live,
      card,
      thumb: { path: state.thumbPath ?? null, jpg, ready: at > 0, at },
      titleIdeas: state.publishTitleIdeas ?? [],
      hookIdeas: state.publishHookIdeas ?? [],
      testThumbs: state.thumbTest ?? [],
      problems: CardRules.problems(card),
      chaptersReady,
    };
  }
}
