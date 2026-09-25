/**
 * Черга до відеокарти: двоє одночасно не працюють удвічі швидше — вони обидва
 * падають, бо ваги не влазять у пам'ять разом. Хто став раніше, той і піде першим.
 * Порядок тримає ланцюжок обіцянок: кожен наступний чекає на попереднього.
 */
export class GpuLock {
  private tail: Promise<void> = Promise.resolve();
  private current: string | null = null;
  private queued = 0;

  /** `null` — карта вільна. */
  holder(): string | null {
    return this.current;
  }

  /** Скільки чекають, не рахуючи того, хто працює. */
  waiting(): number {
    return this.queued;
  }

  /** Повертає функцію звільнення — кликати її треба у `finally`. */
  async acquire(who: string): Promise<() => void> {
    const previous = this.tail;
    let release!: () => void;
    this.tail = new Promise<void>((resolve) => {
      release = resolve;
    });

    this.queued += 1;
    await previous;
    this.queued -= 1;
    this.current = who;

    let freed = false;
    return () => {
      if (freed) return;
      freed = true;
      this.current = null;
      release();
    };
  }
}
