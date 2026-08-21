import { cx } from "../lib";

type Option<T extends string> = { value: T; label: string };

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  disabled,
}: {
  value: T;
  options: readonly Option<T>[];
  onChange: (next: T) => void;
  disabled?: boolean;
}) {
  return (
    <span className="segmented">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          className={cx(option.value === value && "on")}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </span>
  );
}
