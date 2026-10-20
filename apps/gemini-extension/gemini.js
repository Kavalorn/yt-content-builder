/*
 * Вкладка Gemini, яку відкрила кнопка на кроці «Мініатюра».
 *
 * Скрипт стоїть на кожній сторінці Gemini, але працює лише у вкладці, для якої
 * фон тримає запис: модель, рівень міркування, картинки й промпт. Порядок
 * саме такий — перемикання моделі може перемалювати поле вводу. «Надіслати»
 * натискає людина.
 *
 * Селектори — `data-test-id`, теги компонентів і класи Quill, а не підписи:
 * підписи Gemini перекладає мовою акаунта. Що не вдалось, видно в табличці
 * вгорі праворуч — це місце, яке ламається, коли Google міняє сторінку. Там
 * же кнопка «Скопіювати діагностику»: стисла розмітка місць, де не вийшло.
 */

const EDITOR = 'rich-textarea .ql-editor[contenteditable="true"]';
const MODE_BUTTON = '[data-test-id="bard-mode-menu-button"]';
const MODE_OPTION = '[data-test-id^="bard-mode-option-"]';
/**
 * «+» біля поля вводу — меню з завантаженням файлів. Без входу це одна кнопка
 * «Завантаження й інструменти», в акаунті вона може бути окремою, тож кілька
 * варіантів — у порядку ймовірності.
 */
const UPLOAD_BUTTONS = [
  'simplified-input-menu button[aria-haspopup="menu"]',
  "uploader button[aria-haspopup]",
  'input-area-v2 button[aria-haspopup="menu"]',
];
/** Де живуть файлові інпути Gemini: компонент завантаження, поле вводу, меню. */
const INPUT_HOMES = "uploader, images-files-uploader, input-area-v2, .cdk-overlay-container";
/** Меню моделей — поповер поруч із кнопкою, усередині цього компонента. */
const MODE_SWITCHER = "bard-mode-switcher";
/** Решта меню (зокрема «+») — у загальному контейнері CDK. */
const OVERLAY = ".cdk-overlay-container";
/** Усі місця, де бувають відкриті меню й підменю. */
const MENUS = `${OVERLAY}, .cdk-overlay-popover, gem-popover`;

const inMenus = (selector) =>
  [...document.querySelectorAll(MENUS)].flatMap((menu) => [...menu.querySelectorAll(selector)]);
/** Рівні міркування — англійською й мовами, якими може говорити акаунт. */
const LEVELS = {
  high: /^(high|висок|высок)/i,
  medium: /^(medium|середн|средн)/i,
  low: /^(low|низьк|низк)/i,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(find, ms) {
  const until = Date.now() + ms;
  for (;;) {
    const hit = find();
    if (hit) return hit;
    if (Date.now() > until) return null;
    await sleep(150);
  }
}

/** Запис цієї вкладки. Фон кладе його відразу після створення вкладки — повтор на випадок гонки. */
async function take() {
  for (let i = 0; i < 3; i++) {
    const job = await chrome.runtime.sendMessage({ type: "take" }).catch(() => null);
    if (job) return job;
    await sleep(300);
  }
  return null;
}

// ── діагностика ────────────────────────────────────────────────────────────

/** Що бачило розширення там, де не впоралось. */
const diagnostics = [];

/** Атрибути, за якими можна написати селектор; решта — шум Angular. */
const KEEP = new Set([
  "data-test-id",
  "data-mode-id",
  "role",
  "aria-label",
  "aria-checked",
  "aria-selected",
  "aria-disabled",
  "aria-haspopup",
  "aria-expanded",
  "type",
  "accept",
  "name",
  // Іконки: стрілка біля пункту меню каже, що за ним підменю.
  "data-mat-icon-name",
  "fonticon",
]);

/** Розмітка без шуму: свої класи, атрибути з `KEEP`, без іконок і тексту промпту. */
function compact(node, limit = 15_000) {
  const copy = node.cloneNode(true);
  copy.querySelectorAll(".ql-editor").forEach((el) => (el.textContent = "…"));
  copy.querySelectorAll("svg, mat-icon, script, style").forEach((el) => el.replaceChildren());
  const walk = (el) => {
    for (const attr of [...el.attributes]) {
      if (attr.name === "class") {
        const kept = attr.value
          .split(/\s+/)
          .filter((c) => c && !/^(ng-|mat-|mdc-|cdk-|_)/.test(c))
          .slice(0, 4)
          .join(" ");
        if (kept) el.setAttribute("class", kept);
        else el.removeAttribute("class");
      } else if (!KEEP.has(attr.name)) {
        el.removeAttribute(attr.name);
      } else if (attr.value.length > 80) {
        el.setAttribute(attr.name, `${attr.value.slice(0, 80)}…`);
      }
    }
    for (const child of el.children) walk(child);
  };
  walk(copy);
  const html = copy.outerHTML
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/>\s+</g, "><");
  return html.length > limit ? `${html.slice(0, limit)}…` : html;
}

function snapshot(label, node) {
  if (node?.textContent.trim()) diagnostics.push(`## ${label}\n${compact(node)}`);
}

const diagnosticsText = () =>
  [`yt-content-builder → Gemini · ${new Date().toISOString()}`, ...diagnostics].join("\n\n");

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

// ── кроки ──────────────────────────────────────────────────────────────────

async function closeMenu(button) {
  if (button.getAttribute("aria-expanded") !== "true") return;
  document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await sleep(200);
  if (button.getAttribute("aria-expanded") === "true") button.click();
  await sleep(200);
}

/** Модель — пункт меню режимів, у тексті якого є її назва («4 Argon»). */
async function pickModel(name) {
  const button = await waitFor(() => document.querySelector(MODE_BUTTON), 10_000);
  if (!button) return { button: null, ok: false };
  if (button.textContent.includes(name)) return { button, ok: true };

  button.click();
  const option = await waitFor(
    () => [...document.querySelectorAll(MODE_OPTION)].find((o) => o.textContent.includes(name)),
    3000,
  );
  if (!option || option.getAttribute("aria-disabled") === "true") {
    snapshot("меню режимів — модель не знайдено", document.querySelector(MODE_SWITCHER));
    await closeMenu(button);
    return { button, ok: false };
  }
  option.click();
  await sleep(600);
  return { button, ok: true };
}

/** Навести мишу: підменю пунктів меню Gemini відкриваються так. */
function hover(el) {
  for (const type of ["pointerover", "pointerenter"]) {
    el.dispatchEvent(new PointerEvent(type, { bubbles: type === "pointerover", pointerType: "mouse" }));
  }
  for (const type of ["mouseover", "mouseenter"]) {
    el.dispatchEvent(new MouseEvent(type, { bubbles: type === "mouseover" }));
  }
}

/**
 * Рівень міркування. Де саме стоїть перемикач, без входу в акаунт не видно,
 * тож шукаємо його там, де він найімовірніший: у відкритому меню після вибору
 * моделі, у меню режимів, відкритому ще раз, і в підменю пункту моделі. Не
 * знайшли — знімаємо меню, поле вводу й меню «+» для діагностики.
 */
async function pickLevel(button, model, level) {
  const pattern = LEVELS[level];
  if (!pattern) return false;
  const find = () =>
    inMenus("[role^=menuitem], [role=radio], [role=option], [role=switch], button").find(
      (el) => el.getAttribute("aria-disabled") !== "true" && pattern.test(el.textContent.trim()),
    );

  let hit = await waitFor(find, 1000);
  if (!hit && button.getAttribute("aria-expanded") === "true") {
    snapshot("меню після вибору моделі", document.querySelector(MODE_SWITCHER));
  }
  if (!hit) {
    if (button.getAttribute("aria-expanded") !== "true") button.click();
    hit = await waitFor(find, 1500);
  }
  if (!hit) {
    const option = [...document.querySelectorAll(MODE_OPTION)].find((o) => o.textContent.includes(model));
    if (option?.getAttribute("aria-haspopup") === "true") {
      hover(option);
      hit = await waitFor(find, 1500);
      if (!hit) {
        option.click();
        hit = await waitFor(find, 1500);
      }
    }
    if (!hit) {
      snapshot("меню режимів, відкрите ще раз", document.querySelector(MODE_SWITCHER));
      snapshot("контейнер меню", document.querySelector(OVERLAY));
    }
  }
  if (hit) {
    hit.click();
    await sleep(400);
  }
  await closeMenu(button);

  if (!hit) {
    snapshot("поле вводу", document.querySelector("input-area-v2"));
    const plus = plusButton();
    if (plus) {
      plus.click();
      await sleep(800);
      snapshot("меню «+»", document.querySelector(OVERLAY));
      await closeMenu(plus);
    }
  }
  return Boolean(hit);
}

function filesOf(images) {
  return images.map(({ name, type, data }) => {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], name, { type });
  });
}

const plusButton = () => UPLOAD_BUTTONS.map((s) => document.querySelector(s)).find(Boolean) ?? null;

/** Файлові інпути, що можуть узяти картинку, — спершу суто картинкові. */
function imageInputs() {
  const rank = (input) => {
    const accept = input.accept.toLowerCase();
    if (accept === "image/*") return 0;
    if (/image|\.png|\.jpe?g|\.webp/.test(accept)) return 1;
    return accept === "" ? 2 : 3;
  };
  return [...document.querySelectorAll('input[type="file"]')]
    .filter((input) => input.closest(INPUT_HOMES) && rank(input) < 3)
    .sort((a, b) => rank(a) - rank(b));
}

/** Скільки вкладень видно над полем вводу: компонент прев'ю чи картинка з `blob:`. */
function attachedCount() {
  const area = document.querySelector("input-area-v2") ?? document;
  return Math.max(
    area.querySelectorAll("uploader-file-preview").length,
    area.querySelectorAll('img[src^="blob:"], img[src^="data:"]').length,
  );
}

/** Усі файлові інпути сторінки з предками й кнопки «+» — те, з чого лагодять `attach`. */
function fileInputsReport() {
  const chain = (el) => {
    const out = [];
    for (let e = el; e && e !== document.body && out.length < 7; e = e.parentElement) {
      const id = e.getAttribute("data-test-id");
      out.push(e.tagName.toLowerCase() + (id ? `[${id}]` : ""));
    }
    return out.join(" < ");
  };
  const buttons = UPLOAD_BUTTONS.map((s) => `${s}: ${document.querySelector(s) ? "є" : "немає"}`);
  const inputs = [...document.querySelectorAll('input[type="file"]')].map(
    (input) => `input accept="${input.accept.slice(0, 60)}" — ${chain(input)}`,
  );
  diagnostics.push(`## файлові інпути\n${[...buttons, ...inputs].join("\n")}`);
}

/**
 * Картинки — через прихований файловий інпут, тим самим шляхом, що й «Завантажити
 * файли»: файли кладемо в інпут і кажемо `change`. Вставку з буфера чи
 * перетягування, зроблені скриптом, Gemini пропускає.
 *
 * Інпути пробуємо по черзі, доки над полем вводу не з'являться прев'ю: спершу
 * ті, що вже є на сторінці, потім ті, що з'являються з меню «+». На першому,
 * що прийняв файли, зупиняємось — інакше картинки прикріпились би двічі.
 */
async function attach(images) {
  const files = filesOf(images);
  const before = attachedCount();
  const tried = new Set();

  const feed = async () => {
    for (const input of imageInputs()) {
      if (tried.has(input)) continue;
      tried.add(input);
      const data = new DataTransfer();
      for (const file of files) data.items.add(file);
      input.files = data.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      if (await waitFor(() => attachedCount() > before, 3000)) {
        await waitFor(() => attachedCount() >= before + files.length, 5000);
        return true;
      }
    }
    return false;
  };

  let ok = await feed();
  if (!ok) {
    const plus = await waitFor(plusButton, 5000);
    if (plus) {
      plus.click();
      await waitFor(() => imageInputs().some((input) => !tried.has(input)), 3000);
      ok = await feed();
      if (!ok) {
        snapshot("меню «+»", document.querySelector(OVERLAY));
        fileInputsReport();
      }
      await closeMenu(plus);
    } else {
      fileInputsReport();
    }
  }

  const landed = attachedCount() - before;
  if (landed < files.length) snapshot("поле вводу — картинки", document.querySelector("input-area-v2"));
  return landed;
}

/**
 * Промпт — як набраний з клавіатури: Quill сам розкладає рядки по абзацах.
 *
 * Поле шукаємо заново перед кожною спробою: перемикання моделі й рівня
 * міркування перемальовує поле вводу, і знайдене на початку вже не на
 * сторінці. Кожна спроба замінює весь вміст поля, тож повтор не дублює текст.
 */
async function insertPrompt(text) {
  const probe = text.trim().split("\n")[0].slice(0, 40);
  const facts = [];
  for (let attempt = 1; attempt <= 3; attempt++) {
    const editor = await waitFor(() => document.querySelector(EDITOR), 5000);
    if (!editor) {
      facts.push(`спроба ${attempt}: поля немає`);
      break;
    }
    editor.focus();
    getSelection().selectAllChildren(editor);
    const done = document.execCommand("insertText", false, text);
    await sleep(400);
    const now = document.querySelector(EDITOR);
    if (now?.innerText.includes(probe)) return true;
    facts.push(
      `спроба ${attempt}: execCommand=${done}, те саме поле=${now === editor}, ` +
        `полів=${document.querySelectorAll(EDITOR).length}, знаків у полі=${now?.innerText.trim().length ?? "—"}, ` +
        `фокус=${document.activeElement?.tagName.toLowerCase()}.${String(document.activeElement?.className).split(" ")[0]}, ` +
        `вкладка у фокусі=${document.hasFocus()}`,
    );
    await sleep(800);
  }
  diagnostics.push(`## промпт\n${facts.join("\n")}`);
  snapshot("поле вводу — промпт", document.querySelector("input-area-v2"));
  return false;
}

/** Табличка з підсумком; `copies` — кнопки, що кладуть текст у буфер: промпт, діагностика. */
function report(lines, failed, copies = []) {
  const box = document.createElement("div");
  box.style.cssText =
    "position:fixed;right:16px;top:72px;z-index:2147483647;max-width:340px;padding:10px 12px;" +
    "border-radius:8px;background:#1f1f1f;color:#e3e3e3;font:13px/1.5 system-ui,sans-serif;" +
    "box-shadow:0 4px 16px rgba(0,0,0,.35);white-space:pre-line;cursor:pointer";
  box.textContent = lines.join("\n");
  box.title = "сховати";
  box.onclick = () => box.remove();

  if (diagnostics.length) copies.push({ label: "Скопіювати діагностику", text: diagnosticsText });
  for (const { label, text } of copies) {
    const button = document.createElement("button");
    button.textContent = label;
    button.style.cssText =
      "display:block;margin-top:8px;padding:4px 10px;border:1px solid #5f6368;border-radius:6px;" +
      "background:transparent;color:#a8c7fa;font:inherit;cursor:pointer";
    button.onclick = async (event) => {
      event.stopPropagation();
      await copy(text());
      button.textContent = "скопійовано";
    };
    box.append(button);
  }

  document.body.append(box);
  // Усе вийшло — табличка йде сама; щось ні — висить, доки не прочитають.
  if (!failed) setTimeout(() => box.remove(), 6000);
}

async function run(job) {
  const lines = [];
  let failed = false;
  const note = (ok, yes, no) => {
    lines.push(ok ? `✓ ${yes}` : `✗ ${no}`);
    if (!ok) failed = true;
  };

  if (!(await waitFor(() => document.querySelector(EDITOR), 30_000))) {
    report(["✗ поле вводу не знайдено — сторінка Gemini змінилась"], true);
    return;
  }

  if (job.model) {
    const { button, ok } = await pickModel(job.model);
    note(ok, job.model, `${job.model} — оберіть вручну`);
    if (button && ok && job.level) {
      note(
        await pickLevel(button, job.model, job.level),
        `міркування: ${job.level}`,
        "рівень міркування — оберіть вручну",
      );
    }
  }

  if (job.images?.length) {
    const landed = await attach(job.images);
    note(
      landed >= job.images.length,
      `картинок: ${landed}`,
      landed ? `картинок лише ${landed} з ${job.images.length}` : "картинки не прикріпились — перетягніть вручну",
    );
  } else {
    // Не помилка: у панелі не вибрали жодного еталона. Але без рядка
    // відсутність картинок виглядала б як збій.
    lines.push("– картинок не вибрано");
  }

  const inserted = await insertPrompt(job.prompt);
  note(inserted, "промпт", "промпт не вставився — скопіюйте й вставте");
  report(lines, failed, inserted ? [] : [{ label: "Скопіювати промпт", text: () => job.prompt }]);
}

take().then((job) => job && run(job));
