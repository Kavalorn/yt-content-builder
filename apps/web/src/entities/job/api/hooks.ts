import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { qk } from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";
import type { JobDetail, StepKey, StepMode } from "@/shared/api";
import {
  jobApi,
  type AbInput,
  type ApproveInput,
  type CreateJobInput,
  type NoteInput,
  type PublishInput,
  type ScenesFixInput,
  type LogoReplacement,
  type ThumbInput,
} from "./endpoints";

/**
 * Задачі як серверний стан.
 *
 * Опитування тут майже нема: детальна картка приходить із SSE — потік сам
 * інвалідує кеш, коли на сервері щось змінилось. Періодично оновлюється лише
 * список: нову задачу могли створити в сусідній вкладці, а події поточної
 * задачі про неї не скажуть.
 */

export const useHealth = () =>
  useQuery({ queryKey: qk.health, queryFn: jobApi.health, staleTime: 60_000 });

/**
 * Задачі обраного каналу.
 *
 * Канал — у ключі кешу: перемкнувшись, список не показує секунду відео
 * попереднього каналу, а на вже відвіданий канал повертається одразу з кешу.
 * Поки невідомо, котрий канал обраний, список не питається зовсім.
 */
export function useJobs() {
  const { active, ready } = useActiveChannel();
  return useQuery({
    queryKey: qk.jobsOf(active),
    queryFn: () => jobApi.list(active),
    enabled: ready,
    refetchInterval: 5000,
  });
}

export const useJob = (id: string | null) =>
  useQuery({
    queryKey: qk.jobDetail(id ?? ""),
    queryFn: () => jobApi.detail(id!),
    enabled: id !== null,
    staleTime: Infinity,
  });

/** Відповідь мутації — уже свіжа картка, тож кладемо її в кеш без зайвого запиту. */
function absorb(client: QueryClient, detail: JobDetail) {
  client.setQueryData(qk.jobDetail(detail.job.id), detail);
  void client.invalidateQueries({ queryKey: qk.jobs });
  return detail;
}

export function useCreateJob() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateJobInput) => jobApi.create(input),
    onSuccess: (detail) => {
      absorb(client, detail);
      // У каналу стало на одне відео більше — це число стоїть у перемикачі.
      void client.invalidateQueries({ queryKey: qk.youtube, exact: true });
    },
  });
}

export function useApproveStep(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ApproveInput) => jobApi.approve(jobId, input),
    onSuccess: (detail) => absorb(client, detail),
  });
}

export function useThumb(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ThumbInput) => jobApi.thumb(jobId, input),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Правка композиції словами.
 *
 * Повертає задачу в чергу з цього ж кроку — тож відповідь уже містить крок у
 * стані «у черзі», і кнопка гасне сама, без окремого прапорця.
 */
export function useFixScenes(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ScenesFixInput) => jobApi.fixScenes(jobId, input),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Прийняти композицію як є.
 *
 * Відповідь уже містить крок у стані «у черзі», тож кнопка гасне сама — як і в
 * правки, і з тієї ж причини: черга на сервері одна.
 */
export function useAcceptScenes(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => jobApi.acceptScenes(jobId),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * «Виправити» на збої кроку сцен: сервер бере помилку з журналу кроку й
 * ставить крок у чергу з лагодженням. Відповідь уже з кроком «у черзі».
 */
export function useRepairScenes(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => jobApi.repairScenes(jobId),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/** Картка відео: збереження, підказки від моделі й сама публікація. */
export function usePublish(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: PublishInput) => jobApi.publish(jobId, input),
    onSuccess: (detail, input) => {
      absorb(client, detail);
      // Відео перейшло на інший канал — лічильники в перемикачі теж змінились.
      if (input.action === "channel") void client.invalidateQueries({ queryKey: qk.youtube, exact: true });
    },
  });
}

/**
 * A/B-тест викладеного відео: «запущено», «уже скінчився», «скинути».
 *
 * Разом із карткою освіжається й історія тестів: підсумок, записаний тут,
 * має з'явитись і там, не чекаючи перезавантаження сторінки.
 */
export function useAbTest(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: AbInput) => jobApi.ab(jobId, input),
    onSuccess: (detail) => {
      absorb(client, detail);
      void client.invalidateQueries({ queryKey: qk.abTests });
    },
  });
}

/** Своя мініатюра: файл із комп'ютера замість намальованої. */
export function useUploadThumb(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => jobApi.uploadThumb(jobId, file),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/** Своя картинка для кадру: модель отримає її референсом. */
export function useUploadThumbImage(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => jobApi.uploadThumbImage(jobId, file),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/** Свій знак бренду: файл ляже в бібліотеку, тож і її список уже інший. */
export function useReplaceLogo(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: LogoReplacement) => jobApi.replaceLogo(jobId, input),
    onSuccess: (detail) => {
      absorb(client, detail);
      void client.invalidateQueries({ queryKey: qk.assetSets });
    },
  });
}

/** Своя картинка як варіант B чи C для A/B-тесту. */
export function useUploadThumbVariant(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => jobApi.uploadThumbVariant(jobId, file),
    onSuccess: (detail) => absorb(client, detail),
  });
}

export function useRetryStep(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (step: StepKey) => jobApi.retry(jobId, step),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Чанки озвучки. Файли на диску міняє лише прогін кроку, тож список сталий,
 * доки не почався наступний: `version` — `started_at` кроку.
 */
export const useVoiceChunks = (jobId: string, version: number | null) =>
  useQuery({
    queryKey: qk.jobVoiceChunks(jobId, version),
    queryFn: () => jobApi.voiceChunks(jobId),
    staleTime: Infinity,
  });

/** Новий дубль чанка (чи кілька): відповідь уже містить крок «у черзі», і кнопки гаснуть самі. */
export function useRegenChunk(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ chunk, takes }: { chunk: number; takes: number }) => jobApi.regenChunk(jobId, chunk, takes),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Змінені й відмічені фрагменти новими дублями: відповідь уже з кроком «у
 * черзі», кнопки гаснуть самі. Що саме переозвучувати, сервер бере зі стану задачі.
 */
export function useRegenMarked(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (takes: number) => jobApi.regenMarked(jobId, takes),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/** Обрати дубль чанка: крок стає в чергу на перескладання — без генерації. */
export function useChooseTake(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ chunk, take }: { chunk: number; take: number }) => jobApi.chooseTake(jobId, chunk, take),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Галочки на фрагментах — у стан задачі, щоб пережили перезавантаження. Поки
 * запит іде, картка показує `variables`: галочка ставиться одразу, а не після відповіді.
 */
export function useMarkChunks(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (chunks: number[]) => jobApi.markChunks(jobId, chunks),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Новий текст фрагмента озвучки. Він лягає в сценарій, тож перечитуються і
 * список фрагментів (позначка «змінено»), і файл сценарію — його показує крок
 * «Сценарій», а кешується той назавжди.
 */
export function useEditChunk(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ chunk, text }: { chunk: number; text: string; scriptPath?: string }) =>
      jobApi.editChunk(jobId, chunk, text),
    onSuccess: async (detail, { scriptPath }) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["job", jobId, "voice-chunks"] }),
        scriptPath ? client.invalidateQueries({ queryKey: ["file", scriptPath] }) : null,
      ]);
      return absorb(client, detail);
    },
  });
}

/** Уся озвучка новими дублями: відповідь уже з кроком «у черзі», кнопки гаснуть самі. */
export function useRegenVoice(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => jobApi.regenVoice(jobId),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Зберегти сценарій, виправлений у картці кроку.
 *
 * Файл сценарію кешується назавжди (`useFileText`), тож новий текст кладемо в
 * кеш одразу: інакше після збереження картка показувала б старий.
 */
export function useEditScript(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ text }: { text: string; path: string }) => jobApi.editScript(jobId, text),
    onSuccess: (detail, { text, path }) => {
      client.setQueryData(["file", path], `${text.replace(/\r\n?/g, "\n").trim()}\n`);
      return absorb(client, detail);
    },
  });
}

/** Файл опису сцен перечитується за будь-яким ключем: картка тримає його під `finished_at` кроку. */
export function useEditSceneNotes(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ text }: { text: string; path?: string }) => jobApi.editSceneNotes(jobId, text),
    onSuccess: (detail, { path }) => {
      if (path) void client.invalidateQueries({ queryKey: ["file", path] });
      return absorb(client, detail);
    },
  });
}

/**
 * Оцінка сценарію моделлю. Виклик іде хвилини, і відповідь приходить, коли
 * оцінка вже лежить в артефактах кроку.
 */
export function useReviewScript(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => jobApi.reviewScript(jobId),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Переписати сценарій за оцінкою. Новий текст пише модель на сервері, тож у
 * кеш його не покласти: файли (`paths` — сценарій і копія до правки)
 * перечитуються.
 */
export function useFixScript(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ issues }: { issues: number[]; paths: string[] }) => jobApi.fixScript(jobId, issues),
    onSuccess: async (detail, { paths }) => {
      await Promise.all(paths.map((path) => client.invalidateQueries({ queryKey: ["file", path] })));
      return absorb(client, detail);
    },
  });
}

/**
 * Обірвати крок, що працює.
 *
 * Відповідь ще застає крок у `running` — вбити дерево процесів миттєво не
 * виходить, і сервер навмисно не малює «зупинено» наперед. Актуальний стан
 * прийде стрічкою подій, коли обрив справді долетить до кроку.
 */
export function useStopStep(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (step: StepKey) => jobApi.stopStep(jobId, step),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Продовжити з обірваного кроку.
 *
 * Не те саме, що `useRetryStep`: там крок і все за ним скидається й робиться
 * наново, тут — задача просто вертається в чергу, а зроблене лишається на диску.
 */
export function useResumeStep(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (step: StepKey) => jobApi.resumeStep(jobId, step),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Замітки до задачі.
 *
 * Відповідь маршруту — уся картка задачі, тож список оновлюється тим самим
 * механізмом, що й решта екрана; окремого запиту за замітками немає.
 */
export function useAddNote(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NoteInput) => jobApi.addNote(jobId, input),
    onSuccess: (detail) => absorb(client, detail),
  });
}

export function useDeleteNote(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string) => jobApi.deleteNote(jobId, noteId),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/**
 * Продовжити зупинену задачу.
 *
 * Пара до `useCancelJob`: та спиняє прогін, ця повертає його в чергу з того
 * самого місця. Нічого не скидає — зроблене на диску лишається зробленим.
 */
export function useResumeJob(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => jobApi.resume(jobId),
    onSuccess: (detail) => absorb(client, detail),
  });
}

export function useCancelJob(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => jobApi.cancel(jobId),
    onSuccess: (detail) => absorb(client, detail),
  });
}

/** Що саме зникне з диска — питається перед видаленням, а не після. */
export const usePurgePlan = (jobId: string) =>
  useQuery({
    queryKey: qk.jobPurge(jobId),
    queryFn: () => jobApi.purgePlan(jobId),
    // План рахується обходом диска й застаріває від будь-якого кроку, тож
    // жодного кешу: питання ставиться рідко, а відповідь має бути свіжою.
    staleTime: 0,
    gcTime: 0,
  });

export function useDeleteJob() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, purge }: { jobId: string; purge: boolean }) =>
      jobApi.remove(jobId, purge),
    onSuccess: (_res, { jobId }) => {
      client.removeQueries({ queryKey: qk.job(jobId) });
      void client.invalidateQueries({ queryKey: qk.jobs });
    },
  });
}

export function useSetStepMode(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ step, mode }: { step: StepKey; mode: StepMode }) =>
      jobApi.setStepMode(jobId, step, mode),
    onSuccess: (detail) => absorb(client, detail),
  });
}
