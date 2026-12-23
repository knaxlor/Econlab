import React, { useEffect, useState } from 'react';

interface NumericSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  decimals?: number;
  disabled?: boolean;
  onChange: (val: number) => void;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const NumericSlider: React.FC<NumericSliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  decimals = 0,
  disabled = false,
  onChange,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value.toFixed(decimals));

  useEffect(() => {
    if (!isEditing) {
      setDraft(value.toFixed(decimals));
    }
  }, [value, decimals, isEditing]);

  const handleNumberChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '' || raw === '-' || raw === '.' || raw === '-.') {
      return;
    }
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed)) {
      onChange(clamp(parsed, min, max));
    }
  };

  const commitDraft = () => {
    setIsEditing(false);
    const parsed = parseFloat(draft);
    if (Number.isFinite(parsed)) {
      const clamped = clamp(parsed, min, max);
      onChange(clamped);
      setDraft(clamped.toFixed(decimals));
    } else {
      setDraft(value.toFixed(decimals));
    }
  };

  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-45 pointer-events-none' : ''}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <label className="font-medium text-stone-700 dark:text-slate-300 leading-tight">
          {label}
        </label>
        <div className="inline-flex items-center gap-1 shrink-0">
          <input
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            aria-label={label}
            value={draft}
            onFocus={() => setIsEditing(true)}
            onChange={(e) => handleNumberChange(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft();
                (e.target as HTMLInputElement).blur();
              }
            }}
            className="w-[74px] text-right font-mono-num text-xs font-semibold text-stone-900 dark:text-slate-100 bg-stone-50 dark:bg-slate-800/90 px-2 py-0.5 rounded-md border border-stone-200 dark:border-slate-700 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-colors"
          />
          {unit && (
            <span className="text-[11px] font-mono-num text-stone-500 dark:text-slate-400">
              {unit}
            </span>
          )}
        </div>
      </div>
      <input
        type="range"
        className="econ-slider"
        min={min}
        max={max}
        step={step}
        value={clamp(value, min, max)}
        disabled={disabled}
        onChange={(e) => onChange(clamp(parseFloat(e.target.value), min, max))}
      />
    </div>
  );
};
