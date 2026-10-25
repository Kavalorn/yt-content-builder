/**
 * Звук частин озвучки по частинах — те саме, що `qwen3tts/audio.py` робить із
 * чанками локальної моделі: гучність за BS.1770, обрізка тиші по краях, краї
 * стику, найдовша пауза всередині й висота голосу. Чистий DSP над float32-моно.
 *
 * Чого тут немає: лімітера true peak. На -23 LUFS у голосу лишається запас під
 * піки, і в локальній озвучці лімітер «у нормі не задіяний», — тож замість нього
 * страховка: пік вище стелі опускає всю частину.
 */

type Biquad = { b: [number, number, number]; a: [number, number, number] };

/** Ціль гучності й стеля піку — як у чанків локальної озвучки (`chunk_lufs`, `chunk_tp_dbtp`). */
export const LOUDNESS = { target: -23, ceilingDb: -1 } as const;

/**
 * Краї стику. Заміряно на внутрішніх межах речень голосу локальної озвучки:
 * кінець речення на 5.07 LU тихіший за середнє, початок — на 2.43 LU гучніший.
 * Частина ж починається на повній енергії й закінчується затуханням, і на
 * стику без корекції чути «крик».
 */
export const SEAM = { pre: -5.07, post: 2.43, win: 0.5, taper: 0.7, maxDb: 8, iters: 6 } as const;

const TRIM = { topDb: 38, padMs: 30, frame: 2048, hop: 512 } as const;
const SILENCE = { topDb: 40, frame: 1024, hop: 256 } as const;
const FADE_MS = 8;
const PITCH = { fmin: 60, fmax: 400, rate: 8000, window: 512, threshold: 0.15, gateDb: 30 } as const;

const fromDb = (db: number) => 10 ** (db / 20);

/**
 * K-weighting під цю частоту: high-shelf + RLB high-pass, коефіцієнти як у
 * libebur128 — на 48 кГц вони збігаються з таблицею BS.1770. `qwen3tts` будує
 * полицю за RBJ із тими самими параметрами, і на 1 кГц та дає на 0.26 дБ менше;
 * на склейку це не впливає, але міряти тут краще за стандартом.
 */
function kFilters(sr: number): [Biquad, Biquad] {
  const Q = 0.7071752369554196;
  let K = Math.tan((Math.PI * 1681.974450955533) / sr);
  const Vh = 10 ** (3.999843853973347 / 20);
  const Vb = Vh ** 0.4996667741545416;
  const a0 = 1 + K / Q + K * K;
  const shelf: Biquad = {
    b: [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0],
    a: [1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0],
  };
  const Q2 = 0.5003270373238773;
  K = Math.tan((Math.PI * 38.13547087602444) / sr);
  const a2 = 1 + K / Q2 + K * K;
  const highpass: Biquad = {
    b: [1, -2, 1],
    a: [1, (2 * (K * K - 1)) / a2, (1 - K / Q2 + K * K) / a2],
  };
  return [shelf, highpass];
}

function filter(x: ArrayLike<number>, { b, a }: Biquad): Float64Array {
  const [b0, b1, b2] = b.map((v) => v / a[0]) as [number, number, number];
  const a1 = a[1] / a[0];
  const a2 = a[2] / a[0];
  const y = new Float64Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    const out = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = out;
    y[i] = out;
  }
  return y;
}

/** RMS кадрів `frame` з кроком `hop` — через префіксні суми, бо частина — це мільйони відліків. */
function frameRms(x: Float32Array, frame: number, hop: number): Float64Array {
  const pre = new Float64Array(x.length + 1);
  for (let i = 0; i < x.length; i++) pre[i + 1] = pre[i]! + x[i]! * x[i]!;
  const count = x.length <= frame ? 1 : 1 + Math.floor((x.length - frame) / hop);
  const out = new Float64Array(count);
  for (let k = 0; k < count; k++) {
    const start = k * hop;
    const end = Math.min(x.length, start + frame);
    out[k] = Math.sqrt((pre[end]! - pre[start]!) / Math.max(1, end - start));
  }
  return out;
}

function peakOf(x: Float32Array): number {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  return peak;
}

/** Не `Math.max(...a)`: на десятихвилинній частині кадрів понад сто тисяч, а це вже аргументи функції. */
function maxOf(a: Float64Array): number {
  let max = 0;
  for (const v of a) max = Math.max(max, v);
  return max;
}

function scaled(x: Float32Array, gain: number): Float32Array {
  const y = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) y[i] = x[i]! * gain;
  return y;
}

export class SpeechSignal {
  static duration(x: Float32Array, sr: number): number {
    return x.length / sr;
  }

  /** Integrated loudness з гейтингом BS.1770: тиша й паузи результат не занижують. */
  static lufs(x: Float32Array, sr: number): number {
    const [shelf, highpass] = kFilters(sr);
    const y = filter(filter(x, shelf), highpass);
    const block = Math.round(0.4 * sr);
    const step = Math.round(0.1 * sr);
    if (y.length < block) return -Infinity;

    const pre = new Float64Array(y.length + 1);
    for (let i = 0; i < y.length; i++) pre[i + 1] = pre[i]! + y[i]! * y[i]!;
    const count = 1 + Math.floor((y.length - block) / step);
    const z = new Float64Array(count);
    for (let k = 0; k < count; k++) z[k] = (pre[k * step + block]! - pre[k * step]!) / block;

    const level = (power: number) => -0.691 + 10 * Math.log10(Math.max(power, 1e-30));
    const mean = (keep: (power: number) => boolean) => {
      let sum = 0;
      let n = 0;
      for (const power of z) {
        if (keep(power)) {
          sum += power;
          n++;
        }
      }
      return n ? sum / n : null;
    };
    const loud = mean((p) => level(p) > -70);
    if (loud === null) return -Infinity;
    const gate = level(loud) - 10;
    const gated = mean((p) => level(p) > -70 && level(p) > gate);
    return gated === null ? -Infinity : level(gated);
  }

  /** Тиша по краях геть — із запасом у 30 мс, щоб не з'їсти приголосні. */
  static trim(x: Float32Array, sr: number): Float32Array {
    if (!x.length) return x;
    const rms = frameRms(x, TRIM.frame, TRIM.hop);
    const floor = maxOf(rms) * fromDb(-TRIM.topDb);
    const first = rms.findIndex((v) => v > floor);
    if (first === -1) return x;
    const last = rms.findLastIndex((v) => v > floor);
    const pad = Math.round((sr * TRIM.padMs) / 1000);
    const start = Math.max(0, first * TRIM.hop - pad);
    const end = Math.min(x.length, last * TRIM.hop + TRIM.frame + pad);
    return x.subarray(start, end);
  }

  /** Мікро-фейди — щоб на стиках не клацало. */
  static fade(x: Float32Array, sr: number, ms = FADE_MS): Float32Array {
    const n = Math.min(Math.round((sr * ms) / 1000), Math.floor(x.length / 2));
    if (n <= 0) return x;
    const y = Float32Array.from(x);
    for (let i = 0; i < n; i++) {
      const w = n === 1 ? 1 : i / (n - 1);
      y[i]! *= w;
      y[y.length - 1 - i]! *= w;
    }
    return y;
  }

  /** До цільової гучності одним множником; пік вище стелі опускає всю частину. */
  static normalize(x: Float32Array, sr: number): Float32Array {
    let mean = 0;
    for (const v of x) mean += v;
    mean /= Math.max(1, x.length);
    const centered = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) centered[i] = x[i]! - mean;

    const now = SpeechSignal.lufs(centered, sr);
    if (!Number.isFinite(now)) return centered;
    const gain = fromDb(LOUDNESS.target - now);
    const ceiling = fromDb(LOUDNESS.ceilingDb);
    const peak = peakOf(centered) * gain;
    return scaled(centered, peak > ceiling ? (gain * ceiling) / peak : gain);
  }

  /**
   * Нормалізує частину й підводить її краї до рівнів межі речення (`SEAM`).
   * `head`/`tail` = false — справжні краї запису: початок першої частини й
   * кінець останньої. Нормалізація стоїть усередині ітерацій — інакше рівень
   * країв рахувався б від гучності, якої вже немає.
   */
  static shapeEdges(x: Float32Array, sr: number, { head, tail }: { head: boolean; tail: boolean }): Float32Array {
    let y = SpeechSignal.normalize(x, sr);
    const n = y.length;
    const win = Math.round(SEAM.win * sr);
    const taper = Math.round(SEAM.taper * sr);
    if (!(head || tail) || n < 2 * (win + taper) + 1) return y;

    // Підйом краю: стала на `win`, далі косинусом до нуля за `taper`.
    const ramp = Float64Array.from({ length: taper }, (_, k) => 0.5 * (1 + Math.cos((Math.PI * k) / (taper - 1))));
    const apply = (headDb: number, tailDb: number) => {
      const out = Float32Array.from(x);
      if (head) {
        for (let i = 0; i < win; i++) out[i]! *= fromDb(headDb);
        for (let k = 0; k < taper; k++) out[win + k]! *= fromDb(headDb * ramp[k]!);
      }
      if (tail) {
        for (let i = n - win; i < n; i++) out[i]! *= fromDb(tailDb);
        for (let k = 0; k < taper; k++) out[n - win - 1 - k]! *= fromDb(tailDb * ramp[k]!);
      }
      return out;
    };

    const gain = [0, 0];
    for (let iter = 0; iter < SEAM.iters; iter++) {
      const whole = SpeechSignal.lufs(y, sr);
      if (!Number.isFinite(whole)) return y;
      const edges: [boolean, number, Float32Array][] = [
        [head, SEAM.post, y.subarray(0, win)],
        [tail, SEAM.pre, y.subarray(n - win)],
      ];
      edges.forEach(([on, target, part], i) => {
        if (!on) return;
        const now = SpeechSignal.lufs(part, sr);
        if (!Number.isFinite(now)) return;
        const want = gain[i]! + (whole + target - now);
        gain[i] = Math.min(SEAM.maxDb, Math.max(-SEAM.maxDb, want));
      });
      y = SpeechSignal.normalize(apply(gain[0]!, gain[1]!), sr);
    }
    return y;
  }

  /** Найдовша пауза всередині, с. Довга — модель «зависла». */
  static longestInnerSilence(x: Float32Array, sr: number): number {
    if (x.length < sr / 4) return 0;
    const rms = frameRms(x, SILENCE.frame, SILENCE.hop);
    const floor = maxOf(rms) * fromDb(-SILENCE.topDb);
    let longest = 0;
    let run = 0;
    let spoken = false;
    for (const v of rms) {
      if (v > floor) {
        if (spoken) longest = Math.max(longest, run);
        spoken = true;
        run = 0;
      } else if (spoken) {
        run++;
      }
    }
    return (longest * SILENCE.hop) / sr;
  }

  /** Частка відліків на межі |x| ≥ 0.999 — постачальник віддав перевантажений звук. */
  static clipRatio(x: Float32Array): number {
    if (!x.length) return 0;
    let n = 0;
    for (const v of x) if (Math.abs(v) >= 0.999) n++;
    return n / x.length;
  }

  /**
   * Медіанна висота голосу, Гц; 0 — тон не визначився. YIN на ~8 кГц по
   * кадрах із голосом: тиха решта кадрів і кадри без чіткого періоду не
   * рахуються. Потрібна для порівняння, а не для абсолютного числа: частини
   * міряються тим самим способом, що й еталон.
   */
  static medianF0(x: Float32Array, sr: number): number {
    if (x.length < sr / 2) return 0;
    const factor = Math.max(1, Math.floor(sr / PITCH.rate));
    const rate = sr / factor;
    // Зменшення частоти усередненням — грубий фільтр, але для тону 60–400 Гц досить.
    const y = new Float32Array(Math.floor(x.length / factor));
    for (let i = 0; i < y.length; i++) {
      let sum = 0;
      for (let j = 0; j < factor; j++) sum += x[i * factor + j]!;
      y[i] = sum / factor;
    }

    const W = PITCH.window;
    const minLag = Math.floor(rate / PITCH.fmax);
    const maxLag = Math.ceil(rate / PITCH.fmin);
    const span = W + maxLag + 1;
    if (y.length < span) return 0;

    const rms = frameRms(y, W, W);
    const gate = maxOf(rms) * fromDb(-PITCH.gateDb);
    const d = new Float64Array(maxLag + 2);
    const cmnd = new Float64Array(maxLag + 2);
    const found: number[] = [];

    for (let frame = 0; frame * W + span <= y.length; frame++) {
      if ((rms[frame] ?? 0) < gate) continue;
      const s = frame * W;
      let running = 0;
      cmnd[0] = 1;
      for (let tau = 1; tau <= maxLag + 1; tau++) {
        let sum = 0;
        for (let j = 0; j < W; j++) {
          const diff = y[s + j]! - y[s + j + tau]!;
          sum += diff * diff;
        }
        d[tau] = sum;
        running += sum;
        cmnd[tau] = running > 0 ? (sum * tau) / running : 1;
      }
      let tau = minLag;
      while (tau <= maxLag && cmnd[tau]! >= PITCH.threshold) tau++;
      if (tau > maxLag) continue;
      while (tau + 1 <= maxLag && cmnd[tau + 1]! < cmnd[tau]!) tau++;
      // Парабола через сусідів уточнює період між цілими відліками.
      const [a, b, c] = [cmnd[tau - 1]!, cmnd[tau]!, cmnd[tau + 1]!];
      const bend = a - 2 * b + c;
      const exact = bend > 0 ? tau + (a - c) / (2 * bend) : tau;
      const f0 = rate / exact;
      if (f0 > PITCH.fmin && f0 < PITCH.fmax) found.push(f0);
    }
    if (!found.length) return 0;
    found.sort((p, q) => p - q);
    const mid = found.length >> 1;
    return found.length % 2 ? found[mid]! : (found[mid - 1]! + found[mid]!) / 2;
  }

  /** Різниця висоти в півтонах — саме в них це чути. */
  static semitones(f0: number, ref: number): number {
    return f0 > 0 && ref > 0 ? 12 * Math.log2(f0 / ref) : 0;
  }

  /** 16-бітні відліки для WAV. */
  static pcm16(x: Float32Array): Buffer {
    const out = Buffer.alloc(x.length * 2);
    for (let i = 0; i < x.length; i++) {
      const v = Math.max(-1, Math.min(1, x[i]!));
      out.writeInt16LE(Math.round(v * 32767), i * 2);
    }
    return out;
  }
}
