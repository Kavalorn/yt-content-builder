import { useEffect, useState } from "react";
import { fileUrl } from "@/shared/api";

/**
 * Мініатюра в чаті Gemini: нова вкладка з моделлю, промптом і референсами.
 *
 * Чужу вкладку сторінка заповнити не може — це робить розширення
 * `apps/gemini-extension`. Говоримо з ним через `postMessage` у своє ж вікно:
 * його скрипт на localhost підхоплює повідомлення й відповідає тим самим
 * шляхом. Без розширення лишається пів дороги: промпт у буфер і порожня
 * вкладка Gemini.
 *
 * Задачу розширення запам'ятовує за вкладкою й чатом: на готових картинках
 * у Gemini воно ставить кнопку, що шле картинку мініатюрою цієї задачі.
 */

/** Змінні — ті самі, що в шаблонах мініатюри: `{{title}}` — назва задачі. */
export const GEMINI_PROMPT = `create a youtube video thumbnail in jpeg or png from the scenario i'm giving you. first phrase at the top and second at the bottom. phrases short, viral and eye catching. follow reference images. use the scenario for top line and bottom line phrases and central composition. central composition should be meaningful, clear, understandable, and not look like ai slop. phrases should resonate with a header.

header: {{title}}

scenario: {{scenario}}`;

/** Пункт меню режимів Gemini, у тексті якого є це слово («4 Argon»). */
export const GEMINI_MODEL = "Argon";
export const GEMINI_LEVEL = "high";
/** Скільки файлів Gemini бере в одне повідомлення. */
export const GEMINI_IMAGES_MAX = 10;
export const GEMINI_URL = "https://gemini.google.com/app";

const FROM_PAGE = "ycb";
const FROM_EXTENSION = "ycb-gemini";

type Reply = { source?: string; type?: string; id?: string; ok?: boolean; error?: string };

const replyOf = (event: MessageEvent): Reply | null =>
  event.source === window && (event.data as Reply | null)?.source === FROM_EXTENSION ? (event.data as Reply) : null;

/** Чи стоїть розширення: його скрипт відповідає на `ping`. */
export function useGeminiExtension(): boolean {
  const [present, setPresent] = useState(false);
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (replyOf(event)?.type === "pong") setPresent(true);
    };
    window.addEventListener("message", listen);
    window.postMessage({ source: FROM_PAGE, type: "ping" }, location.origin);
    return () => window.removeEventListener("message", listen);
  }, []);
  return present;
}

type GeminiImage = { name: string; type: string; data: string };

/** Файл із сервера повз кеш: мініатюра лежить за сталим шляхом, а файл за ним підмінюється. */
async function blobOf(path: string): Promise<Blob> {
  const res = await fetch(fileUrl(path), { cache: "no-store" });
  if (!res.ok) throw new Error(`${path}: не читається`);
  return res.blob();
}

/** Файл із сервера → base64 для повідомлення: Blob через фон розширення не пройде. */
async function imageOf(path: string): Promise<GeminiImage> {
  const blob = await blobOf(path);
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("файл не читається"));
    reader.readAsDataURL(blob);
  });
  const name = path.split(/[\\/]/).pop() ?? "ref.png";
  return { name, type: blob.type || "image/png", data: url.slice(url.indexOf(",") + 1) };
}

/** Задача вкладки: куди кнопка на картинці в Gemini шле мініатюру. */
type GeminiJob = { id: string; title: string };

/** Відкрити вкладку через розширення; помилка — словами від нього. */
export async function openInGemini(prompt: string, refs: string[], job: GeminiJob): Promise<void> {
  const images = await Promise.all(refs.map(imageOf));
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      window.removeEventListener("message", listen);
      reject(new Error("розширення не відповіло"));
    }, 15_000);
    function listen(event: MessageEvent) {
      const reply = replyOf(event);
      if (reply?.type !== "opened" || reply.id !== id) return;
      window.clearTimeout(timer);
      window.removeEventListener("message", listen);
      if (reply.ok) resolve();
      else reject(new Error(reply.error ?? "розширення не відкрило вкладку"));
    }
    window.addEventListener("message", listen);
    window.postMessage(
      {
        source: FROM_PAGE,
        type: "open",
        id,
        payload: { prompt, images, model: GEMINI_MODEL, level: GEMINI_LEVEL, job },
      },
      location.origin,
    );
  });
}

/** Без розширення: промпт у буфер, Gemini — у новій вкладці. Буфер першим — нова вкладка забирає фокус. */
export async function copyAndOpenGemini(prompt: string): Promise<void> {
  await navigator.clipboard.writeText(prompt);
  window.open(GEMINI_URL, "_blank", "noopener");
}

/** Буфер приймає картинку лише як PNG — інший формат перемальовуємо. */
async function pngOf(path: string): Promise<Blob> {
  const blob = await blobOf(path);
  if (blob.type === "image/png") return blob;
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((png) => (png ? resolve(png) : reject(new Error("картинка не перекодувалась"))), "image/png"),
  );
}

/**
 * Без розширення для правки: мініатюра в буфер картинкою — у Gemini її вставляє Ctrl+V.
 * Обіцянку віддаємо самому `ClipboardItem`: так запис іде ще в межах кліку, поки файл качається.
 */
export async function copyImageAndOpenGemini(path: string): Promise<void> {
  await navigator.clipboard.write([new ClipboardItem({ "image/png": pngOf(path) })]);
  window.open(GEMINI_URL, "_blank", "noopener");
}
