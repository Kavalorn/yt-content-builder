/**
 * Готові описи під ACE-Step.
 *
 * Кожен опис — це не «жанр узагалі», а жанр, притиснутий під голос: без вокалу,
 * без соло-мелодії, що сперечається з мовою, без драматичних заходів і зривів
 * гучності. Модель слухняно робить те, що просять, тож усі заборони виписані
 * прямо — саме вони й відрізняють підкладку від музики, яку слухають окремо.
 *
 * Опис складається з трьох частин: основа жанру, відмінність варіанта і спільний
 * хвіст заборон. Так шість варіантів жанру лишаються справді одним жанром, а
 * правка спільної частини не вимагає переписати шістдесят рядків. Готовий текст
 * у формі однаково доступний для правки — це заготовка, а не константа.
 */

export type Variant = {
  id: string;
  label: string;
  bpm: number;
  /** Чим цей варіант відрізняється від решти в жанрі. */
  add: string;
};

export type Genre = {
  id: string;
  label: string;
  base: string;
  variants: Variant[];
};

const UNDER_VOICE =
  "no vocals, no lead melody, no drops, no dramatic climax, restrained dynamics, " +
  "spacious mix, sits under a spoken voice";

export const GENRES: Genre[] = [
  {
    id: "ambient",
    label: "Ембієнт",
    base: "ambient electronic underscore, soft evolving synth pads, subtle low-passed pulse, minimal arrangement",
    variants: [
      { id: "still", label: "нерухомий", bpm: 66, add: "very quiet and still, long sustained tones, almost no movement" },
      { id: "dark", label: "темний", bpm: 68, add: "dark low register, dim analog filtering, brooding and heavy" },
      { id: "warm", label: "теплий", bpm: 74, add: "warm tape-saturated pads, gentle major harmony, comforting" },
      { id: "pulse", label: "пульс", bpm: 80, add: "steady muted pulse, soft filtered sixteenth-note motion" },
      { id: "glass", label: "скляний", bpm: 72, add: "glassy high partials, bell-like overtones, cool and clean" },
      { id: "tide", label: "хвилі", bpm: 70, add: "slow tidal swells, breathing volume, wide stereo drift" },
    ],
  },
  {
    id: "cyber",
    label: "Кібер",
    base: "dark minimal cyber-tech ambient, underground hacker atmosphere, subtle digital textures, deep muted bass drone",
    variants: [
      { id: "glitch", label: "глітч", bpm: 70, add: "sparse glitch details, granular stutter, faint computer-like tones" },
      { id: "neon", label: "неон", bpm: 76, add: "cold neon synth arpeggio far back in the mix, wet reverb" },
      { id: "server", label: "серверна", bpm: 64, add: "machine room hum, low fan-like noise floor, industrial calm" },
      { id: "noir", label: "нуар", bpm: 68, add: "noir mood, distant detuned pad, rain-like textures" },
      { id: "tracker", label: "трекер", bpm: 82, add: "quiet pulsing electronic rhythm, tight muted percussion" },
      { id: "cipher", label: "шифр", bpm: 60, add: "sparse pinging tones like data packets, wide empty space" },
    ],
  },
  {
    id: "lofi",
    label: "Лоу-фай",
    base: "lo-fi chillhop instrumental, dusty tape saturation, warm vinyl crackle, laid-back muted drums",
    variants: [
      { id: "rhodes", label: "родес", bpm: 78, add: "soft rhodes chords, gentle upright bass, cozy and unhurried" },
      { id: "jazz", label: "джаз", bpm: 84, add: "loose jazzy guitar comping, brushed snare, late cafe mood" },
      { id: "tape", label: "касета", bpm: 72, add: "heavily wobbled tape, pitch drift, nostalgic haze" },
      { id: "rain", label: "дощ", bpm: 74, add: "rain and room noise underneath, sleepy and slow" },
      { id: "soul", label: "вініл", bpm: 80, add: "sampled soul chords, filtered vinyl loop feel" },
      { id: "nodrums", label: "без барабанів", bpm: 70, add: "no drums at all, only keys, pads and crackle" },
    ],
  },
  {
    id: "suspense",
    label: "Саспенс",
    base: "cinematic tension underscore, low sustained strings, uneasy and patient",
    variants: [
      { id: "heart", label: "пульс", bpm: 60, add: "slow pulsing sub bass like a low heartbeat" },
      { id: "metal", label: "метал", bpm: 56, add: "distant metallic textures, bowed cymbal scrapes" },
      { id: "case", label: "розслідування", bpm: 66, add: "restless low string ostinato, procedural and cold" },
      { id: "dread", label: "жах", bpm: 52, add: "airy dissonant clusters, creeping high harmonics" },
      { id: "rise", label: "наростання", bpm: 72, add: "slowly rising unresolved tension, tight tremolo strings" },
      { id: "hush", label: "тиша", bpm: 48, add: "extremely sparse, long silences between low notes" },
    ],
  },
  {
    id: "strings",
    label: "Струнні",
    base: "documentary string underscore, warm sustained cello and violas, slow harmonic movement",
    variants: [
      { id: "think", label: "роздум", bpm: 66, add: "thoughtful and human, sparse felt piano notes between phrases" },
      { id: "hope", label: "світло", bpm: 72, add: "hopeful major resolution, gentle rising lines" },
      { id: "grief", label: "жаль", bpm: 58, add: "melancholic minor harmony, soft solo cello" },
      { id: "chamber", label: "камерний", bpm: 64, add: "small chamber ensemble, intimate close microphones" },
      { id: "wide", label: "широкий", bpm: 70, add: "wide orchestral bed, distant horns, cinematic air" },
      { id: "pizz", label: "піцикато", bpm: 80, add: "light pizzicato motion under the pads, curious and dry" },
    ],
  },
  {
    id: "synthwave",
    label: "Синтвейв",
    base: "restrained retro synthwave underscore, analog saw pads, eighties neon mood",
    variants: [
      { id: "arp", label: "арпеджіо", bpm: 84, add: "soft arpeggiated sequence, tape delay, steady and hypnotic" },
      { id: "drive", label: "нічна траса", bpm: 88, add: "muted gated drums far back, driving bass pulse" },
      { id: "blue", label: "меланхолія", bpm: 76, add: "minor chords, chorused electric piano, wistful" },
      { id: "vhs", label: "вінтаж", bpm: 80, add: "vhs wobble, dusty reverb, faded and warm" },
      { id: "grim", label: "похмурий", bpm: 72, add: "dark analog bass, cold detuned pads, dystopian" },
      { id: "gate", label: "гейт", bpm: 92, add: "gated pad rhythm, sidechained motion, airy and light" },
    ],
  },
  {
    id: "piano",
    label: "Піаніно",
    base: "sparse felt piano underscore, soft hammer noise, long natural decay, quiet room reverb",
    variants: [
      { id: "close", label: "інтим", bpm: 68, add: "intimate and unhurried, single notes with long space" },
      { id: "minor", label: "мінор", bpm: 62, add: "slow minor progression, weighty and reflective" },
      { id: "etude", label: "етюд", bpm: 76, add: "gentle repeating figure, minimalist and even" },
      { id: "prepared", label: "препароване", bpm: 58, add: "prepared piano, muted damped strings, dry and odd" },
      { id: "pad", label: "зі струнними", bpm: 70, add: "quiet string pad underneath, warm and wide" },
      { id: "morning", label: "ранок", bpm: 72, add: "bright open voicings, calm optimistic mood" },
    ],
  },
  {
    id: "drone",
    label: "Дрон",
    base: "dark industrial drone bed, deep evolving low frequencies, heavy and static, almost no rhythm",
    variants: [
      { id: "metal", label: "метал", bpm: 55, add: "slow metallic resonances, distant struck steel" },
      { id: "wind", label: "вітер", bpm: 50, add: "wind-like filtered noise, cold and empty" },
      { id: "hum", label: "гул", bpm: 58, add: "electrical hum, tight low oscillation, oppressive" },
      { id: "decay", label: "радіація", bpm: 52, add: "granular noise textures, crackling geiger-like details" },
      { id: "cathedral", label: "собор", bpm: 54, add: "enormous reverb tail, choir-like filtered overtones" },
      { id: "earth", label: "земля", bpm: 48, add: "sub-bass tectonic movement, felt more than heard" },
    ],
  },
  {
    id: "uplift",
    label: "Світлий ритм",
    base: "light optimistic instrumental bed, clean modern production, forward-moving",
    variants: [
      { id: "pluck", label: "плак", bpm: 90, add: "soft plucked synths, warm bass, gentle four-on-the-floor kick" },
      { id: "corp", label: "діловий", bpm: 96, add: "clean muted guitar, steady claps, confident and neutral" },
      { id: "house", label: "хаус", bpm: 100, add: "deep house groove, filtered chords, easy motion" },
      { id: "acoustic", label: "акустика", bpm: 86, add: "acoustic guitar arpeggio, light shaker, friendly" },
      { id: "sunrise", label: "ранок", bpm: 92, add: "bright airy pads over soft kick, hopeful start" },
      { id: "easy", label: "легкий", bpm: 84, add: "very light percussion, mellow keys, unobtrusive" },
    ],
  },
  {
    id: "space",
    label: "Космос",
    base: "wide shimmering space ambient, granular reverb clouds, weightless and vast",
    variants: [
      { id: "shimmer", label: "шимер", bpm: 62, add: "shimmer reverb, slowly swelling pads, luminous" },
      { id: "orbit", label: "орбіта", bpm: 58, add: "slow circular motion, soft filtered sweeps" },
      { id: "stars", label: "зорі", bpm: 66, add: "distant bell-like tones, sparse twinkling details" },
      { id: "void", label: "порожнеча", bpm: 50, add: "near-silence, immense space, single sustained tone" },
      { id: "signal", label: "сигнал", bpm: 70, add: "faint radio blips, lonely pulsing beacon" },
      { id: "nebula", label: "туманність", bpm: 54, add: "dense evolving cloud of harmonics, warm and thick" },
    ],
  },
];

/** Готовий опис для варіанта — основа жанру, відмінність, спільні заборони. */
export const promptOf = (genre: Genre, variant: Variant) =>
  `${genre.base}, ${variant.add}, ${UNDER_VOICE}`;

/** Який пресет зараз у полі, якщо це взагалі пресет. */
export function findPreset(prompt: string): { genre: Genre; variant: Variant } | null {
  for (const genre of GENRES) {
    for (const variant of genre.variants) {
      if (promptOf(genre, variant) === prompt) return { genre, variant };
    }
  }
  return null;
}
