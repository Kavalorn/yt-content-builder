import type { ModelInfo, ProfilePreset, ProfilesPayload } from "@/shared/api";
import { fits } from "./fit";
import type { ProfileChoice } from "../api/hooks";

/**
 * Набір і поточний вибір — як вони співвідносяться.
 *
 * Панелі треба відповісти на одне питання: «на чому зараз?». Відповідей три:
 * рівно на наборі; на наборі з поправкою на крок-два; або на своєму виборі, що
 * жодного набору не нагадує. Друга трапляється найчастіше, щойно відео
 * накопичуються, і саме її корисно назвати словами: «Опус усюди, змінено:
 * мініатюра» пояснює більше, ніж чотири рядки моделей.
 */

export type Choices = Record<string, ProfileChoice>;

export const sameChoice = (a?: ProfileChoice | null, b?: ProfileChoice | null): boolean =>
  !!a &&
  !!b &&
  a.provider === b.provider &&
  a.model === b.model &&
  (a.effort ?? null) === (b.effort ?? null);

/** Види викликів, на яких вибір розходиться з набором. */
export const diffOf = (preset: ProfilePreset, value: Choices): string[] =>
  Object.keys(preset.profiles).filter((key) => !sameChoice(preset.profiles[key], value[key]));

export type Standing =
  | { kind: "exact"; preset: ProfilePreset }
  | { kind: "near"; preset: ProfilePreset; diff: string[] }
  | { kind: "own" };

/**
 * Скільки видів можна поміняти, щоб вибір ще читався як «набір із поправкою».
 *
 * Два з чотирьох: інша модель на мініатюрі й картці — звична поправка до
 * набору. Три — це вже інший вибір, і прив'язати його до набору означало б
 * вигадати зв'язок, якого немає.
 */
const NEAR = 2;

/**
 * На чому зараз вибір.
 *
 * Найближчий набір називається, лише коли він один: два однаково близькі — це
 * вгадування, і тоді чесніше сказати «свій вибір». Двійники — набори з рівно
 * тим самим вибором — нічиєї не дають: це один набір під двома назвами, і
 * називається перший, як і для точного збігу.
 */
export function standingOf(presets: ProfilePreset[], value: Choices): Standing {
  let best: { preset: ProfilePreset; diff: string[] } | null = null;
  let tied = false;

  for (const preset of presets) {
    const diff = diffOf(preset, value);
    if (diff.length === 0) return { kind: "exact", preset };

    if (!best || diff.length < best.diff.length) {
      best = { preset, diff };
      tied = false;
    } else if (diff.length === best.diff.length && diffOf(preset, best.preset.profiles).length > 0) {
      tied = true;
    }
  }

  return best && !tied && best.diff.length <= NEAR ? { kind: "near", ...best } : { kind: "own" };
}

/**
 * Чому набір тут не застосувати — перше знайдене заперечення.
 *
 * Перше, а не всі: у рядку вміщається одна причина, а решта з'явиться, щойно
 * цю виправлять. Правило те саме, що для окремої моделі в списку, бо воно одне.
 */
export function unfitOf(preset: ProfilePreset, payload: ProfilesPayload): string | null {
  for (const [key, want] of Object.entries(preset.profiles)) {
    const title = payload.titles[key] ?? key;
    const model = payload.models.find((m) => m.provider === want.provider && m.id === want.model);
    if (!model) return `${title}: моделі ${want.model} немає в каталозі`;

    const why = fits(model, payload.abilities[key] ?? "text");
    if (why) return `${title}: ${why}`;

    const provider = payload.providers.find((p) => p.id === want.provider);
    if (provider && provider.needsKey && !provider.ready) return `${provider.title}: немає ключа`;
  }
  return null;
}

/** Платні моделі набору — про них питають раз на весь набір, а не на кожен крок. */
export function paidIn(preset: ProfilePreset, payload: ProfilesPayload): ModelInfo[] {
  const seen = new Map<string, ModelInfo>();
  for (const want of Object.values(preset.profiles)) {
    const model = payload.models.find((m) => m.provider === want.provider && m.id === want.model);
    if (model?.confirm) seen.set(`${model.provider}:${model.id}`, model);
  }
  return [...seen.values()];
}

/**
 * Набір, який можна підставити у вибір сам, без жодного натискання.
 *
 * Лише придатний і без платних моделей: про платну питають щоразу, коли її
 * обирають, і набір, що з'являється у формі сам, цього питання не обійде.
 * Прибраний чи зламаний набір — `null`, і вибір лишається типовим.
 */
export function standingPreset(
  payload: ProfilesPayload | undefined,
  id: string | null,
): ProfilePreset | null {
  const preset = id ? payload?.presets.find((p) => p.id === id) : undefined;
  if (!payload || !preset) return null;
  if (unfitOf(preset, payload) || paidIn(preset, payload).length > 0) return null;
  return preset;
}

/** Інший набір із рівно таким самим вибором: два однакові — це один, названий двічі. */
export const twinOf = (presets: ProfilePreset[], value: Choices, except?: string | null) =>
  presets.find((p) => p.id !== except && diffOf(p, value).length === 0) ?? null;

/** Інший набір із такою самою назвою — у списку їх було б не розрізнити. */
export function namesakeOf(presets: ProfilePreset[], label: string, except?: string | null) {
  const want = label.trim().toLocaleLowerCase("uk");
  if (!want) return null;
  return presets.find((p) => p.id !== except && p.label.trim().toLocaleLowerCase("uk") === want) ?? null;
}

/** Назви видів — з малої літери, як частина речення: «змінено: мініатюра». */
export const stepsOf = (keys: string[], payload: ProfilesPayload): string =>
  keys
    .map((key) => {
      const title = payload.titles[key] ?? key;
      return title.charAt(0).toLocaleLowerCase("uk") + title.slice(1);
    })
    .join(", ");

/** Коротке ім'я моделі: без префікса автора, з якого OpenRouter починає id. */
const shortModel = (id: string) => id.slice(id.lastIndexOf("/") + 1);

/**
 * Що в наборі — одним рядком, для набору без підпису.
 *
 * Згруповано за моделлю, а не за кроком: «opus — сценарій, сцени; sonnet —
 * мініатюра, опис для YouTube» читається швидше за чотири пари «крок — модель».
 */
export function summaryOf(preset: ProfilePreset, payload: ProfilesPayload): string {
  const groups = new Map<string, string[]>();
  for (const key of Object.keys(payload.profiles)) {
    const choice = preset.profiles[key];
    if (!choice) continue;
    const name = shortModel(choice.model);
    groups.set(name, [...(groups.get(name) ?? []), key]);
  }

  if (groups.size === 1) return `${[...groups.keys()][0]} на всіх кроках`;
  return [...groups].map(([name, keys]) => `${name} — ${stepsOf(keys, payload)}`).join("; ");
}

/** Повний розклад набору: крок, провайдер, модель, глибина — підказкою при наведенні. */
export function breakdownOf(preset: ProfilePreset, payload: ProfilesPayload): string {
  return Object.keys(payload.profiles)
    .flatMap((key) => {
      const choice = preset.profiles[key];
      if (!choice) return [];
      const provider = payload.providers.find((p) => p.id === choice.provider)?.title ?? choice.provider;
      const effort = choice.effort ? ` · ${choice.effort}` : "";
      return [`${payload.titles[key] ?? key}: ${provider} · ${choice.model}${effort}`];
    })
    .join("\n");
}
