import { useState, type ComponentProps } from "react";
import { Input } from "@store-builder/ui";

/**
 * A whole number between two limits. What is typed stays as typed until the
 * field is left (a "5" on the way to "50" does not become the smallest number
 * allowed); the value handed over is always within the limits.
 */
export function WholeNumberInput({
  value,
  min,
  max,
  onChange,
  ...input
}: Omit<ComponentProps<typeof Input>, "type" | "inputMode" | "value" | "onChange" | "onBlur" | "min" | "max"> & {
  value: number;
  min: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <Input
      {...input}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={typed ?? String(value)}
      onChange={(e) => {
        setTyped(e.target.value);
        const number = Math.round(Number(e.target.value));
        if (e.target.value.trim() !== "" && Number.isFinite(number)) onChange(Math.min(max ?? number, Math.max(min, number)));
      }}
      onBlur={() => setTyped(null)}
    />
  );
}
