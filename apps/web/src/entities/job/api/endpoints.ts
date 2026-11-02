import type { ProviderId } from "@/shared/api";
import { http } from "@/shared/api";
import type {
  Health,
  Privacy,
  JobDetail,
  JobSummary,
  MusicMode,
  PurgePlan,
  PurgeResult,
  ResearchDoc,
  ScriptMode,
  StepKey,
  StepMode,
  ThumbImage,
  ThumbMode,
  VoiceChunk,
} from "@/shared/api";

export type CreateJobInput = {
  title: string;
  description: string;
  /** Джерела для сценарію: рядки з формою «посилання [що звідти взяти]». */
  refs?: string[];
  /** `manual` — текст уже написаний, і тоді `scriptText` обов'язковий. */
  scriptMode?: ScriptMode;
  scriptText?: string;
  /** Звіт дослідження: сценарій пишеться на його фактах. У ручному режимі — `null`. */
  researchDoc?: ResearchDoc | null;
  /** `manual` — мініатюру принесе людина файлом, і крок не кличе модель. */
  thumbMode?: ThumbMode;
  /** `manual` — опис сцен вставить людина: крок «Сценарій сцен» чекатиме тексту. */
  storyboardMode?: "model" | "manual";
  /** Шаблон мініатюри: не передано — типовий, `null` — без свого, крок візьме типовий. */
  thumbTemplate?: string | null;
  targetSec: number;
  voice: string;
  musicMode: MusicMode;
  modes: Record<StepKey, StepMode>;
  profiles?: Record<string, { provider?: ProviderId; model: string; effort: string | null }>;
  /** Людина бачила ціну платної моделі й погодилась. */
  confirmPaid?: boolean;
  /**
   * Для якого каналу відео. Форма передає той, що бачила: між відкриттям форми
   * й кнопкою людина могла перемкнутись у сусідній вкладці.
   */
  channel?: string | null;
  /** Мілісекунди Unix: стати в чергу не одразу, а тоді. Без нього — одразу. */
  startAt?: number;
};

export type ApproveInput = {
  step: StepKey;
  musicTrack?: string;
  musicMode?: MusicMode;
  musicDurationSec?: number;
};

/** Правка мініатюри: дешеві дії — на місці, дорогі — через чергу. */
export type ThumbInput = {
  /** Скільки кадрів домалювати наступним прогоном. */
  count?: number;
  pick?: number;
  /** Кадри серії для A/B-тесту поруч з обраним — B і C, шляхами. */
  test?: string[];
  /** Перемикання «малює модель» ↔ «своя картинка». Без нього режим не змінюється. */
  mode?: ThumbMode;
  /** Шаблон мініатюри (id); `null` — без свого, крок візьме типовий. */
  template?: string | null;
  /** Свій рядок напису; `null` — напис складає модель за шаблоном. */
  top?: string | null;
  bottom?: string | null;
  /** Дописка в кінець промпту; порожньо — прибрати. */
  extra?: string;
  /** Свої картинки: примітки, порядок, прибрати. Нові — `uploadThumbImage`. */
  images?: ThumbImage[];
  action?: "save" | "generate" | "clear";
};

/**
 * A/B-тест викладеного відео. Сам тест іде в Studio; тут — позначка
 * «запущено», підсумок просто зараз, скидання того й іншого і правка набору:
 * його все одно переносять у Studio руками.
 */
export type AbInput =
  | { action: "launch" | "settle" | "reset" }
  /** По одній назві на мініатюру, A перша; порожня у B чи C — «як у A». */
  | { action: "retitle"; titles: string[] }
  /** Два варіанти (0 — A) міняються місцями цілими — картинка з назвою. */
  | { action: "swap"; from: number; to: number };

export type AbAction = AbInput["action"];

/**
 * Правка композиції: одне місце, назване словами, замість переписування з нуля.
 *
 * `shot` — знімок екрана з тим самим місцем. Показати пальцем коротше, ніж
 * описати словами, тож він їде разом із текстом, а не окремим завантаженням:
 * картинка без правки нічого не означає.
 */
export type NoteInput = { text: string; shots?: File[] };

export type ScenesFixInput = {
  notes: string;
  shot?: File | null;
  /** Модель саме для цієї правки. Порожньо — модель кроку. */
  provider?: string | null;
  model?: string | null;
  effort?: string | null;
  /** Людина бачила ціну платної моделі й погодилась. */
  confirmPaid?: boolean;
};

/**
 * Картка відео. `publish` — єдина дія, після якої щось поїде на канал, і вона
 * лише виставляє дозвіл: вантажить крок, у черзі, з прогресом.
 *
 * `reschedule` — єдина, що йде до YouTube просто зараз: вона переносить вихід
 * відео, яке вже лежить на каналі й чекає своєї години.
 */
export type PublishInput = {
  title?: string;
  description?: string;
  tags?: string[];
  privacy?: Privacy;
  publishAt?: string | null;
  categoryId?: string;
  madeForKids?: boolean;
  /** У картці — вмикати монетизацію; для `monetized` — увімкнули в Studio чи відмовились. */
  monetize?: boolean;
  /** Назви B і C для A/B-тесту в Studio. На канал через API не їдуть. */
  titleTest?: string[];
  /** Канал, на який перевести відео, — для дії `channel`. */
  channel?: string;
  /**
   * Варіант тесту: 0 — B, 1 — C. Для `promote` він стає головним, для `swap` —
   * міняється місцями з попереднім. Картинка й назва їдуть разом: варіант — це один кейс.
   */
  variant?: number;
  /** Для `rehook`: чого хочеться від нових варіантів першого рядка, своїми словами. */
  note?: string;
  action?:
    | "save"
    | "describe"
    | "retitle"
    | "rehook"
    | "publish"
    | "again"
    | "reschedule"
    | "channel"
    | "promote"
    | "swap"
    | "monetized"
    | "captions";
};

/** Свій знак бренду: файл із диска або адреса картинки зі сторінки в браузері. */
export type LogoReplacement = { brand: string; file: File } | { brand: string; url: string; name: string };

export const jobApi = {
  health: () => http.get<Health>("/api/health"),
  /** Задачі одного каналу; без каналу — усі. */
  list: (channel: string | null) =>
    http.get<JobSummary[]>(channel ? `/api/jobs?channel=${encodeURIComponent(channel)}` : "/api/jobs"),
  detail: (id: string) => http.get<JobDetail>(`/api/jobs/${id}`),
  create: (input: CreateJobInput) => http.post<JobDetail>("/api/jobs", input),
  approve: (id: string, input: ApproveInput) =>
    http.post<JobDetail>(`/api/jobs/${id}/approve`, input),
  thumb: (id: string, input: ThumbInput) =>
    http.post<JobDetail>(`/api/jobs/${id}/thumb`, input),
  fixScenes: (id: string, input: ScenesFixInput) => {
    if (!input.shot) {
      return http.post<JobDetail>(`/api/jobs/${id}/scenes`, {
        notes: input.notes,
        provider: input.provider ?? undefined,
        model: input.model ?? undefined,
        effort: input.effort ?? undefined,
        confirmPaid: input.confirmPaid,
      });
    }
    const body = new FormData();
    body.set("notes", input.notes);
    body.set("shot", input.shot);
    // Порожнє поле форми — це порожній рядок, а не відсутнє значення, тож
    // те, чого не вибирали, не кладемо взагалі: інакше сервер прочитав би
    // порожню назву моделі як вибір.
    if (input.provider) body.set("provider", input.provider);
    if (input.model) body.set("model", input.model);
    if (input.effort) body.set("effort", input.effort);
    if (input.confirmPaid) body.set("confirmPaid", "true");
    return http.form<JobDetail>(`/api/jobs/${id}/scenes`, body);
  },
  /** Прийняти композицію як є — крок дійде до кінця без жодного виклику моделі. */
  acceptScenes: (id: string) => http.post<JobDetail>(`/api/jobs/${id}/scenes/accept`),
  /** «Виправити» на збої: помилку кроку сцен отримає модель із промптом лагодження. */
  repairScenes: (id: string) => http.post<JobDetail>(`/api/jobs/${id}/scenes/repair`),
  uploadThumb: (id: string, file: File) =>
    http.upload<JobDetail>(`/api/jobs/${id}/thumb/upload`, file),
  /** Своя картинка як варіант B чи C для A/B-тесту — поруч із головною. */
  uploadThumbVariant: (id: string, file: File) =>
    http.upload<JobDetail>(`/api/jobs/${id}/thumb/variant`, file),
  /** Своя картинка для кадру — референсом моделі після шаблонних. */
  uploadThumbImage: (id: string, file: File) =>
    http.upload<JobDetail>(`/api/jobs/${id}/thumb/image`, file),
  /** Свій знак бренду зі звіту «Розкладки ассетів»: файлом чи картинкою зі сторінки в браузері. */
  replaceLogo: (id: string, input: LogoReplacement) => {
    if ("url" in input) return http.post<JobDetail>(`/api/jobs/${id}/logos/replace/url`, input);
    const body = new FormData();
    body.set("brand", input.brand);
    body.set("file", input.file);
    return http.form<JobDetail>(`/api/jobs/${id}/logos/replace`, body);
  },
  publish: (id: string, input: PublishInput) =>
    http.post<JobDetail>(`/api/jobs/${id}/publish`, input),
  ab: (id: string, input: AbInput) => http.post<JobDetail>(`/api/jobs/${id}/ab`, input),
  retry: (id: string, step: StepKey) => http.post<JobDetail>(`/api/jobs/${id}/retry`, { step }),
  /** Чанки озвучки: межі у склейці, текст, оцінка QC. */
  voiceChunks: (id: string) => http.get<VoiceChunk[]>(`/api/jobs/${id}/voice/chunks`),
  /** Новий дубль одного чанка — задача стає в чергу з кроку озвучки. */
  /** Новий дубль чанка — чи кілька (`takes`), щоб потім обрати найкращий. */
  regenChunk: (id: string, chunk: number, takes = 1) =>
    http.post<JobDetail>(`/api/jobs/${id}/voice/chunks/${chunk}`, { takes }),
  /** Обрати дубль чанка: він стане в склейку, таймінги перерахуються без генерації. */
  chooseTake: (id: string, chunk: number, take: number) =>
    http.post<JobDetail>(`/api/jobs/${id}/voice/chunks/${chunk}/take`, { take }),
  /** Уся озвучка наново — кожен чанк новим дублем. */
  regenVoice: (id: string) => http.post<JobDetail>(`/api/jobs/${id}/voice/chunks`),
  /** Змінені й відмічені галочкою фрагменти — новими дублями одним прогоном. */
  regenMarked: (id: string, takes = 1) => http.post<JobDetail>(`/api/jobs/${id}/voice/chunks/marked`, { takes }),
  /** Галочки на фрагментах — увесь список відмічених; порожній знімає всі. */
  markChunks: (id: string, chunks: number[]) => http.put<JobDetail>(`/api/jobs/${id}/voice/chunks/marked`, { chunks }),
  /** Новий текст фрагмента — у сценарій; звук лишається старим до переозвучки. */
  editChunk: (id: string, chunk: number, text: string) =>
    http.put<JobDetail>(`/api/jobs/${id}/voice/chunks/${chunk}`, { text }),
  /** Сценарій, виправлений у картці, — у файл і на замір чанкером. */
  editScript: (id: string, text: string) => http.put<JobDetail>(`/api/jobs/${id}/script`, { text }),
  /** Опис сцен, вставлений руками; крок, що чекав тексту, іде далі. */
  editSceneNotes: (id: string, text: string) => http.put<JobDetail>(`/api/jobs/${id}/scene-notes`, { text }),
  /** Оцінка сценарію моделлю: відповідь приходить, коли оцінка вже в артефактах кроку. */
  reviewScript: (id: string) => http.post<JobDetail>(`/api/jobs/${id}/script/review`),
  /** Переписати сценарій за вибраними зауваженнями оцінки — номери з нуля. */
  fixScript: (id: string, issues: number[]) => http.post<JobDetail>(`/api/jobs/${id}/script/fix`, { issues }),
  /** Замітка: сам текст або текст із картинками. */
  addNote: (id: string, input: NoteInput) => {
    if (!input.shots?.length) {
      return http.post<JobDetail>(`/api/jobs/${id}/notes`, { text: input.text });
    }
    const body = new FormData();
    body.set("text", input.text);
    for (const shot of input.shots) body.append("shot", shot);
    return http.form<JobDetail>(`/api/jobs/${id}/notes`, body);
  },
  deleteNote: (id: string, noteId: string) =>
    http.del<JobDetail>(`/api/jobs/${id}/notes/${noteId}`),
  cancel: (id: string) => http.post<JobDetail>(`/api/jobs/${id}/cancel`),
  /** Продовжити зупинену задачу з того ж місця — нічого не скидаючи. */
  resume: (id: string) => http.post<JobDetail>(`/api/jobs/${id}/resume`),
  /** Обірвати один крок, що працює; задача при цьому виходить із черги. */
  stopStep: (id: string, step: StepKey) =>
    http.post<JobDetail>(`/api/jobs/${id}/steps/${step}/stop`),
  /** Стати в чергу з цього ж кроку, не скидаючи ні його, ні наступних. */
  resumeStep: (id: string, step: StepKey) =>
    http.post<JobDetail>(`/api/jobs/${id}/steps/${step}/resume`),
  purgePlan: (id: string) => http.get<PurgePlan>(`/api/jobs/${id}/purge`),
  remove: (id: string, purge: boolean) =>
    http.del<{ ok: true; purge: PurgeResult | null }>(
      `/api/jobs/${id}${purge ? "?purge=1" : ""}`,
    ),
  setStepMode: (id: string, step: StepKey, mode: StepMode) =>
    http.patch<JobDetail>(`/api/jobs/${id}/steps/${step}`, { mode }),
};
