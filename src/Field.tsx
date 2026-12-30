import { useState } from "react";
type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  unit: string;
  min?: number;
  integer?: boolean;
};
export function Field({
  label,
  value,
  onChange,
  unit,
  min = 0,
  integer = false,
}: Props) {
  const [draft, setDraft] = useState<string>();
  const number = Number(draft);
  const invalid =
    draft !== undefined &&
    (!draft ||
      number < min ||
      number > 1e9 ||
      (integer && !Number.isInteger(number)));
  return (
    <label className="field">
      {label}
      <span className="entry">
        <input
          type="number"
          inputMode={integer ? "numeric" : "decimal"}
          aria-label={label}
          aria-invalid={invalid}
          min={min}
          max={1e9}
          step={integer ? 1 : "any"}
          value={draft ?? value}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => setDraft(undefined)}
          onChange={(e) => {
            const n = e.target.valueAsNumber;
            setDraft(e.target.value);
            if (n >= min && n <= 1e9 && (!integer || Number.isInteger(n)))
              onChange(n);
          }}
        />
        <span>{unit}</span>
      </span>
      {invalid && (
        <small className="red">
          请输入 ≥ {min} 的{integer ? "整数" : "数值"}，失焦后恢复上次有效值
        </small>
      )}
    </label>
  );
}
