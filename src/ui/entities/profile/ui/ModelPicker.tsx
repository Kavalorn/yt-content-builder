import { Field, Row, Select } from "@/shared/ui";

const MODELS = ["opus", "sonnet", "haiku"];

/**
 * Модель і глибина, двома селектами.
 *
 * Компонент керований і нічого не знає про задачу: те саме поле стоїть у формі
 * створення й у відкритій картці, а звідки береться значення — справа тих, хто
 * його вставляє.
 */
export function ModelPicker({
  model,
  effort,
  efforts,
  disabled,
  onChange,
}: {
  model: string;
  effort: string;
  efforts: string[];
  disabled?: boolean;
  onChange: (next: { model: string; effort: string }) => void;
}) {
  return (
    <Row>
      <Field label="Модель" className="grow">
        <Select
          value={model}
          disabled={disabled}
          onChange={(e) => onChange({ model: e.target.value, effort })}
        >
          {[...new Set([model, ...MODELS])].map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Глибина" className="grow">
        <Select
          value={effort}
          disabled={disabled}
          onChange={(e) => onChange({ model, effort: e.target.value })}
        >
          {[...new Set([effort, ...efforts])].map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </Select>
      </Field>
    </Row>
  );
}
