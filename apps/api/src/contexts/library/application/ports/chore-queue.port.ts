export type Chore = { id: string; title: string; run: (signal: AbortSignal) => Promise<void> };

/** Черга виробництва для разових робіт бібліотеки: відеокарта одна на всіх. */
export abstract class ChoreQueue {
  /** 0 — працює, далі — місце в черзі; `null` — у черзі немає. */
  abstract slot(id: string): { place: number } | null;
  abstract inFlight(id: string): boolean;
  abstract enqueue(chore: Chore): void;
  /** `false` — робота вже йде, і зняти її з черги не можна. */
  abstract cancel(id: string): boolean;
}
