/**
 * Сторінка, якою закінчується згода Google.
 *
 * Єдиний HTML, який сервер малює сам. Вкладку відкривала людина, і закривати її
 * теж має вона — але лише тоді, коли встигла прочитати, чим усе скінчилось,
 * тому автозакриття лише на вдалому підключенні.
 *
 * Текст екранується: у ньому назва каналу, а її пише власник каналу, не ми.
 */
const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function authPage(raw: string, ok: boolean): string {
  const message = escape(raw);
  return `<!doctype html>
<html lang="uk"><head><meta charset="utf-8"><title>${ok ? "Канал підключено" : "Не вийшло"}</title>
<style>
  body { margin:0; height:100vh; display:grid; place-items:center; background:#1a1e23; color:#fff;
         font:15px/1.6 ui-sans-serif, system-ui, "Segoe UI", sans-serif; }
  .box { max-width:520px; padding:28px 32px; border:1px solid #38424c; border-radius:10px;
         background:#2a323a; text-align:center; }
  b { color:${ok ? "#15f2d6" : "#ff5c5c"}; display:block; margin-bottom:8px; font-size:18px; }
  span { color:#a0aab2; font-size:13px; }
</style></head>
<body><div class="box"><b>${ok ? "Готово" : "Не вийшло"}</b>${message}<br><span>${
    ok ? "Вкладка закриється сама." : "Закрийте вкладку й спробуйте ще раз."
  }</span></div>
${ok ? "<script>setTimeout(() => window.close(), 2500)</script>" : ""}
</body></html>`;
}
