import type { SortBin, SortItem } from "../../shared/SortBins";

/**
 * Example themes for the Xbox sorting job. The study says only that the
 * themes were fixed by the researchers in advance; these names are stand-ins,
 * and the screen labels them as examples wherever the Xbox bins appear.
 */
export const THEMES: SortBin[] = [
  { label: "Performance", icon: "cpu" },
  { label: "Connectivity", icon: "globe" },
  { label: "Gameplay", icon: "target" },
  { label: "Pricing", icon: "dollar" },
  { label: "Bugs", icon: "alert" },
];

export const REVIEWS: SortItem[] = [
  { tag: "Steam review", text: "Lag spikes every match since the patch.", bin: 1, p: 0.86 },
  { tag: "Survey answer", text: "Too many microtransactions.", bin: 3, p: 0.93 },
  { tag: "Post on X", text: "game crashes on the loading screen", bin: 4, p: 0.88 },
  { tag: "Steam review", text: "Frame rate tanks in big fights.", bin: 0, p: 0.9 },
  { tag: "Survey answer", text: "The new boss fight is brilliant.", bin: 2, p: 0.84 },
  { tag: "Post on X", text: "can't connect to the launch stream event", bin: 1, p: 0.81 },
  { tag: "Steam review", text: "Season pass is not worth it.", bin: 3, p: 0.89 },
  { tag: "Survey answer", text: "Stutters on my older GPU.", bin: 0, p: 0.87 },
];
