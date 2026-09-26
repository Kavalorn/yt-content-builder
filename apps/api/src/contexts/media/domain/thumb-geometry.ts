/** VAE стискає у вісім разів, латенти пакуються патчами 2×2 — крок сітки 16 пікселів. */
const PIXELS_PER_TOKEN = 16;
const SEED_RANGE = 0xffffffff;

export class ThumbGeometry {
  /** Округлення сторони вгору до кратної 16 — те саме, що робить пайплайн. */
  static snap(px: number): number {
    return Math.max(PIXELS_PER_TOKEN, Math.ceil(px / PIXELS_PER_TOKEN) * PIXELS_PER_TOKEN);
  }

  /** Час і пам'ять визначають токени, а не пікселі: 2048² учетверо дорожчий за 1024². */
  static tokens(width: number, height: number): number {
    return (ThumbGeometry.snap(width) / PIXELS_PER_TOKEN) * (ThumbGeometry.snap(height) / PIXELS_PER_TOKEN);
  }

  /**
   * Зерна навмання з усього 32-бітного діапазону: сусідні зерна дають сусідній
   * шум і схожі кадри. Заразом імена файлів унікальні без лічильника.
   */
  static randomSeeds(count: number): number[] {
    return Array.from({ length: count }, () => Math.floor(Math.random() * SEED_RANGE));
  }
}
