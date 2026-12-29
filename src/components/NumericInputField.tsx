import React from 'react';

interface NumericInputFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  helperText?: string;
  showSlider?: boolean;
  sliderMax?: number;
  quickSteps?: { label: string; value: number }[];
}

export const NumericInputField: React.FC<NumericInputFieldProps> = ({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 100_000_000,
  step = 10_000,
  unit = '円',
  helperText,
  showSlider = false,
  sliderMax,
  quickSteps,
}) => {
  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, '');
    if (cleaned === '') {
      onChange(0);
      return;
    }
    const parsed = parseInt(cleaned, 10);
    if (!Number.isNaN(parsed)) {
      onChange(Math.min(max, Math.max(min, parsed)));
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <div className="relative flex items-center">
            <input
              id={id}
              type="text"
              inputMode="numeric"
              value={value === 0 ? '' : value.toLocaleString('ja-JP')}
              placeholder="0"
              onChange={handleTextChange}
              className="w-40 sm:w-44 min-h-[44px] pr-9 pl-3 py-2 text-right text-base font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg font-numeric focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
            <span className="absolute right-3 text-xs font-medium text-slate-500 pointer-events-none">
              {unit}
            </span>
          </div>
        </div>
      </div>

      {showSlider && (
        <input
          type="range"
          min={min}
          max={sliderMax ?? max}
          step={step}
          value={Math.min(sliderMax ?? max, value)}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={`${label} スライダー`}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-700"
        />
      )}

      {quickSteps && quickSteps.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {quickSteps.map((qs) => (
            <button
              key={qs.label}
              type="button"
              onClick={() => onChange(qs.value)}
              className={`min-h-[34px] px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                value === qs.value
                  ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {qs.label}
            </button>
          ))}
        </div>
      )}

      {helperText && <p className="text-xs text-slate-500 leading-relaxed">{helperText}</p>}
    </div>
  );
};
