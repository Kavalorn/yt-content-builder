/**
 * Паралельно, але не більше `size` разом. Перша відмова зупиняє роздачу
 * нових: якщо сервіс сказав «API вимкнено», решта запитів почує те саме.
 */
export class ParallelPool {
  static async run<T>(items: T[], size: number, work: (item: T, index: number) => Promise<void>): Promise<void> {
    let next = 0;
    let failed = false;
    const lane = async () => {
      while (!failed && next < items.length) {
        const index = next++;
        try {
          await work(items[index]!, index);
        } catch (error) {
          failed = true;
          throw error;
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(size, items.length) }, lane));
  }
}
