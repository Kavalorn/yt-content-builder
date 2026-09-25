import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { publicUrlProblem } from "./net-guard";

/**
 * Сторінка, яку малює JavaScript, — очима справжнього браузера.
 *
 * Чимало сайтів (документація на Rspress чи Docusaurus, лендинги на React)
 * відповідають 200 і віддають оболонку: заголовок вкладки й порожній
 * `<div id="root">`. Звичайне завантаження бачить лише її — так було з
 * mimo.xiaomi.com, з якої модель тричі отримала «MiMo-V2.6 | Xiaomi». Тут таку
 * сторінку відкриває безголовий Chrome (або Edge — на Windows він є завжди),
 * чекає, доки JavaScript допише текст, і віддає вже його.
 *
 * Браузер — лише запасний шлях: кличуть його тоді, коли звичайне завантаження
 * дало порожнечу. Він повільніший на порядок і важчий, і для статті, яка й так
 * прийшла текстом, нічого не додає.
 *
 * Запобіжники ті самі, що й у звичайного читача, плюс ті, яких вимагає
 * браузер: кожен запит сторінки — і сама сторінка, і її скрипти, і переадресації
 * — проходить перевірку адреси, тож чужий сайт не змусить сервер сходити в
 * локальну мережу; спливні вікна й завантаження файлів заборонені; картинки,
 * шрифти й відео не вантажаться зовсім — тексту вони не додають. Профіль
 * браузера тимчасовий і стирається, а сам браузер закривається після хвилини
 * простою.
 *
 * Без пакета: протокол DevTools — це JSON через вебсокет, і на потрібні тут
 * два десятки команд бібліотека не окупилась би.
 */

export class RenderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RenderError";
  }
}

export type Rendered = {
  /** Де сторінка опинилась після переадресацій. */
  url: string;
  title: string;
  /** Текст сторінки так, як його бачить людина (`innerText`). */
  text: string;
  /** Розмітка після JavaScript — для тих, хто вміє виділяти основну частину. */
  html: string;
};

export type RenderOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Перевірка адреси; типово — лише публічні http(s). Тести підставляють свою. */
  guard?: (url: string) => Promise<string | null>;
};

/** Скільки чекати одну сторінку разом із JavaScript. */
const TIMEOUT_MS = 30_000;
const LAUNCH_TIMEOUT_MS = 20_000;
/** Скільки після `load` чекати, доки текст перестане рости. */
const SETTLE_MS = 8_000;
/** Менше тексту — сторінка ще домальовується (або порожня й такою лишиться). */
const SETTLED_TEXT = 200;
/** Скільки простоювати, перш ніж закрити браузер. */
const IDLE_MS = 60_000;
/** Скільки вкладок одночасно: кожна — окремий процес рендера. */
const PARALLEL = 2;
const HTML_MAX = 3_000_000;
/** Тексту не додають, а вантажаться найдовше. */
const SKIPPED = new Set(["Image", "Media", "Font", "Manifest", "Ping", "CSPViolationReport", "Prefetch"]);

const FLAGS = [
  "--headless=new",
  "--remote-debugging-port=0",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-extensions",
  "--disable-sync",
  "--disable-background-networking",
  "--disable-component-update",
  "--disable-default-apps",
  "--disable-domain-reliability",
  "--disable-client-side-phishing-detection",
  "--disable-gpu",
  "--mute-audio",
  "--hide-scrollbars",
  "--no-pings",
  // `window.open` і спливні вікна — повз перевірку адрес: їх просто немає.
  "--block-new-web-contents",
  "--password-store=basic",
  "--use-mock-keychain",
  "--window-size=1280,2000",
  "--disable-features=Translate,MediaRouter,OptimizationHints,AutofillServerCommunication",
];

/** Де шукати браузер. `YCB_BROWSER` — свій шлях, якщо стоїть деінде. */
function candidates(): string[] {
  const local = process.env.LOCALAPPDATA ?? "";
  return [
    process.env.YCB_BROWSER ?? "",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    local ? path.join(local, "Google", "Chrome", "Application", "chrome.exe") : "",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
}

export function browserPath(): string | null {
  return candidates().find((p) => existsSync(p)) ?? null;
}

// ── протокол ────────────────────────────────────────────────────────────────

type Message = {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  sessionId?: string;
  result?: unknown;
  error?: { message?: string };
};

class Cdp {
  private next = 0;
  private readonly pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  private readonly listeners = new Set<(m: Message) => void>();
  closed = false;

  constructor(private readonly ws: WebSocket) {
    ws.addEventListener("message", (event) => {
      let m: Message;
      try {
        m = JSON.parse(String(event.data)) as Message;
      } catch {
        return;
      }
      if (m.id !== undefined) {
        const waiting = this.pending.get(m.id);
        if (!waiting) return;
        this.pending.delete(m.id);
        if (m.error) waiting.reject(new RenderError(m.error.message ?? "браузер відмовив"));
        else waiting.resolve(m.result);
        return;
      }
      for (const fn of this.listeners) fn(m);
    });
    ws.addEventListener("close", () => {
      this.closed = true;
      for (const waiting of this.pending.values()) waiting.reject(new RenderError("браузер закрився"));
      this.pending.clear();
    });
  }

  send<T = Record<string, unknown>>(method: string, params: object = {}, sessionId?: string): Promise<T> {
    if (this.closed) return Promise.reject(new RenderError("браузер закрився"));
    const id = ++this.next;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  on(fn: (m: Message) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  close() {
    try {
      this.ws.close();
    } catch {
      /* уже закритий */
    }
  }
}

// ── браузер ─────────────────────────────────────────────────────────────────

type Browser = { proc: ChildProcess; cdp: Cdp; dir: string; ua: string };

let current: Promise<Browser> | null = null;
/** Процес браузера — синхронно, щоб прибрати його навіть на виході сервера. */
let liveProc: ChildProcess | null = null;
let idle: NodeJS.Timeout | null = null;
let active = 0;
const queue: (() => void)[] = [];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function stop(proc: ChildProcess) {
  if (proc.exitCode === null && proc.signalCode === null) {
    try {
      proc.kill();
    } catch {
      /* уже вийшов */
    }
  }
}

/** Тимчасовий профіль — геть. Браузер відпускає файли не одразу, тож з паузою. */
function forget(dir: string) {
  setTimeout(() => {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 500 });
    } catch {
      /* лишиться в тимчасовій теці системи — її чистить сама система */
    }
  }, 1500).unref();
}

process.once("exit", () => {
  if (liveProc) stop(liveProc);
});

async function launch(): Promise<Browser> {
  const exe = browserPath();
  if (!exe) {
    throw new RenderError(
      "на машині немає ні Chrome, ні Edge — сторінку, яку малює JavaScript, нема чим відкрити (шлях можна задати в YCB_BROWSER)",
    );
  }

  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-browser-"));
  const proc = spawn(exe, [...FLAGS, `--user-data-dir=${dir}`, "about:blank"], {
    stdio: ["ignore", "ignore", "pipe"],
    windowsHide: true,
  });

  let endpoint: string;
  try {
    endpoint = await new Promise<string>((resolve, reject) => {
      let seen = "";
      const timer = setTimeout(
        () => reject(new RenderError(`браузер не відповів за ${LAUNCH_TIMEOUT_MS / 1000} с`)),
        LAUNCH_TIMEOUT_MS,
      );
      proc.stderr!.setEncoding("utf8");
      // Читаємо до кінця життя процесу: непрочитаний stderr колись заповнить трубу.
      proc.stderr!.on("data", (chunk: string) => {
        seen = (seen + chunk).slice(-4000);
        const found = /DevTools listening on (ws:\/\/\S+)/.exec(seen)?.[1];
        if (found) {
          clearTimeout(timer);
          resolve(found);
        }
      });
      proc.once("error", (error) => {
        clearTimeout(timer);
        reject(new RenderError(`браузер не запустився: ${error.message}`));
      });
      proc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new RenderError(`браузер завершився одразу (код ${code})`));
      });
    });
  } catch (error) {
    stop(proc);
    forget(dir);
    throw error;
  }

  const ws = new WebSocket(endpoint);
  await new Promise<void>((resolve, reject) => {
    ws.addEventListener("open", () => resolve(), { once: true });
    ws.addEventListener("error", () => reject(new RenderError("не вдалося під'єднатись до браузера")), { once: true });
  }).catch((error) => {
    stop(proc);
    forget(dir);
    throw error;
  });

  const cdp = new Cdp(ws);
  const version = await cdp.send<{ userAgent: string }>("Browser.getVersion");
  // Частина сайтів віддає «HeadlessChrome» порожню сторінку — представляємось звичайним.
  const ua = version.userAgent.replace(/HeadlessChrome/g, "Chrome");
  await cdp.send("Browser.setDownloadBehavior", { behavior: "deny" }).catch(() => {});

  liveProc = proc;
  proc.once("exit", () => {
    if (liveProc === proc) {
      liveProc = null;
      current = null;
    }
    cdp.close();
    forget(dir);
  });
  return { proc, cdp, dir, ua };
}

function browser(): Promise<Browser> {
  if (!current) {
    current = launch();
    current.catch(() => {
      current = null;
    });
  }
  return current;
}

/** Закрити браузер: після простою, на виході й у тестах. */
export async function closeBrowser(): Promise<void> {
  if (idle) clearTimeout(idle);
  idle = null;
  const pending = current;
  current = null;
  if (!pending) return;
  try {
    const b = await pending;
    await Promise.race([b.cdp.send("Browser.close").catch(() => {}), sleep(3000)]);
    stop(b.proc);
    b.cdp.close();
  } catch {
    /* не запустився — закривати нічого */
  }
}

async function inTurn<T>(run: () => Promise<T>): Promise<T> {
  while (active >= PARALLEL) await new Promise<void>((resolve) => queue.push(resolve));
  active += 1;
  if (idle) clearTimeout(idle);
  idle = null;
  try {
    return await run();
  } finally {
    active -= 1;
    queue.shift()?.();
    if (active === 0 && queue.length === 0) {
      idle = setTimeout(() => void closeBrowser(), IDLE_MS);
      idle.unref();
    }
  }
}

// ── сторінка ────────────────────────────────────────────────────────────────

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

/** Обіцянка — або відмова, щойно мине час чи скасують. */
function inTime<T>(work: Promise<T>, deadline: number, signal: AbortSignal | undefined, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const left = Math.max(0, deadline - Date.now());
    const timer = setTimeout(() => reject(new RenderError(what)), left);
    const abort = () => reject(new RenderError("скасовано"));
    signal?.addEventListener("abort", abort, { once: true });
    work.then(resolve, reject).finally(() => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    });
  });
}

/**
 * Відкрити сторінку в браузері й віддати текст після JavaScript.
 *
 * Чекає події `load`, а далі — доки текст не перестане рости: односторінкові
 * застосунки домальовують вміст уже після неї, окремими запитами.
 */
export async function renderPage(url: string, opts: RenderOptions = {}): Promise<Rendered> {
  if (process.env.YCB_NO_BROWSER === "1") throw new RenderError("браузер тут вимкнено (YCB_NO_BROWSER)");
  const guard = opts.guard ?? publicUrlProblem;
  const problem = await guard(url);
  if (problem) throw new RenderError(problem);
  return inTurn(() => render(url, guard, opts));
}

/** Один документ сторінки: верхній або вкладений кадр. */
type Doc = Rendered;

/**
 * Усі документи сторінки: верхній і вкладені кадри.
 *
 * Буває, що стаття лежить не в самій сторінці, а в `iframe` усередині неї —
 * так зроблена сторінка MiMo-V2.6: верхній документ порожній, текст — у кадрі
 * `/mimo-v2-6/article`. Кадри з тієї ж адреси видно звідси ж, скриптом; кадри з
 * чужих адрес браузер тримає окремо, і їх читаємо кожен у своїй сесії.
 */
const WALK = `JSON.stringify((() => {
  const out = [];
  const walk = (doc, depth) => {
    if (!doc || !doc.documentElement || depth > 4) return;
    out.push({
      url: doc.location ? doc.location.href : "",
      title: doc.title || "",
      text: doc.body ? doc.body.innerText : "",
      html: doc.documentElement.outerHTML.slice(0, ${HTML_MAX}),
    });
    for (const frame of doc.querySelectorAll("iframe, frame")) {
      try { walk(frame.contentDocument, depth + 1); } catch (e) { /* чужий кадр */ }
    }
  };
  walk(document, 0);
  return out;
})())`;

const ONE = `JSON.stringify([{ url: location.href, title: document.title || "", text: document.body ? document.body.innerText : "", html: document.documentElement.outerHTML.slice(0, ${HTML_MAX}) }])`;

/** Документи — у одну сторінку: текст разом, розмітка — того, де тексту найбільше. */
function merge(docs: Doc[], fallback: string): Rendered {
  const top = docs[0];
  const main = docs.reduce<Doc | null>((best, d) => (!best || d.text.length > best.text.length ? d : best), null);
  const text = docs
    .map((d) => d.text.trim())
    .filter(Boolean)
    .join("\n\n");
  return {
    url: top?.url || fallback,
    title: (top?.title || main?.title || "").trim(),
    text,
    html: main?.html ?? "",
  };
}

async function render(
  url: string,
  guard: (url: string) => Promise<string | null>,
  opts: RenderOptions,
): Promise<Rendered> {
  const deadline = Date.now() + (opts.timeoutMs ?? TIMEOUT_MS);
  const late = `${hostOf(url)}: браузер не дочекався сторінки за ${Math.round((opts.timeoutMs ?? TIMEOUT_MS) / 1000)} с`;
  const b = await inTime(browser(), deadline, opts.signal, late);
  const { cdp } = b;

  const { targetId } = await cdp.send<{ targetId: string }>("Target.createTarget", { url: "about:blank" });
  let root = "";
  /** Сесії сторінки: сама сторінка, чужі кадри, воркери — кожна з перехопленням. */
  const sessions = new Set<string>();
  /** Чужі кадри — їхній текст читаємо окремо. */
  const frames = new Set<string>();
  let loaded = false;
  let refused: string | null = null;
  // Вердикт на джерело: сторінка тягне десятки файлів з кількох адрес.
  const verdicts = new Map<string, Promise<string | null>>();

  const decide = async (session: string, params: Record<string, unknown>) => {
    const requestId = params.requestId as string;
    const request = (params.request ?? {}) as { url?: string };
    const type = String(params.resourceType ?? "");
    const target = request.url ?? "";

    let verdict: string | null = null;
    if (SKIPPED.has(type)) verdict = "skip";
    else if (!/^(data|blob):/i.test(target)) {
      let origin = target;
      try {
        origin = new URL(target).origin;
      } catch {
        /* лишаємо як є — перевірка скаже, що це не адреса */
      }
      let check = verdicts.get(origin);
      if (!check) {
        check = guard(target).catch(() => "адреса не перевірилась");
        verdicts.set(origin, check);
      }
      verdict = await check;
      if (verdict && type === "Document" && session === root && !refused) refused = verdict;
    }

    await cdp
      .send(
        verdict ? "Fetch.failRequest" : "Fetch.continueRequest",
        verdict ? { requestId, errorReason: "BlockedByClient" } : { requestId },
        session,
      )
      .catch(() => {});
  };

  /**
   * Під'єднатись до сесії й поставити їй перехоплення, перш ніж вона щось
   * завантажить: браузер тримає новий кадр чи воркер на паузі, доки ми не
   * скажемо «далі» (`waitForDebuggerOnStart`). Інакше чужий кадр ходив би
   * в мережу повз перевірку адрес.
   */
  const guardSession = async (session: string, paused: boolean) => {
    sessions.add(session);
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] }, session).catch(() => {});
    await cdp
      .send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, session)
      .catch(() => {});
    if (paused) await cdp.send("Runtime.runIfWaitingForDebugger", {}, session).catch(() => {});
  };

  const off = cdp.on((m) => {
    if (!m.sessionId || !sessions.has(m.sessionId)) return;
    if (m.method === "Fetch.requestPaused" && m.params) void decide(m.sessionId, m.params);
    else if (m.method === "Target.attachedToTarget" && m.params) {
      const child = String(m.params.sessionId ?? "");
      const type = String((m.params.targetInfo as { type?: string } | undefined)?.type ?? "");
      if (!child) return;
      if (type === "iframe") frames.add(child);
      void guardSession(child, m.params.waitingForDebugger === true);
    } else if (m.method === "Target.detachedFromTarget" && m.params) {
      const child = String(m.params.sessionId ?? "");
      sessions.delete(child);
      frames.delete(child);
    } else if (m.sessionId === root && m.method === "Page.loadEventFired") loaded = true;
    else if (m.method === "Page.javascriptDialogOpening") {
      void cdp.send("Page.handleJavaScriptDialog", { accept: false }, m.sessionId).catch(() => {});
    }
  });

  try {
    ({ sessionId: root } = await cdp.send<{ sessionId: string }>("Target.attachToTarget", { targetId, flatten: true }));
    const s = <T = Record<string, unknown>>(method: string, params: object = {}) => cdp.send<T>(method, params, root);

    await guardSession(root, false);
    await s("Page.enable");
    await s("Network.enable").catch(() => {});
    await s("Network.setBypassServiceWorker", { bypass: true }).catch(() => {});
    await s("Emulation.setUserAgentOverride", { userAgent: b.ua, acceptLanguage: "en-US,en;q=0.9,uk;q=0.8" });

    const nav = await inTime(s<{ errorText?: string }>("Page.navigate", { url }), deadline, opts.signal, late);
    if (nav.errorText) {
      throw new RenderError(refused ?? `${hostOf(url)}: браузер не відкрив сторінку (${nav.errorText})`);
    }

    const loadBy = Math.min(deadline, Date.now() + 20_000);
    while (!loaded && Date.now() < loadBy) {
      if (opts.signal?.aborted) throw new RenderError("скасовано");
      await sleep(200);
    }

    const evaluate = async (session: string, expression: string): Promise<Doc[]> => {
      const res = await cdp
        .send<{ result?: { value?: string } }>("Runtime.evaluate", { expression, returnByValue: true }, session)
        .catch(() => null);
      try {
        const list = JSON.parse(res?.result?.value ?? "[]") as Partial<Doc>[];
        return list.map((d) => ({
          url: String(d.url ?? ""),
          title: String(d.title ?? ""),
          text: String(d.text ?? ""),
          html: String(d.html ?? ""),
        }));
      } catch {
        return [];
      }
    };
    const read = async (): Promise<Rendered> => {
      const docs = await evaluate(root, WALK);
      for (const frame of [...frames]) docs.push(...(await evaluate(frame, ONE)));
      return merge(docs, url);
    };

    // Текст після JavaScript: чекаємо, доки він перестане рости.
    let page = await read();
    let last = -1;
    let still = 0;
    const settleBy = Math.min(deadline, Date.now() + SETTLE_MS);
    while (Date.now() < settleBy) {
      if (page.text.length === last && page.text.trim().length >= SETTLED_TEXT) {
        if (++still >= 2) break;
      } else still = 0;
      last = page.text.length;
      if (opts.signal?.aborted) throw new RenderError("скасовано");
      await sleep(400);
      page = await read();
    }
    return page;
  } finally {
    off();
    await cdp.send("Target.closeTarget", { targetId }).catch(() => {});
  }
}
