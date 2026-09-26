import { useState } from "react";
import type { ImageParamSpec } from "@/shared/api";
import {
  Field,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import { SIZE_PRESETS, type ParamValue } from "../model/params";

/** Значення «не надсилати» для списків: Radix не приймає порожній рядок. */
const UNSET = "__unset";
const CUSTOM = "__custom";

/**
 * Розмір кадру пікселями. Готові — під YouTube; «свій» відкриває ширину й
 * висоту. Порожньо — модель вирішує сама за пропорціями та ярусом.
 */
export function SizeField({
  size,
  target,
  broken,
  onChange,
}: {
  size: string;
  target: { width: number; height: number } | null;
  broken: boolean;
  onChange: (size: string) => void;
}) {
  const preset = (SIZE_PRESETS as readonly string[]).includes(size);
  const [custom, setCustom] = useState(size !== "" && !preset);
  const [w = "", h = ""] = size.split("x");
  const value = size === "" ? UNSET : custom ? CUSTOM : size;

  return (
    <Field
      as="div"
      label="Розмір"
      meta={
        broken
          ? "ширина × висота"
          : target
            ? `${((target.width * target.height) / 1e6).toFixed(2)} Мп`
            : undefined
      }
      info="Пікселі йдуть в OpenRouter як size, і він підганяє їх під сітку постачальника: 1280×720 зазвичай приходить рівно, 1000×700 — як 1232×864. Кадр не того розміру зрізається до вказаного по центру. Поки розмір задано, пропорції й ярус не надсилаються — OpenRouter відбиває незбіг."
    >
      <div className="grid gap-2">
        <Select
          value={value}
          onValueChange={(v) => {
            setCustom(v === CUSTOM);
            if (v === UNSET) onChange("");
            else if (v === CUSTOM) onChange(size || "1280x720");
            else onChange(v);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UNSET}>як вирішить модель</SelectItem>
            {SIZE_PRESETS.map((s) => (
              <SelectItem key={s} value={s}>
                {s.replace("x", "×")}
              </SelectItem>
            ))}
            <SelectItem value={CUSTOM}>свій</SelectItem>
          </SelectContent>
        </Select>
        {custom && (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={64}
              max={8192}
              value={w}
              aria-label="ширина"
              onChange={(e) => onChange(`${e.target.value}x${h}`)}
            />
            <span className="text-muted-foreground">×</span>
            <Input
              type="number"
              min={64}
              max={8192}
              value={h}
              aria-label="висота"
              onChange={(e) => onChange(`${w}x${e.target.value}`)}
            />
          </div>
        )}
      </div>
    </Field>
  );
}

/** Поле параметра моделі за описом каталогу: список, число, прапорець чи сирий рядок. */
export function ParamField({
  name,
  spec,
  value,
  disabled,
  onChange,
}: {
  name: string;
  spec: ImageParamSpec;
  value: ParamValue | undefined;
  disabled: boolean;
  onChange: (value: ParamValue | undefined) => void;
}) {
  const meta = disabled ? "за розміром" : undefined;

  if (spec.kind === "enum" || spec.kind === "boolean") {
    const values = spec.kind === "enum" ? spec.values : ["true", "false"];
    const current = value === undefined || disabled ? UNSET : String(value);
    return (
      <Field as="div" label={name} meta={meta}>
        <Select
          value={current}
          disabled={disabled}
          onValueChange={(v) =>
            onChange(v === UNSET ? undefined : spec.kind === "boolean" ? v === "true" : v)
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UNSET}>як вирішить модель</SelectItem>
            {values.map((v) => (
              <SelectItem key={v} value={v}>
                {spec.kind === "boolean" ? (v === "true" ? "так" : "ні") : v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    );
  }

  if (spec.kind === "range") {
    const bounds = [spec.min, spec.max].some((x) => x !== null)
      ? `${spec.min ?? "…"}–${spec.max ?? "…"}`
      : undefined;
    return (
      <Field label={name} meta={meta ?? bounds}>
        <Input
          type="number"
          min={spec.min ?? undefined}
          max={spec.max ?? undefined}
          step={spec.step ?? "any"}
          disabled={disabled}
          value={typeof value === "number" ? value : ""}
          placeholder="як вирішить модель"
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        />
      </Field>
    );
  }

  return (
    <Field label={name} info={<code className="break-all">{spec.raw}</code>}>
      <Input
        value={typeof value === "string" ? value : ""}
        placeholder="не надсилати"
        onChange={(e) => onChange(e.target.value || undefined)}
      />
    </Field>
  );
}
