/*
 * Фон: відкриває вкладку Gemini й тримає для неї промпт із картинками, доки
 * скрипт на сторінці Gemini їх не забере.
 *
 * Тримаємо в `storage.local`, а не в пам'яті: воркер фону Chrome гасить, коли
 * той простоює, і повільне завантаження Gemini могло б його пережити.
 * Картинки важать мегабайти, тому в маніфесті `unlimitedStorage`.
 */

const GEMINI = "https://gemini.google.com/app";
/** Запис, який ніхто не забрав (вкладку закрили раніше), живе не довше. */
const STALE = 10 * 60_000;

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type === "open") {
    open(message.payload, sender.tab).then(
      () => reply({ ok: true }),
      (error) => reply({ ok: false, error: String(error?.message ?? error) }),
    );
    return true;
  }
  if (message?.type === "take") {
    take(sender.tab?.id).then(reply, () => reply(null));
    return true;
  }
});

async function open(payload, from) {
  await sweep();
  const tab = await chrome.tabs.create({
    url: GEMINI,
    ...(from ? { index: from.index + 1, openerTabId: from.id } : {}),
  });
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

async function sweep() {
  const all = await chrome.storage.local.get(null);
  const stale = Object.keys(all).filter((key) => key.startsWith("tab:") && Date.now() - all[key].at > STALE);
  if (stale.length) await chrome.storage.local.remove(stale);
}
