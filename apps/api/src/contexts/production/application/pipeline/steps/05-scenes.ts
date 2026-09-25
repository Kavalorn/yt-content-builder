import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { config, type VideoApp } from "../../../../../platform/config";
import { parseTimelineCsv, type Act } from "../../../domain/parse/timings";
import { parseToon } from "../../../domain/parse/toon";
import { sharedApi } from "../../../infrastructure/shared-api.reader";
import { run } from "../../../../../platform/process";
import { RemotionTemp } from "../../../../media/public-api";
import {
  DONE_MARK,
  scenesFixPrompt,
  scenesPrompt,
  scenesRepairPrompt,
  type SceneBrief,
  type SceneFacts,
} from "../../prompts/scenes";
import { LimitError } from "../../../../assistant/public-api";
import { AssistantBridge } from "../../../../assistant/public-api";
import { assetsDir, videoDirName } from "../../../domain/naming";
import { appKit } from "../../video-apps";
import type { Step, StepContext } from "../types";
import { exists, readText } from "../../../../../platform/files";

/**
 * Крок 5: сцени Remotion. Один виклик Claude на все відео.
 *
 * Виклик пише timeline, Main, реєстрацію в Root і всі сцени, а лінт ганяє сам —
 * це вимога промпту, а не окреме звернення. Ми після нього лише перевіряємо, що
 * складається, і рендеримо по кадру на акт: це єдина точка, де за пару хвилин
 * видно, що вийшло, перед рендером, який іде годину.
 *
 * Ознака готовності — саме кадри. Вони останні в ланцюжку, тож перезапуск
 * сервера посеред роботи не оголосить крок зробленим, маючи на диску композицію
 * без сцен. Це коштувало живого багу: Remotion падає цілком, `Root.tsx` збирає
 * всі відео разом, і один відсутній файл сцени гасить решту композицій.
 */

const OUTRO_SEC = 7;

async function brief(ctx: StepContext): Promise<SceneBrief> {
  const videoNo = ctx.state.videoNo!;
  const slug = ctx.job.slug!;
  const dir = assetsDir(ctx.app, videoNo);

  return {
    title: ctx.job.title,
    description: ctx.job.description,
    slug,
    compositionId: ctx.job.composition_id!,
    videoDir: videoDirName(videoNo),
    assetsDir: dir,
    scriptPath: ctx.state.scriptPath!,
    toonPath: path.join(dir, path.basename(ctx.state.toonPath ?? "")),
    timelineCsvPath: path.join(dir, "timeline.csv"),
    srcDir: path.join(ctx.app.src, slug),
    voiceStatic: `audio/${slug}-voice.wav`,
    bedStatic: `audio/${slug}-bed.mp3`,
    bedVolume: config.music.bedVolume,
    voiceSec: ctx.state.voiceSec!,
    outroSec: OUTRO_SEC,
  };
}

async function readActs(b: SceneBrief): Promise<Act[]> {
  if (!(await exists(b.timelineCsvPath))) return [];
  return parseTimelineCsv(await readText(b.timelineCsvPath));
}

const stillPath = (app: VideoApp, slug: string, name: string) =>
  path.join(app.out, "stills", slug, `${name}.png`);

/** Ім'я кадру акта в теці кадрів — воно ж ключ у планах перезйомки. */
const shotName = (act: number) => `act-${String(act).padStart(2, "0")}`;

const actStill = (app: VideoApp, slug: string, act: number) =>
  stillPath(app, slug, shotName(act));

/**
 * Факти, які раніше модель добувала з диска сама.
 *
 * Обидва розбори м'які: не вийшло — повертаємо порожнє, і промпт сам
 * переходить на старі шляхи. Крок не має падати через кривий `.toon` за
 * годину до рендеру, коли озвучка вже записана.
 */
async function facts(b: SceneBrief, ctx: StepContext): Promise<SceneFacts> {
  const out: SceneFacts = {
    sentences: [],
    sharedApi: "",
    leftovers: await leftovers(b),
    // Що вже є в цій аппі: з чого брати форму композиції й чи є стандартна
    // обв'язка. У першого відео нової аппи немає ні того, ні іншого.
    kit: appKit(ctx.app),
  };

  if (await exists(b.toonPath)) {
    out.sentences = parseToon(await readText(b.toonPath)).sentences;
  }
  if (out.sentences.length === 0) {
    ctx.log(`не читаються таймінги ${b.toonPath} — модель шукатиме їх сама`, "warn");
  }

  out.sharedApi = await sharedApi(path.join(ctx.app.src, "shared"));
  if (!out.sharedApi) {
    ctx.log("не зібрався довідник src/shared — модель читатиме файли сама", "warn");
  }

  return out;
}

/**
 * Що вже лежить у теці композиції.
 *
 * Крок обривають і ліміт, і перезапуск сервера. Наступний запуск отримує
 * чистий промпт, і без цього списку модель пише ті самі файли наново — у
 * журналі це видно як «write: timeline.ts» після кожної тиші.
 *
 * Читаємо тільки імена, не вміст: розмір промпта від цього не міняється, а
 * відкрити потрібне модель уміє сама.
 */
async function leftovers(b: SceneBrief): Promise<string[]> {
  const root = b.srcDir;
  const seen: string[] = [];
  const walk = async (dir: string, prefix: string): Promise<void> => {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      // Теки ще немає — це перший запуск, і казати нема про що.
      return;
    }
    for (const entry of entries) {
      const shown = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(path.join(dir, entry.name), shown);
      else seen.push(shown);
    }
  };
  await walk(root, "");
  return seen.sort();
}

/**
 * Імена файлів сцен — щоб модель не витрачала ходи на пошук.
 *
 * Не читаємо самі файли: у промпт іде тільки список імен, а він же й каже, який
 * файл до якого акта. Теки може не бути — тоді промпт повертається до «знайди
 * сам».
 */
async function sceneFiles(b: SceneBrief): Promise<string[]> {
  try {
    const names = await readdir(path.join(b.srcDir, "scenes"));
    const act = (n: string) => Number(/^Act(\d+)/i.exec(n)?.[1] ?? 999);
    return names
      .filter((n) => n.endsWith(".tsx"))
      .sort((x, y) => act(x) - act(y) || x.localeCompare(y));
  } catch {
    return [];
  }
}

/**
 * Чого на диску ще немає.
 *
 * Питання, на яке треба вміти відповідати без моделі: композиція дописана чи
 * обірвана на півдорозі? Відповідь дають файли. `Main.tsx` — це сама
 * композиція; на кожен акт із `timeline.csv` має бути щонайменше один
 * `Act<N>*.tsx`, бо саме за цим іменем крок потім шукає, який кадр перезняти.
 *
 * Кінцівку сюди не пишемо навмисно: її файл називають по-різному, і вимагати
 * саме `Outro.tsx` означало б оголосити готову композицію недоробленою через
 * ім'я файлу. Її перевіряє те, що й усе інше, — лінт і власний кадр.
 */
async function unfinished(b: SceneBrief, acts: Act[]): Promise<string[]> {
  const gaps: string[] = [];

  if (!(await exists(path.join(b.srcDir, "Main.tsx")))) gaps.push("Main.tsx");

  const written = new Set<number>();
  for (const name of await sceneFiles(b)) {
    const act = /^Act(\d+)/i.exec(name)?.[1];
    if (act) written.add(Number(act));
  }
  for (const act of acts) {
    if (!written.has(act.id)) gaps.push(`сцена акта ${act.id}`);
  }

  return gaps;
}

/**
 * Які кадри перезнімати після правки.
 *
 * Кадр акта — це `remotion still` на пару хвилин, і на п'ятнадцяти актах повний
 * перезнімок з'їдає пів години Remotion за те, що не змінилось. Після правки
 * одного акта міняється рівно один кадр, і видно це з того, які файли модель
 * чіпала: `Act3Hardware.tsx` — третій акт, `Outro.tsx` — кінцівка.
 *
 * Все, що не належить одному актові — `timeline.ts`, `Main.tsx`, `Root.tsx`,
 * спільні компоненти, компоненти цього відео, — міняє картинку де завгодно, тож
 * повертає `null`: знімаємо все. Так само на порожньому сліді: не знати, що
 * чіпали, — не привід вважати, що не чіпали нічого.
 */
function reshoot(b: SceneBrief, touched: Set<string>): Set<string> | null {
  if (touched.size === 0) return null;

  const scenes = path.resolve(b.srcDir, "scenes");
  const names = new Set<string>();

  for (const file of touched) {
    const base = path.basename(file);
    // Записник відео на картинку не впливає — це текст про неї.
    if (base === "VIDEO.md") continue;
    if (path.dirname(file) !== scenes) return null;
    if (/^outro/i.test(base)) {
      names.add("outro");
      continue;
    }
    const act = /^Act(\d+)/i.exec(base)?.[1];
    if (!act) return null;
    names.add(shotName(Number(act)));
  }

  return names;
}

async function lint(ctx: StepContext): Promise<{ ok: boolean; output: string }> {
  const res = await run("npm", ["run", "lint"], {
    cwd: ctx.app.root,
    shell: true,
    signal: ctx.signal,
    timeoutMs: 900_000,
  });
  return { ok: res.code === 0, output: `${res.stdout}\n${res.stderr}`.trim() };
}

export const scenesStep: Step = {
  key: "scenes",

  async isDone(ctx) {
    const slug = ctx.job.slug;
    if (!slug || ctx.state.videoNo === undefined) return false;

    const csv = path.join(assetsDir(ctx.app, ctx.state.videoNo), "timeline.csv");
    if (!(await exists(csv))) return false;

    const acts = parseTimelineCsv(await readText(csv));
    if (acts.length === 0) return false;

    for (const act of acts) {
      if (!(await exists(actStill(ctx.app, slug, act.id)))) return false;
    }
    // Кінцівка теж має кадр: вона не акт, і без цього єдиний шматок відео, який
    // ніхто не бачив до рендеру, — саме вона.
    return exists(stillPath(ctx.app, slug, "outro"));
  },

  async run(ctx) {
    if (!ctx.state.voiceSec || !ctx.job.slug || !ctx.job.composition_id) {
      throw new Error("немає озвучки або ідентифікатора — попередні кроки не завершились");
    }

    const b = await brief(ctx);
    const acts = await readActs(b);
    if (acts.length === 0) throw new Error(`не читається ${b.timelineCsvPath}`);

    ctx.log(`${acts.length} актів, ${b.voiceSec.toFixed(1)} с озвучки`);

    const mainPath = path.join(b.srcDir, "Main.tsx");
    const total = 3;

    /*
     * Що модель насправді чіпала.
     *
     * Потрібно для кадрів: після правки одного акта перезнімати всі п'ятнадцять
     * — це двадцять хвилин Remotion на те, що не змінилось. Ім'я файлу каже, до
     * якого акта він належить (`Act3Hardware.tsx`), а `timeline.ts`, `Main.tsx`
     * і будь-що зі `shared/` міняють картинку всюди — тоді знімаємо все.
     */
    const touched = new Set<string>();

    // Імена інструментів і поле зі шляхом у двох рушіїв різні: Claude Code каже
    // `Write`/`file_path`, pi — `write`/`path`. Слід потрібен обом однаково.
    const dialect = AssistantBridge.calls.dialectFor(ctx.job.id, "scenes");

    const trace = (name: string, input: unknown) => {
      const f = input as { file_path?: string; path?: string } | undefined;
      const file = f?.file_path ?? f?.path;
      if ((name === dialect.write || name === dialect.edit) && file) {
        // Шлях може приїхати й відносним — тоді він від кореня my-video, а не
        // від нашого: `resolve` з абсолютним другим аргументом перший ігнорує.
        touched.add(path.resolve(ctx.app.root, file));
        ctx.log(`${name}: ${path.basename(file)}`, "debug");
      }
    };

    const known = await facts(b, ctx);
    const built = await exists(mainPath);

    /*
     * Композицію прийняли як є — модель на цьому кроці не кличемо взагалі.
     *
     * Це ручний вимикач догенерації. Буває, що на диску вже лежить те, що
     * влаштовує, а крок усе одно рветься доробляти: ліміт обірвав виклик за
     * секунду до кінця, і формально робота «не завершена». Кожна така
     * догенерація — це гроші за переписування зробленого, тож людина має мати
     * спосіб сказати «досить».
     *
     * Крок при цьому не стає пропущеним. Він робить усе, що робив, окрім
     * викликів: перевіряє збірку й знімає кадри. Композиція, яка не
     * збирається, готовою не оголошується — прийняти можна зроблене, а не
     * зламане.
     */
    const accepted = ctx.state.scenesAccepted === true;
    if (accepted) {
      if (!built) throw new Error("приймати нема чого — композиції ще немає");
      ctx.log("композицію прийнято як є — модель на цьому кроці не кличу");
    }

    /*
     * Ліміт, який прийшов ПІСЛЯ роботи, а не замість неї.
     *
     * Зовні це одна й та сама помилка: виклик, обірваний на півдорозі, і
     * виклик, який усе дописав і аж тоді впрів у ліміт, повертають той самий
     * `LimitError`. Різниця — на диску, і саме там ми її й шукаємо: чи є
     * `Main.tsx`, чи є сцена на кожен акт. Якщо все на місці, кликати модель
     * знову нема за чим — крок іде далі сам, перевіряє збірку й знімає кадри,
     * і не коштує жодного токена.
     *
     * Слово моделі (`DONE_MARK`) сюди теж приходить, але воно не вирішує, а
     * уточнює: вирішують файли. Для дрібних викликів — правки й лагодження —
     * навпаки: там на диску все й до виклику було на місці, тож єдиний
     * свідок того, чи доведено роботу до кінця, — саме мітка.
     */
    let saidDone = false;
    const watchDone = (text: string) => {
      if (text.includes(DONE_MARK)) saidDone = true;
    };

    /** Ліміт, після якого крок вирішив іти далі. Далі з ним тільки лінт. */
    let limitAfterWork: Error | null = null;

    /**
     * Виклик, після якого ліміт не обов'язково означає обрив.
     *
     * Повертає той ліміт, який вирішено пережити, — саме повертає, а не пише в
     * зовнішню змінну: присвоєння зсередини замикання тут коштувало б читачеві
     * (і перевірці типів) зайвого питання, коли ж воно спрацювало.
     */
    const tolerate = async (
      what: string,
      trust: "files" | "mark",
      call: () => Promise<unknown>,
    ): Promise<Error | null> => {
      saidDone = false;
      try {
        await call();
        return null;
      } catch (error) {
        if (!(error instanceof LimitError)) throw error;

        const gaps = trust === "files" ? await unfinished(b, acts) : [];
        const whole = trust === "files" ? gaps.length === 0 : saidDone;
        if (!whole) {
          if (gaps.length) ctx.log(`бракує: ${gaps.join(", ")}`, "debug");
          throw error;
        }

        ctx.log(
          saidDone
            ? `${what}: модель оголосила роботу завершеною, і вже після цього скінчився ліміт`
            : `${what}: ліміт, але на диску все, що мало бути`,
          "warn",
        );
        ctx.log("догенерацію не запускаю — перевіряю збірку й знімаю кадри");
        return error;
      }
    };

    if (!built) {
      ctx.progress({ done: 0, total, message: "будую композицію" });
      limitAfterWork = await tolerate("композиція", "files", () =>
        AssistantBridge.calls.call(ctx, "scenes", "scenes", {
          prompt: scenesPrompt(b, acts, known, dialect),
          profile: "scenes",
          needs: "agent",
          tools: "coding",
          cwd: ctx.app.root,
          onTool: trace,
          onText: watchDone,
        }),
      );

      if (!(await exists(mainPath))) {
        throw new Error(`не створено ${mainPath}`);
      }
    }

    /*
     * Правка, замовлена словами: «в акті 3 підпис налазить на графік».
     *
     * Це не перезапуск кроку. Композиція збирається, кадри людина подивилась —
     * і бачить одне місце, яке треба поправити. Переписувати заради нього все
     * означало б викинути годину роботи й отримати нове відео замість
     * виправленого, тож модель дістає рівно ці слова й нічого більше.
     *
     * Знімаємо замовлення ЛИШЕ після вдалого виклику. Ліміт посеред правки
     * лишає її на місці: крок після відновлення почнеться спочатку, і без цього
     * він перевірив би типи, відрендерив кадри й оголосив зроблене готовим —
     * тільки правки в ньому не було б.
     */
    /*
     * Модель для правки вибирає людина, а не конвеєр.
     *
     * Колись тут стояло автоматичне здешевлення: правка на вигляд дрібна, тож
     * хай іде на молодшій моделі. Рахунок це справді зменшувало, але ціною не
     * тієї помилки — правка дрібна тільки на вигляд, а руки вона запускає в ту
     * саму композицію, і слабша модель уміє зламати її рівно так само легко,
     * як і написати. Платити потім доводилось не грошима, а ще одним колом
     * правок.
     *
     * Тому порожньо тут означає «модель кроку», а не «найдешевша»: вибір
     * приїжджає з панелі разом із текстом правки, і зробила його людина, яка
     * бачила кадри.
     *
     * Прапорець `smallPass` лишився заради лагодження ПІСЛЯ правки: воно про
     * той самий десяток рядків, тож іде на тій самій моделі, яку обрали для
     * правки, а не на моделі кроку.
     */
    const wanted = ctx.state.scenesFixProfile ?? null;
    let smallPass = false;

    const fix = ctx.state.scenesFix?.trim();
    // Знімок екрана до правки, якщо його додали: моделі йде шлях, відкриває
    // вона його сама. Файл міг і зникнути — тоді краще правка без картинки, ніж
    // виклик, який починається з ходу в порожнечу.
    const shot = ctx.state.scenesFixShot;
    const hasShot = shot ? await exists(shot) : false;

    if (fix && accepted) {
      // Обидва разом не мали б трапитись: маршрут правки знімає прийняття, а
      // маршрут прийняття — правку. Але стан спільний і переживає перезапуски,
      // тож перевага тут в останнього натиснутого за змістом: прийняття
      // означає «без викликів», а правка — це виклик.
      ctx.log("композицію прийнято як є — замовлену правку цього разу не вношу", "warn");
    } else if (fix && !built) {
      ctx.log("композицію щойно написано наново — правка з минулого разу вже ні про що", "warn");
      ctx.patch({ scenesFix: undefined, scenesFixShot: undefined, scenesFixProfile: undefined });
    } else if (fix) {
      ctx.progress({ done: 0, total, message: "вношу правку" });
      ctx.log(`правка: ${fix}`);
      if (shot && !hasShot) ctx.log(`знімка ${shot} немає на диску — правлю за текстом`, "warn");
      else if (hasShot) ctx.log(`зі знімком: ${shot}`);

      smallPass = true;
      if (wanted) {
        ctx.log(
          `правка йде на ${wanted.model}${wanted.effort ? ` / ${wanted.effort}` : ""} — так обрали в панелі`,
        );
      }

      const prompt = scenesFixPrompt(b, acts, {
        text: fix,
        shot: hasShot ? shot : null,
        scenes: await sceneFiles(b),
        sentences: known.sentences,
        fileBound: known.kit.fileBound,
      }, dialect);

      limitAfterWork = await tolerate("правка", "mark", () =>
        AssistantBridge.calls.call(ctx, "scenes-fix", "scenes", {
          prompt,
          profile: "scenes",
          needs: "agent",
          tools: "coding",
          cwd: ctx.app.root,
          override: wanted,
          onTool: trace,
          onText: watchDone,
        }),
      );

      ctx.patch({
        scenesFix: undefined,
        scenesFixShot: undefined,
        scenesFixProfile: undefined,
        scenesFixLog: [
          ...(ctx.state.scenesFixLog ?? []),
          { at: Date.now(), text: fix, ...(hasShot ? { shot } : {}) },
        ].slice(-20),
      });
    }

    /*
     * Лінт агент ганяє сам — це вимога промпту. Але наявність `Main.tsx` не
     * означає, що робота дійшла до кінця: виклик буває обірваний посеред
     * редагування — скінчився ліміт сесії, впав процес, зупинили прогін. На
     * диску тоді лишається timeline, який імпортує сцену під старим ім'ям, і
     * акт із недописаною змінною.
     *
     * Раніше це був глухий кут: `Main.tsx` на місці, отже модель більше не
     * кличемо; лінт падає, крок падає — і так на кожному перезапуску, вічно.
     * Тому зламану композицію віддаємо назад моделі разом із виводом лінта.
     * Спроби рахуємо: якщо два звернення поспіль не зійшлися, справа не в
     * дрібниці, і далі це вже спалювання грошей.
     */
    const REPAIRS = 2;

    for (let attempt = 0; ; attempt++) {
      ctx.progress({ done: 1, total, message: "перевіряю типи" });
      const checked = await lint(ctx);

      if (checked.ok) {
        ctx.log(attempt === 0 ? "lint пройшов" : `lint пройшов після ${attempt} лагоджень`);
        break;
      }

      const tail = checked.output.split("\n").slice(-40).join("\n");

      /*
       * Два випадки, коли лагодити не можна, хоч лінт і падає.
       *
       * Прийнято як є — бо лагодження це виклик, а домовлялись без викликів:
       * тут людина мала на увазі «бери що є», а не «доробляй далі за мої
       * гроші». Ліміт — бо наступний виклик упреться в той самий ліміт і
       * поверне ту саму помилку, тільки заплутавши журнал.
       *
       * В обох випадках крок падає чесно: композиція не збирається, отже
       * готовою вона не є.
       */
      if (accepted) {
        throw new Error(
          `композицію прийнято як є, але вона не збирається:\n${tail}\n\n` +
            "Поправте руками або зніміть прийняття й перезапустіть крок.",
        );
      }

      if (limitAfterWork) {
        throw new Error(
          `ліміт моделі вичерпано, а композиція не збирається: ${limitAfterWork.message}. ` +
            `Перезапустіть крок, коли ліміт відновиться.\n${tail}`,
        );
      }

      if (attempt >= REPAIRS) {
        throw new Error(`композиція не збирається після ${REPAIRS} спроб полагодити:\n${tail}`);
      }

      ctx.log(
        `композиція не збирається — прошу полагодити (спроба ${attempt + 1} з ${REPAIRS})`,
        "warn",
      );
      ctx.log(tail, "debug");

      try {
        limitAfterWork = await tolerate("лагодження", "mark", () =>
          AssistantBridge.calls.call(ctx, "scenes-repair", "scenes", {
            prompt: scenesRepairPrompt(b, tail, known, dialect),
            profile: "scenes",
            needs: "agent",
            tools: "coding",
            cwd: ctx.app.root,
            override: smallPass ? wanted : null,
            onTool: trace,
            onText: watchDone,
          }),
        );
      } catch (error) {
        // Ліміт — не поламаний код, і лагодити тут нічого. Кажемо про це прямо,
        // щоб людина не шукала помилку в композиції.
        if (error instanceof LimitError) {
          throw new Error(
            `ліміт моделі вичерпано, композиція лишилась недобудованою: ${error.message}. ` +
              "Перезапустіть крок, коли ліміт відновиться — недороблене доробиться, " +
              "заново все не переписуватиметься.",
          );
        }
        throw error;
      }
    }

    const stillsDir = path.join(ctx.app.out, "stills", b.slug);
    await mkdir(stillsDir, { recursive: true });
    const stills: string[] = [];

    // Кінцівка йде останнім кадром. Вона не акт, тож у timeline.csv її нема, —
    // і саме тому на ній горіло: композиція збиралась, кадри актів виходили, а
    // кінцівку вперше бачив рендер, годину потому. Тут вона коштує двох хвилин.
    const shots: { name: string; at: number }[] = [
      // Секунда всередину акта: на самій межі часто ще йде поява попередньої сцени.
      ...acts.map((a) => ({
        name: shotName(a.id),
        at: a.start + Math.min(2, (a.end - a.start) / 2),
      })),
      { name: "outro", at: b.voiceSec + Math.min(2, b.outroSec / 2) },
    ];

    /*
     * Після правки перезнімаємо лише те, що змінилось.
     *
     * Композицію, написану щойно, знімаємо всю: кадрів іще немає взагалі. А от
     * після правки одного акта решта кадрів на диску та сама, що й була, — і
     * перезнімати їх означає віддати Remotion пів години за однакові файли.
     * Кадр, якого бракує, знімається завжди: без нього крок не вважається
     * зробленим.
     */
    const only = built ? reshoot(b, touched) : null;
    const plan: typeof shots = [];
    for (const shot of shots) {
      const has = await exists(stillPath(ctx.app, b.slug, shot.name));
      if (!has || !only || only.has(shot.name)) plan.push(shot);
    }
    if (plan.length < shots.length) {
      ctx.log(`перезнімаю ${plan.length} із ${shots.length} кадрів — решта не змінилась`);
    }

    let done = 0;
    for (const shot of plan) {
      const file = stillPath(ctx.app, b.slug, shot.name);
      const res = await run(
        "npx",
        ["remotion", "still", b.compositionId, file, "--frame", String(Math.round(shot.at * 30))],
        {
          cwd: ctx.app.root,
          env: RemotionTemp.env(ctx.app),
          shell: true,
          signal: ctx.signal,
          timeoutMs: 600_000,
        },
      );
      if (res.code !== 0) {
        // Кадр не вийшов — це не косметика, а зламаний рендер на цьому відрізку.
        const tail = `${res.stderr || res.stdout}`.split("\n").slice(-20).join("\n");
        throw new Error(
          `кадр «${shot.name}» не рендериться, отже і відео не збереться:\n${tail}`,
        );
      }
      done += 1;
      ctx.progress({ done: 2, total, message: `кадри: ${done}/${plan.length}` });
    }

    // Список кадрів — у порядку актів, а не в порядку зйомки: половину з них
    // могли й не перезнімати, а панель показує їх стрічкою по відео.
    stills.push(...shots.map((shot) => stillPath(ctx.app, b.slug, shot.name)));

    // Прийняття згорає тут, а не на початку кроку. Воно означає «цього разу
    // без моделі», і поки крок не дійшов до кінця, воно ще діє: інакше падіння
    // на кадрах повертало б наступному запуску право переписати композицію —
    // рівно те, що людина щойно заборонила.
    ctx.patch({ stills, scenesAccepted: undefined });
    ctx.setArtifacts({
      srcDir: b.srcDir,
      compositionId: b.compositionId,
      acts: acts.map((a) => ({ act: a.id, start: a.start, end: a.end })),
      stills,
      accepted,
      limitedAfterWork: limitAfterWork !== null,
      // Панель малює артефакти, а не стан: без цього список внесених правок
      // зникав би з екрана рівно тоді, коли крок їх вносить.
      fixes: ctx.state.scenesFixLog ?? [],
    });

    ctx.progress({ done: 3, total, message: "готово" });
  },
};
