/**
 * Every figure the narration speaks, in one place.
 *
 * The canonical copy — with the wording each number is spoken in, and the
 * reason it is allowed on screen at all — is
 * `public/resources/yt-video-qwen-3.8/data/key-numbers.json`. That file cannot
 * be imported (the project has no `resolveJsonModule`, and the other four films
 * keep their JSON as reference rather than as a module), so this is the typed
 * mirror the scenes actually read.
 *
 * **Do not add a number here that the voice does not say.** The audio is
 * recorded and fixed; the screen has no second source. The one exception is the
 * VRAM arithmetic, which is derived on screen from `PARAMS` and a bytes-per-
 * parameter figure, and is therefore checkable by the viewer while watching.
 * See `public/resources/yt-video-qwen-3.8/FACT-CHECK.md`.
 */

export const MODEL = "Qwen 3.8 27B";
export const PARAMS = "28B";
export const PREDECESSOR = "Qwen 3.6 27B";
export const LICENSE = "Apache 2.0";

export const FLAGSHIP = "Qwen 3.8 Max";
export const FLAGSHIP_PARAMS = "2.4T";
export const PRICE_IN = 2;
export const PRICE_OUT = 6;

export const CONTEXT_SHORT = "262K";
export const CONTEXT_LONG = "262,000";
export const CONTEXT_MAX = "1M";

export const SWE_BENCH = 61.7;

/** GB of weights at each precision — `PARAMS` × bytes per parameter. */
export const BF16_GB = 56;
export const FP8_GB = 28;
export const Q4_GB_LOW = 14;
export const Q4_GB_HIGH = 17;

/** The card classes each precision lands on. */
export const CLASS_BF16 = 80;
export const CLASS_FP8 = 48;
export const CLASS_Q4 = 24;

export const FLOOR_LOW = 16;
export const FLOOR_HIGH = 24;
