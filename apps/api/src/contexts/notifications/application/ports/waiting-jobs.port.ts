import type { StepKey } from "@ycb/contracts";

/** Крок задачі, що стоїть на людині: готовий результат на підтвердження або вибір, без якого не піде. */
export type WaitingStep = {
  jobId: string;
  title: string;
  channelId: string | null;
  step: StepKey;
  status: "waiting" | "awaiting_input";
  /** Коли крок став чекати — разом із задачею й кроком це одна подія: перезапуск дасть нову. */
  since: number;
};

/** Задачі всіх каналів, що чекають людину просто зараз. */
export abstract class WaitingJobs {
  abstract waiting(): WaitingStep[];
}
