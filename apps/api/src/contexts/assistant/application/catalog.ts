import type { ModelInfo, Profile, ProviderId, ProviderState } from "@ycb/contracts";
import { PROVIDER_IDS, PROVIDER_TITLES } from "@ycb/contracts";
import { logger } from "../../../platform/logging";
import { sortModels } from "../domain/model-choice";
import { piCatalog } from "../infrastructure/pi/runtime";
import { fromEnv, hasKey, keyHint, maskedKey } from "../infrastructure/providers/keys";
import { claudeModels } from "./claude-models";

/**
 * Каталог моделей одним списком.
 *
 * Дві половини з різних місць: моделі підписки Claude звіряються з самим
 * Claude Code, решта приходить із pi. Назовні різниці немає — панель
 * отримує один список і сама вирішує, як його показати.
 *
 * Якщо pi чомусь не піднявся, каталог не падає, а лишається без чужих моделей:
 * зламаний чужий пакет не має спиняти конвеєр, який і далі вміє працювати на
 * підписці.
 */

export async function catalog(): Promise<ModelInfo[]> {
  let foreign: ModelInfo[] = [];
  try {
    foreign = await piCatalog();
  } catch (error) {
    logger.warn(
      `каталог pi не зібрався (${error instanceof Error ? error.message : String(error)}) — лишаються моделі підписки`,
      "Models",
    );
  }
  return sortModels([...claudeModels(), ...foreign]);
}

/** Стан провайдерів: чи є чим до них ходити. */
export function providers(): ProviderState[] {
  return PROVIDER_IDS.map((id) => {
    const needsKey = id !== "anthropic";
    const ready = hasKey(id);
    return {
      id,
      title: PROVIDER_TITLES[id],
      ready,
      note: needsKey && !ready ? keyHint(id) : null,
      key: maskedKey(id),
      fromEnv: fromEnv(id),
      needsKey,
    };
  });
}

export const providerReady = (id: ProviderId): boolean => hasKey(id);

/** Модель профілю в каталозі; `null` — вибір застарів або провайдер мовчить. */
export async function modelOf(profile: Profile): Promise<ModelInfo | null> {
  const all = await catalog();
  return all.find((m) => m.provider === profile.provider && m.id === profile.model) ?? null;
}
