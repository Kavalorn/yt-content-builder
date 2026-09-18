import type { LedgerItem } from "../../shared/Ledger";

/**
 * The seven things a training run needs before it counts as reproducible.
 *
 * This list is the spine of the film: act 1 writes it down as the price of
 * rebuilding one run, and act 15 hands back the same seven entries as the
 * thing you should be logging. Keeping one array means the closing scene is
 * recognisably the opening scene rather than a similar-looking list, which is
 * the entire payoff — the viewer is supposed to notice they have seen it
 * before and that nothing on it was about deployment.
 */
export const RECEIPT: LedgerItem[] = [
  { label: "The exact code commit", sub: "hash, not branch" },
  { label: "The exact data version", sub: "filtered and sampled how" },
  { label: "Every hyperparameter", sub: "all of them" },
  { label: "The random seeds", sub: "" },
  { label: "The environment", sub: "down to library versions" },
  { label: "The metrics", sub: "defined, and on which split" },
  { label: "The artifacts", sub: "model, plots, predictions" },
];

/** The five lines act 15 asks you to log, in the order the voice lists them. */
export const LOG_THESE: LedgerItem[] = [
  { label: "Code version", sub: "or commit hash" },
  { label: "Data version", sub: "schema, and how it was sampled" },
  { label: "Hyperparameters", sub: "seeds, and environment" },
  { label: "Metrics", sub: "defined, with the evaluation split" },
  { label: "Artifacts", sub: "models, plots, predictions, diagnostics" },
];
