import { C } from "../../shared/theme";

/**
 * Where the tool's data ends up living. This is the single axis act 5 makes
 * explicit ("where does the storage backend live"), and once it is stated the
 * whole rest of the film is colour-coded by it and needs no legend again:
 *
 *   yours      → C.neon    runs on your infrastructure, you keep the metadata
 *   theirs     → C.qwen    a hosted product, your metadata leaves the building
 *   foundation → C.minimax underneath the stack entirely — not an MLOps tool
 *
 * `foundation` is deliberately neither of the other two and deliberately not
 * `C.danger`: act 13 spends a minute insisting Docker and Kubernetes are not
 * broken and not competitors, they are a different layer.
 */
export type Hosting = "yours" | "theirs" | "foundation";

export const HOSTING_COLOR: Record<Hosting, string> = {
  yours: C.neon,
  theirs: C.qwen,
  foundation: C.minimax,
};

export type Tool = {
  /** As the narration pronounces it. */
  name: string;
  hosting: Hosting;
  /** One word the viewer can carry to the recap. */
  role: string;
  accent: string;
};

const tool = (name: string, hosting: Hosting, role: string): Tool => ({
  name,
  hosting,
  role,
  accent: HOSTING_COLOR[hosting],
});

export const TOOLS = {
  mlflow: tool("MLflow", "yours", "Components"),
  wandb: tool("Weights & Biases", "theirs", "Visualization"),
  neptune: tool("Neptune", "theirs", "Structure"),
  aim: tool("Aim", "yours", "Lightweight"),
  dvc: tool("DVC", "yours", "Git for data"),
  clearml: tool("ClearML", "yours", "Combined"),
  kubeflow: tool("Kubeflow", "yours", "Kubernetes"),
  vertex: tool("Vertex AI", "theirs", "Google Cloud"),
  sagemaker: tool("SageMaker", "theirs", "AWS"),
  azureml: tool("Azure ML", "theirs", "Microsoft"),
  feast: tool("Feast", "yours", "Feature store"),
  bentoml: tool("BentoML", "yours", "Serving"),
  evidently: tool("Evidently AI", "yours", "Monitoring"),
  fiddler: tool("Fiddler", "theirs", "Monitoring"),
  docker: tool("Docker", "foundation", "Environment"),
  kubernetes: tool("Kubernetes", "foundation", "Execution"),
} as const;

export type ToolKey = keyof typeof TOOLS;
