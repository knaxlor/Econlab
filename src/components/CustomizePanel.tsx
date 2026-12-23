import React from 'react';
import { Eye, MapPin, Palette, RotateCcw, Type } from 'lucide-react';
import {
  DEFAULT_GRAPH_OPTIONS,
  type GraphOptions,
  type Language,
  type ModelId,
  type PaletteId,
} from '../types/econ';
import { UI_TEXT } from '../i18n/translations';
import { NumericSlider } from './NumericSlider';

interface CustomizePanelProps {
  activeModel: ModelId;
  lang: Language;
  options: GraphOptions;
  setOptions: React.Dispatch<React.SetStateAction<GraphOptions>>;
}

const MODEL_DOMAINS: Record<ModelId, { xMax: number; yMax: number; stepX: number; stepY: number }> = {
  'supply-demand': { xMax: 100, yMax: 150, stepX: 1, stepY: 1 },
  monopoly: { xMax: 100, yMax: 160, stepX: 1, stepY: 1 },
  'is-lm': { xMax: 1400, yMax: 14, stepX: 10, stepY: 0.2 },
  'ad-as': { xMax: 200, yMax: 200, stepX: 2, stepY: 2 },
  ppf: { xMax: 160, yMax: 160, stepX: 2, stepY: 2 },
  consumer: { xMax: 100, yMax: 100, stepX: 1, stepY: 1 },
  'short-run-costs': { xMax: 36, yMax: 100, stepX: 0.5, stepY: 1 },
  phillips: { xMax: 12, yMax: 14, stepX: 0.2, stepY: 0.2 },
  forex: { xMax: 120, yMax: 60, stepX: 1, stepY: 0.5 },
  'time-series': { xMax: 100, yMax: 100, stepX: 1, stepY: 1 },
  'custom-studio': { xMax: 100, yMax: 100, stepX: 1, stepY: 1 },
};

export const CustomizePanel: React.FC<CustomizePanelProps> = ({
  activeModel,
  lang,
  options,
  setOptions,
}) => {
  const t = UI_TEXT[lang];
  const domain = MODEL_DOMAINS[activeModel];

  const toggleFlags: Array<{ key: keyof GraphOptions; label: string }> = [
    { key: 'showGrid', label: t.optGrid },
    { key: 'showEquilibriumGuides', label: t.optGuides },
    { key: 'showBaseline', label: t.optBaseline },
    { key: 'showShadedAreas', label: t.optShaded },
    { key: 'showCurveLabels', label: t.optCurveLabels },
    { key: 'showShiftArrows', label: t.optShiftArrows },
  ];

  const palettes: Array<{ id: PaletteId; label: string; dots: [string, string, string] }> = [
    { id: 'academic', label: t.paletteAcademic, dots: ['#1d4ed8', '#dc2626', '#15803d'] },
    { id: 'bw', label: t.paletteBw, dots: ['#171717', '#525252', '#a3a3a3'] },
    { id: 'pastel', label: t.palettePastel, dots: ['#5b8def', '#e87a7a', '#66bb8a'] },
  ];

  const strokes: Array<{ val: number; label: string }> = [
    { val: 0.75, label: t.strokeThin },
    { val: 1, label: t.strokeNormal },
    { val: 1.35, label: t.strokeBold },
  ];

  const clampedX = Math.min(domain.xMax, Math.max(0, options.customPointX));
  const clampedY = Math.min(domain.yMax, Math.max(0, options.customPointY));

  return (
    <div className="space-y-4">
      {/* Visibility Toggles */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            <Eye className="w-3.5 h-3.5 text-blue-500" />
            <span>{t.customizeVisibility}</span>
          </div>
          <button
            type="button"
            onClick={() => setOptions(DEFAULT_GRAPH_OPTIONS)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 hover:text-stone-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            {t.resetCustomize}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {toggleFlags.map(({ key, label }) => {
            const checked = Boolean(options[key]);
            return (
              <label
                key={key}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-stone-50/80 dark:bg-slate-800/50 border border-stone-200/70 dark:border-slate-700/70 cursor-pointer text-xs"
              >
                <span className="text-stone-700 dark:text-slate-200 font-medium">{label}</span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Custom Title & Axes */}
      <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
          <Type className="w-3.5 h-3.5 text-indigo-500" />
          <span>{t.customizeLabels}</span>
        </div>
        <div className="space-y-2">
          <input
            type="text"
            value={options.customTitle}
            placeholder={t.placeholderTitle}
            onChange={(e) => setOptions((o) => ({ ...o, customTitle: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:border-blue-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={options.customXLabel}
              placeholder={t.placeholderX}
              onChange={(e) => setOptions((o) => ({ ...o, customXLabel: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              value={options.customYLabel}
              placeholder={t.placeholderY}
              onChange={(e) => setOptions((o) => ({ ...o, customYLabel: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Palette & Line Width */}
      <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
          <Palette className="w-3.5 h-3.5 text-emerald-500" />
          <span>{t.customizeStyle}</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {palettes.map((p) => {
            const active = options.palette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setOptions((o) => ({ ...o, palette: p.id }))}
                className={`px-2 py-2 rounded-xl border text-center transition-all cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'border-stone-200 dark:border-slate-700 bg-stone-50/60 dark:bg-slate-800/40 text-stone-600 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-center gap-1 mb-1">
                  {p.dots.map((d, i) => (
                    <span
                      key={i}
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: d }}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-semibold block leading-tight">{p.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {strokes.map((st) => {
            const active = Math.abs(options.strokeScale - st.val) < 0.05;
            return (
              <button
                key={st.label}
                type="button"
                onClick={() => setOptions((o) => ({ ...o, strokeScale: st.val }))}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-stone-600 dark:text-slate-300'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Point Marker */}
      <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-violet-500" />
            <span>{t.customizeMarker}</span>
          </div>
          <button
            type="button"
            onClick={() =>
              setOptions((o) => {
                const nextOn = !o.customPointEnabled;
                const xOut = o.customPointX <= 0 || o.customPointX >= domain.xMax * 0.92;
                const yOut = o.customPointY <= 0 || o.customPointY >= domain.yMax * 0.92;
                return {
                  ...o,
                  customPointEnabled: nextOn,
                  customPointX: nextOn && xOut ? Number((domain.xMax * 0.45).toFixed(1)) : Math.min(domain.xMax, Math.max(0, o.customPointX)),
                  customPointY: nextOn && yOut ? Number((domain.yMax * 0.55).toFixed(1)) : Math.min(domain.yMax, Math.max(0, o.customPointY)),
                };
              })
            }
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
              options.customPointEnabled
                ? 'bg-violet-600 text-white'
                : 'bg-stone-200 dark:bg-slate-700 text-stone-600 dark:text-slate-300'
            }`}
          >
            {options.customPointEnabled ? t.active : t.inactive}
          </button>
        </div>

        {options.customPointEnabled && (
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-700/70 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-stone-600 dark:text-slate-300">{t.markerLabel}</span>
              <input
                type="text"
                maxLength={6}
                value={options.customPointLabel}
                onChange={(e) => setOptions((o) => ({ ...o, customPointLabel: e.target.value }))}
                className="w-20 px-2 py-1 rounded-md text-xs font-mono-num text-center bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700"
              />
            </div>

            <NumericSlider
              label="X"
              value={clampedX}
              min={0}
              max={domain.xMax}
              step={domain.stepX}
              decimals={1}
              onChange={(v) => setOptions((o) => ({ ...o, customPointX: v }))}
            />

            <NumericSlider
              label="Y"
              value={clampedY}
              min={0}
              max={domain.yMax}
              step={domain.stepY}
              decimals={1}
              onChange={(v) => setOptions((o) => ({ ...o, customPointY: v }))}
            />

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-stone-600 dark:text-slate-300">{t.markerRefLines}</span>
              <input
                type="checkbox"
                checked={options.customPointRefLines}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, customPointRefLines: e.target.checked }))
                }
                className="w-4 h-4 accent-violet-600 cursor-pointer"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
};
