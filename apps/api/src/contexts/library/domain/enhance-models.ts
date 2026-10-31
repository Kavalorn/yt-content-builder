/**
 * Моделі пісочниці «Покращення голосу» — та сама черговість, що в таблиці, з
 * якої їх пробують: від найсильнішої за обʼєктивною оцінкою вниз.
 *
 * Список має збігатися з `MODELS` сервісу `apps/enhance`: тут те, що бачить
 * сторінка, там — як модель запустити. `code` і `weights` — де шукати на диску,
 * щоб сторінка знала, чи модель уже можна запускати.
 */
export type EnhanceModelSpec = {
  id: string;
  label: string;
  kind: string;
  license: string;
  outRate: number;
  link: string;
  note: string;
  /** Файл коду моделі — від кореня монорепо. */
  code: string;
  /** Тека ваг — від теки даних сервісу, і файли в ній. */
  weights: { dir: string; files: string[] };
  weightsMb: number;
  /**
   * Ланцюжок: моделі сервісу по черзі, вихід однієї — вхід наступної. Код і
   * ваги ланцюжка — його ланок; власних `code`/`weights` він не має.
   */
  chain?: string[];
};

export const ENHANCE_MODELS: EnhanceModelSpec[] = [
  {
    id: "unipase",
    label: "UniPASE",
    kind: "Генеративна: універсальне покращення — шум, луна, стиснення, вузька смуга",
    license: "Apache-2.0",
    outRate: 48_000,
    link: "https://huggingface.co/Xiaobin-Rong/unipase",
    note:
      "Найновіша (2026) і перша в обʼєктивній оцінці URGENT 2026. Мало вигадує: спершу відновлює " +
      "фонетику, потім акустику; PostNet розширює смугу до 48 кГц.",
    code: "apps/enhance/vendor/unipase/models/unipase.py",
    weights: {
      dir: "weights/unipase",
      files: ["DeWavLM-Omni.pt", "Adapter.pt", "Vocoder_DWO-L1.pt", "PostNet.pt"],
    },
    weightsMb: 2180,
  },
  {
    id: "dereverb+unipase",
    label: "Луна → UniPASE",
    kind: "Ланцюжок: спершу dereverb_room прибирає луну кімнати, потім UniPASE",
    license: "GPL-3.0 (ваги dereverb_room) + Apache-2.0",
    outRate: 48_000,
    link: "https://huggingface.co/anvuew/dereverb_room",
    note:
      "UniPASE сама зрізає хвіст луни після фрази лише на ~6 дБ. Заміряно 2026-10-29 (на скільки " +
      "гасне звук за 80–200 мс після фрази): еталон daniil 10,3 → UniPASE 16,7 → ланцюжок 23,3 дБ; " +
      "озвучка 13,0 → 18,9 → 20,8 дБ. Тембр — у межах ±1,5 дБ.",
    code: "",
    weights: { dir: "", files: [] },
    weightsMb: 0,
    chain: ["dereverb", "unipase"],
  },
  {
    id: "sidon",
    label: "Sidon",
    kind: "Генеративна: відновлення мовлення — голос синтезується заново з ознак мовлення",
    license: "MIT",
    outRate: 48_000,
    link: "https://huggingface.co/sarulab-speech/sidon-v0.1",
    note:
      "2025, Токійський університет. Не чистить запис, а перебудовує голос: шум, луна й вузька смуга " +
      "зникають разом, зате тембр може трохи поїхати. На англійській — якість порівняння з Google Miipher.",
    // Коду поза сервісом немає: модель — TorchScript, прогін — у модулі сервісу.
    code: "apps/enhance/src/enhance_service/models/sidon.py",
    weights: {
      dir: "weights/sidon",
      files: ["feature_extractor_cuda.pt", "decoder_cuda.pt", "w2v-bert-2.0/preprocessor_config.json"],
    },
    weightsMb: 1010,
  },
  {
    id: "mossformer2",
    label: "MossFormer2",
    kind: "Шумодав: маска на спектрі, голос не синтезується заново",
    license: "Apache-2.0",
    outRate: 48_000,
    link: "https://huggingface.co/alibabasglab/MossFormer2_SE_48K",
    note:
      "MossFormer2_SE_48K з ClearerVoice-Studio (Alibaba). Найсильніший повносмуговий шумодав у таблиці " +
      "(PESQ 3.16 на VoiceBank+DEMAND); тембр лишається свій, але луну й вузьку смугу не лікує.",
    code: "apps/enhance/vendor/mossformer2_se/mossformer2_se_wrapper.py",
    weights: { dir: "weights/mossformer2_se_48k", files: ["last_best_checkpoint.pt"] },
    weightsMb: 222,
  },
  {
    id: "resemble",
    label: "Resemble",
    kind: "Генеративна: денойзер, а за ним енхансер — голос синтезується заново в 44,1 кГц",
    license: "MIT",
    outRate: 44_100,
    link: "https://huggingface.co/ResembleAI/resemble-enhance",
    note:
      "Resemble Enhance (2023), повний режим: спершу денойзер, потім латентний CFM і вокодер " +
      "домальовують смугу й прибирають спотворення. Тренована на чистих англійських записах 44,1 кГц.",
    code: "apps/enhance/vendor/resemble-enhance/resemble_enhance/enhancer/enhancer.py",
    weights: {
      dir: "weights/resemble-enhance/enhancer_stage2",
      files: ["hparams.yaml", "ds/G/default/mp_rank_00_model_states.pt"],
    },
    weightsMb: 713,
  },
  {
    id: "resemble-denoise",
    label: "Resemble денойз",
    kind: "Шумодав: лише денойзер Resemble Enhance, без генеративної частини",
    license: "MIT",
    outRate: 44_100,
    link: "https://huggingface.co/ResembleAI/resemble-enhance",
    note:
      "Перша половина Resemble Enhance окремо (--denoise_only в upstream): прибирає шум, нічого не " +
      "домальовує. Ваги ті самі, що в повного режиму.",
    code: "apps/enhance/vendor/resemble-enhance/resemble_enhance/denoiser/denoiser.py",
    weights: {
      dir: "weights/resemble-enhance/enhancer_stage2",
      files: ["hparams.yaml", "ds/G/default/mp_rank_00_model_states.pt"],
    },
    weightsMb: 713,
  },
  {
    id: "dereverb",
    label: "Луна",
    kind: "Прибирає луну кімнати: відділяє сухий голос від відбиттів, більше нічого не чіпає",
    license: "GPL-3.0 (ваги), код — MIT",
    outRate: 44_100,
    link: "https://huggingface.co/anvuew/dereverb_room",
    note:
      "dereverb_room (anvuew, BS-RoFormer) — найкраща відкрита модель під луну кімнати в таблиці " +
      "(SDR 13,74 у тесті MVSEP). Тренована на симульованій реверберації; моно, 44,1 кГц. Окремо — " +
      "щоб почути, що вона робить сама; у парі з UniPASE — «Луна → UniPASE».",
    code: "apps/enhance/vendor/msst_bs_roformer/bs_roformer.py",
    weights: {
      dir: "weights/dereverb_room",
      files: ["dereverb_room_anvuew.yaml", "dereverb_room_anvuew_sdr_13.7432.ckpt"],
    },
    weightsMb: 118,
  },
];

export const enhanceModel = (id: string): EnhanceModelSpec | undefined => ENHANCE_MODELS.find((m) => m.id === id);

/** Ланки моделі: сама вона чи моделі її ланцюжка. */
export const enhanceSteps = (spec: EnhanceModelSpec): EnhanceModelSpec[] =>
  spec.chain ? spec.chain.map((id) => enhanceModel(id)!) : [spec];

/**
 * Версія вирівнювання гучності. Варіант «+ гучність», зроблений іншою,
 * сторінка бачить незробленим — і його перераховують тим, що є зараз.
 *
 * 1 — `dynaudnorm` ffmpeg: тягнув угору все тихе, разом із шипінням на початку
 *     чанка TTS (з −24,6 до −5,2 дБ від мовлення) і фоном у паузах.
 * 2 — той самий `dynaudnorm` із порогом від шуму: шум лишився на місці, але
 *     фільтр і далі міряв кадрами по 150 мс і правив природні початки й
 *     затухання фраз — підсилення всередині фрази гуляло на 4,5–10 дБ (до 17).
 * 3 — своє, `apps/enhance/src/enhance_service/leveling.py`: одне підсилення на
 *     всю фразу з повільного тренду сусідніх, зміна лише в паузах. Усередині
 *     фрази — 0,2–0,4 дБ (лімітер піків); стрибок на 12 дБ між блоками по 13 с
 *     стає ~3 дБ; стрибки посеред фрази не правляться — це і є ціна.
 */
export const LEVELING_VERSION = 3;

/**
 * Фрагмент джерела з того, що прийшло з форми.
 *
 * `to` порожнє — до кінця. Тривалість джерела відома не завжди (ffprobe міг не
 * відповісти), тоді кінець перевіряє вже сам ffmpeg.
 */
export function enhanceFragment(
  from: unknown,
  to: unknown,
  durationSec: number | null,
): { from: number; to: number | null } {
  const start = from === undefined || from === null || from === "" ? 0 : Number(from);
  if (!Number.isFinite(start) || start < 0) throw new Error("початок фрагмента — секунди від нуля");

  const end = to === undefined || to === null || to === "" ? null : Number(to);
  if (end !== null && !Number.isFinite(end)) throw new Error("кінець фрагмента — секунди");
  if (end !== null && end <= start) throw new Error("кінець фрагмента має бути пізніше за початок");

  if (durationSec !== null) {
    if (start >= durationSec) throw new Error(`запис коротший: ${durationSec.toFixed(1)} с`);
    // Кінець за межею запису — те саме, що «до кінця».
    if (end !== null && end >= durationSec) return { from: start, to: null };
  }
  return { from: start, to: end };
}
