/*
 * Фон: відкриває вкладку Gemini й тримає для неї промпт із картинками, доки
 * скрипт на сторінці Gemini їх не забере.
 *
 * Тримаємо в `storage.local`, а не в пам'яті: воркер фону Chrome гасить, коли
 * той простоює, і повільне завантаження Gemini могло б його пережити.
 * Картинки важать мегабайти, тому в маніфесті `unlimitedStorage`.
 *
 * Ще фон пам'ятає задачу вкладки й шле в неї готову картинку, коли на ній у
 * Gemini натиснули «у задачу». Шле фон, а не скрипт сторінки: картинки Gemini
 * лежать на googleusercontent.com, сервер панелі — на localhost, і обидва
 * чужі для gemini.google.com. Фону ці адреси дозволяє `host_permissions`.
 */

const GEMINI = "https://gemini.google.com/app";
/** Запис, який ніхто не забрав (вкладку закрили раніше), живе не довше. */
const STALE = 10 * 60_000;
/** Чат пам'ятає задачу стільки: до нього вертаються перемалювати мініатюру. */
const CHAT_STALE = 30 * 24 * 3600_000;
/** Адреса чату: `/app/<id>`, у гемі — `/gem/<gem>/<id>`; голий `/app` — ще не чат. */
const CHAT = /\/(?:app|gem\/[\w-]+)\/[\w-]+$/;
/** Що бере сервер мініатюри (`platform/upload.ts`); інше перекодовуємо в jpeg. */
const EXT = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp" };
const MAX_BYTES = 25_000_000;

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type === "open") {
    open(message.payload, sender).then(
      () => reply({ ok: true }),
      (error) => reply({ ok: false, error: String(error?.message ?? error) }),
    );
    return true;
  }
  if (message?.type === "take") {
    take(sender.tab?.id).then(reply, () => reply(null));
    return true;
  }
  if (message?.type === "link") {
    linkOf(sender.tab?.id, message.path).then(reply, () => reply(null));
    return true;
  }
  if (message?.type === "send") {
    send(message, sender.tab?.id).then(
      () => reply({ ok: true }),
      (error) => reply({ ok: false, error: String(error?.message ?? error) }),
    );
    return true;
  }
});

chrome.tabs.onRemoved.addListener((tabId) => void chrome.storage.session.remove(`link:${tabId}`));

async function open({ job, ...payload }, sender) {
  await sweep();
  const from = sender.tab;
  const tab = await chrome.tabs.create({
    url: GEMINI,
    ...(from ? { index: from.index + 1, openerTabId: from.id } : {}),
  });
  // Задача вкладки — у `session`: id вкладок після перезапуску Chrome починаються
  // знову, і старий запис дістався б чужій вкладці.
  if (job?.id) {
    const origin = sender.origin ?? new URL(sender.url).origin;
    await chrome.storage.session.set({ [`link:${tab.id}`]: { jobId: job.id, title: job.title ?? "", origin } });
  }
  await chrome.storage.local.set({ [`tab:${tab.id}`]: { ...payload, at: Date.now() } });
}

/** Віддає запис цієї вкладки один раз: перезавантажена сторінка вдруге не заповнюється. */
async function take(tabId) {
  if (tabId == null) return null;
  const key = `tab:${tabId}`;
  const { [key]: job } = await chrome.storage.local.get(key);
  if (!job) return null;
  await chrome.storage.local.remove(key);
  return job;
}

/**
 * Задача, у яку шле кнопка «у задачу»: `{ jobId, title, origin }` або `null`.
 *
 * Чат, у якому вже малювали для задачі, знає її сам — і в іншій вкладці, і
 * після перезапуску Chrome. Новий чат бере задачу вкладки, яку відкрила
 * панель, і відтоді пам'ятає її.
 */
async function linkOf(tabId, path) {
  const chat = CHAT.test(path ?? "") ? `chat:${path}` : null;
  if (chat) {
    const { [chat]: known } = await chrome.storage.local.get(chat);
    if (known) return known;
  }
  if (tabId == null) return null;
  const key = `link:${tabId}`;
  const { [key]: link } = await chrome.storage.session.get(key);
  if (!link) return null;
  if (chat) await chrome.storage.local.set({ [chat]: { ...link, at: Date.now() } });
  return link;
}

/** Картинка з Gemini — головною мініатюрою задачі, тим самим маршрутом, що й «Вставити свою картинку». */
async function send({ path, url }, tabId) {
  const link = await linkOf(tabId, path);
  if (!link) throw new Error("вкладка не прив'язана до задачі");
  const file = await acceptable(await download(url));

  const body = new FormData();
  body.set("file", file, `gemini${EXT[file.type]}`);
  const target = `${link.origin}/api/jobs/${encodeURIComponent(link.jobId)}/thumb/upload`;
  const res = await fetch(target, { method: "POST", body }).catch(() => null);
  if (!res) throw new Error(`${link.origin} не відповідає — панель запущена?`);
  if (!res.ok) {
    const payload = await res.json().catch(() => null);
    throw new Error(payload?.error ?? `сервер відповів ${res.status}`);
  }
}

/**
 * Адреси googleusercontent.com несуть розмір у кінці (`=s1024`, `=w800-h450-rj`),
 * і Gemini показує зменшену. `=s0` просить оригінал.
 */
const fullSize = (url) =>
  /^https:\/\/[\w-]+\.googleusercontent\.com\//.test(url) ? url.replace(/=[swh]\d+[\w-]*$/, "=s0") : url;

/** Спершу оригінал, не вийшло — та, що на екрані. */
async function download(url) {
  for (const candidate of new Set([fullSize(url), url])) {
    const res = await fetch(candidate, { credentials: "include" }).catch(() => null);
    if (!res?.ok) continue;
    const blob = await res.blob();
    if (blob.type.startsWith("image/")) return blob;
  }
  throw new Error("картинка не скачалась");
}

/** Формат чи вага, яких сервер не візьме, — перекодовуємо в jpeg. */
async function acceptable(blob) {
  if (EXT[blob.type] && blob.size <= MAX_BYTES) return blob;
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 });
}

async function sweep() {
  const all = await chrome.storage.local.get(null);
  const stale = Object.keys(all).filter(
    (key) =>
      (key.startsWith("tab:") && Date.now() - all[key].at > STALE) ||
      (key.startsWith("chat:") && Date.now() - all[key].at > CHAT_STALE),
  );
  if (stale.length) await chrome.storage.local.remove(stale);
}
