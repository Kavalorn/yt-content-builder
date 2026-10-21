import { describe, expect, it } from "vitest";
import { RemotionRegistry } from "./remotion-registry";
import { SceneProblems } from "./scene-problem";

/**
 * Що крок сцен вважає поламаним, окрім лінта: композицію, яку не
 * зареєстрували в `Root.tsx`, — і як віддає моделі помилку минулого заходу.
 */

const ROOT = `import "./index.css";
import { Composition } from "remotion";
import { Main as MistralMain } from "./mistral-s-209m/Main";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="MistralS209mModelJustBeatEveryTim"
      component={MistralMain}
      durationInFrames={msSec(MS_TOTAL)}
      fps={MS_FPS}
      width={1920}
      height={1080}
    />
    <Still id="ThumbVoxtral" component={Thumb} width={1280} height={720} />
  </>
);
`;

describe("реєстрація композиції", () => {
  it("знаходить композицію за id, хоч би на якому рядку стояв атрибут", () => {
    expect(RemotionRegistry.registers(ROOT, "MistralS209mModelJustBeatEveryTim")).toBe(true);
  });

  it("не плутає з іншою композицією, кадром мініатюри чи префіксом", () => {
    expect(RemotionRegistry.registers(ROOT, "Voxtral3BeatsWhisperAndScribeV2In")).toBe(false);
    expect(RemotionRegistry.registers(ROOT, "ThumbVoxtral")).toBe(false);
    expect(RemotionRegistry.registers(ROOT, "MistralS209m")).toBe(false);
  });

  it("id у фігурних дужках — теж реєстрація", () => {
    expect(RemotionRegistry.registers(`<Composition id={"Voxtral3"} component={M} />`, "Voxtral3")).toBe(true);
  });
});

describe("проблема для промпту лагодження", () => {
  it("реєстрація — словами, з id", () => {
    expect(SceneProblems.registry("Voxtral3")).toEqual({
      source: "registry",
      text: 'src/Root.tsx has no <Composition id="Voxtral3">, so nothing can render this video.',
    });
  });

  it("помилка кроку — без кольорів термінала", () => {
    const error =
      "кадр «act-01» не рендериться:\n\u001b[33mYou have selected Rspack\u001b[39m \u001b[31m\u001b[41m\u001b[37m Error \u001b[39m Could not find composition";
    expect(SceneProblems.fromStepError(error)).toEqual({
      source: "error",
      text: "кадр «act-01» не рендериться:\nYou have selected Rspack  Error  Could not find composition",
    });
  });

  it("дуже довга помилка обрізається", () => {
    const problem = SceneProblems.fromStepError("x".repeat(10_000));
    expect(problem.text.length).toBeLessThanOrEqual(4001);
    expect(problem.text.endsWith("…")).toBe(true);
  });
});
