/*
 * Міст між панеллю (localhost) і розширенням.
 *
 * Сторінка не може говорити з розширенням сама — не знає його id. Тому вона
 * кидає `postMessage` у своє ж вікно, а цей скрипт, що живе поруч із нею,
 * передає прохання фоновому скрипту й повертає відповідь тим самим шляхом.
 * `ping` → `pong` — щоб панель знала, що розширення стоїть, ще до кліку.
 */

const answer = (data) => window.postMessage({ source: "ycb-gemini", ...data }, location.origin);

window.addEventListener("message", async (event) => {
  if (event.source !== window || event.data?.source !== "ycb") return;
  const { type, id, payload } = event.data;

  if (type === "ping") answer({ type: "pong" });

  if (type === "open") {
    try {
      const reply = await chrome.runtime.sendMessage({ type: "open", payload });
      answer({ type: "opened", id, ...reply });
    } catch (error) {
      // Розширення перезавантажили, а скрипт у вкладці лишився від старого.
      const stale = /context invalidated/i.test(String(error?.message));
      answer({
        type: "opened",
        id,
        ok: false,
        error: stale ? "розширення оновилось — перезавантажте сторінку" : String(error?.message ?? error),
      });
    }
  }
});
