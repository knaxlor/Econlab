import React, { useState } from 'react';
import {
  ClipboardPaste,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Palette,
  Table2,
} from 'lucide-react';
import type {
  CustomStudioState,
  DataRowPoint,
  DataSeriesDef,
  Language,
  TimeSeriesState,
  UiMode,
} from '../types/econ';
import { UI_TEXT } from '../i18n/translations';
import {
  parseQuickPasteData,
  TIME_SERIES_TEMPLATES,
} from '../math/timeSeries';

const EXTRA_COLORS = ['#1d4ed8', '#dc2626', '#059669'];

interface TimeSeriesControlsProps {
  lang: Language;
  uiMode: UiMode;
  state: TimeSeriesState;
  setState: React.Dispatch<React.SetStateAction<TimeSeriesState>>;
  onNotify: (msg: string) => void;
}

export const TimeSeriesControls: React.FC<TimeSeriesControlsProps> = ({
  lang,
  uiMode,
  state,
  setState,
  onNotify,
}) => {
  const t = UI_TEXT[lang];
  const isSimple = uiMode === 'simple';

  const updateCell = (rowId: string, seriesId: string, raw: string) => {
    const parsed = parseFloat(raw);
    const safeVal = Number.isFinite(parsed) ? Math.max(-1e6, Math.min(1e6, parsed)) : 0;
    setState((prev) => ({
      ...prev,
      rows: prev.rows.map((r) =>
        r.id === rowId ? { ...r, values: { ...r.values, [seriesId]: safeVal } } : r
      ),
    }));
  };

  const updateXLabel = (rowId: string, val: string) => {
    setState((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => (r.id === rowId ? { ...r, xLabel: val } : r)),
    }));
  };

  const addYear = () => {
    setState((prev) => {
      const last = prev.rows[prev.rows.length - 1];
      const lastNum = last ? parseInt(last.xLabel, 10) : 2026;
      const nextLabel = Number.isFinite(lastNum) ? String(lastNum + 1) : `Y${prev.rows.length + 1}`;
      const values: Record<string, number> = {};
      prev.series.forEach((s) => {
        values[s.id] = last ? (last.values[s.id] ?? 0) : 10;
      });
      return {
        ...prev,
        rows: [...prev.rows, { id: `r_${Date.now()}`, xLabel: nextLabel, values }],
      };
    });
  };

  const removeRow = (rowId: string) => {
    setState((prev) => {
      if (prev.rows.length <= 2) return prev;
      return { ...prev, rows: prev.rows.filter((r) => r.id !== rowId) };
    });
  };

  return (
    <div className="space-y-4">
      {/* Templates */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>{t.templateTitle}</span>
        </div>
        <div className="grid grid-cols-1 gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
          {TIME_SERIES_TEMPLATES.map((tpl) => {
            const active = state.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setState(tpl.build(lang));
                  onNotify(tpl.name[lang]);
                }}
                className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'border-stone-200 dark:border-slate-700/80 bg-stone-50/70 dark:bg-slate-800/50 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold">{tpl.name[lang]}</span>
                  {tpl.isDualAxis && (
                    <span className="text-[9.5px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300 shrink-0">
                      {t.dualAxisBadge}
                    </span>
                  )}
                </div>
                {!isSimple && (
                  <div className="text-[11px] text-stone-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {tpl.description[lang]}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual-Axis Series & Axis Controls when Combo mode active */}
      {!isSimple && state.chartType === 'combo' && (
        <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={state.yLabel}
              onChange={(e) => setState((s) => ({ ...s, yLabel: e.target.value }))}
              placeholder={t.placeholderYLeft}
              className="w-full px-2 py-1 rounded-lg text-xs bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-100"
            />
            <input
              type="text"
              value={state.yRightLabel}
              onChange={(e) => setState((s) => ({ ...s, yRightLabel: e.target.value }))}
              placeholder={t.placeholderYRight}
              className="w-full px-2 py-1 rounded-lg text-xs bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            {state.series.map((ser) => {
              const ax = ser.axis ?? 'left';
              const sType = ser.seriesType ?? (ax === 'right' ? 'line' : 'bar');
              return (
                <div
                  key={ser.id}
                  className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-stone-50/90 dark:bg-slate-800/50 border border-stone-200/70 dark:border-slate-700/70 text-[11px]"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ser.color }} />
                    <span className="truncate">{ser.name}</span>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          series: prev.series.map((s) =>
                            s.id === ser.id ? { ...s, axis: ax === 'left' ? 'right' : 'left' } : s
                          ),
                        }))
                      }
                      className={`px-1.5 py-0.5 rounded font-semibold cursor-pointer ${
                        ax === 'right'
                          ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
                          : 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300'
                      }`}
                    >
                      {ax === 'right' ? t.axisRight : t.axisLeft}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          series: prev.series.map((s) =>
                            s.id === ser.id ? { ...s, seriesType: sType === 'bar' ? 'line' : 'bar' } : s
                          ),
                        }))
                      }
                      className="px-1.5 py-0.5 rounded font-semibold bg-stone-200/80 dark:bg-slate-700 text-stone-700 dark:text-slate-200 cursor-pointer"
                    >
                      {sType === 'bar' ? t.chartBar : t.chartLine}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Editable Multi-Year Data Table */}
      <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            <Table2 className="w-3.5 h-3.5 text-blue-500" />
            <span>{t.dataTableTitle}</span>
          </div>
          {!isSimple && (
            <button
              type="button"
              onClick={addYear}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              {t.addYear}
            </button>
          )}
        </div>

        <div className="max-h-[300px] overflow-y-auto pr-1 space-y-1">
          <div className="grid gap-1.5 text-[10.5px] font-semibold text-stone-500 dark:text-slate-400 px-1" style={{ gridTemplateColumns: `64px repeat(${state.series.length}, minmax(0, 1fr)) 24px` }}>
            <span>{state.xLabel}</span>
            {state.series.map((s) => (
              <span key={s.id} className="truncate text-right" style={{ color: s.color }}>
                {s.name}
              </span>
            ))}
            <span />
          </div>
          {state.rows.map((row) => (
            <div
              key={row.id}
              className="grid gap-1.5 items-center"
              style={{ gridTemplateColumns: `64px repeat(${state.series.length}, minmax(0, 1fr)) 24px` }}
            >
              <input
                type="text"
                value={row.xLabel}
                onChange={(e) => updateXLabel(row.id, e.target.value)}
                className="w-full px-1.5 py-1 rounded-md text-xs font-mono-num bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-100"
              />
              {state.series.map((s) => (
                <input
                  key={s.id}
                  type="number"
                  step="0.1"
                  value={row.values[s.id] ?? 0}
                  onChange={(e) => updateCell(row.id, s.id, e.target.value)}
                  className="w-full px-1.5 py-1 rounded-md text-xs font-mono-num text-right bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              ))}
              <button
                type="button"
                disabled={state.rows.length <= 2}
                onClick={() => removeRow(row.id)}
                className="p-1 text-stone-400 hover:text-rose-600 disabled:opacity-25 cursor-pointer"
                title={lang === 'tr' ? 'Satırı sil' : 'Delete row'}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface CustomStudioControlsProps {
  lang: Language;
  uiMode: UiMode;
  state: CustomStudioState;
  setState: React.Dispatch<React.SetStateAction<CustomStudioState>>;
  onNotify: (msg: string) => void;
}

export const CustomStudioControls: React.FC<CustomStudioControlsProps> = ({
  lang,
  uiMode,
  state,
  setState,
  onNotify,
}) => {
  const t = UI_TEXT[lang];
  const isSimple = uiMode === 'simple';
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const addSeries = () => {
    setState((prev) => {
      if (prev.series.length >= 3) return prev;
      const idx = prev.series.length;
      const newId = `s${Date.now()}`;
      const hasRight = prev.series.some((s) => s.axis === 'right');
      const newSer: DataSeriesDef = {
        id: newId,
        name: lang === 'tr' ? `Seri ${idx + 1}` : `Series ${idx + 1}`,
        color: EXTRA_COLORS[idx % EXTRA_COLORS.length],
        axis: hasRight ? 'left' : 'right',
        seriesType: hasRight ? 'bar' : 'line',
      };
      return {
        ...prev,
        series: [...prev.series, newSer],
        rows: prev.rows.map((r, rIdx) => ({
          ...r,
          values: { ...r.values, [newId]: 100 + rIdx * 15 },
        })),
      };
    });
  };

  const removeSeries = (seriesId: string) => {
    setState((prev) => {
      if (prev.series.length <= 1) return prev;
      return {
        ...prev,
        series: prev.series.filter((s) => s.id !== seriesId),
      };
    });
  };

  const updateSeries = (seriesId: string, patch: Partial<DataSeriesDef>) => {
    setState((prev) => ({
      ...prev,
      series: prev.series.map((s) => (s.id === seriesId ? { ...s, ...patch } : s)),
    }));
  };

  const addRow = () => {
    setState((prev) => {
      const last = prev.rows[prev.rows.length - 1];
      const lastNum = last ? parseInt(last.xLabel, 10) : prev.rows.length;
      const nextLabel = Number.isFinite(lastNum)
        ? String(lastNum + 1)
        : `K${prev.rows.length + 1}`;
      const values: Record<string, number> = {};
      prev.series.forEach((s) => {
        values[s.id] = last ? (last.values[s.id] ?? 0) : 50;
      });
      const newRow: DataRowPoint = {
        id: `r_${Date.now()}`,
        xLabel: nextLabel,
        values,
      };
      return { ...prev, rows: [...prev.rows, newRow] };
    });
  };

  const removeRow = (rowId: string) => {
    setState((prev) => {
      if (prev.rows.length <= 2) return prev;
      return { ...prev, rows: prev.rows.filter((r) => r.id !== rowId) };
    });
  };

  const updateCell = (rowId: string, seriesId: string, raw: string) => {
    const parsed = parseFloat(raw);
    const safeVal = Number.isFinite(parsed) ? Math.max(-1e6, Math.min(1e6, parsed)) : 0;
    setState((prev) => ({
      ...prev,
      rows: prev.rows.map((r) =>
        r.id === rowId ? { ...r, values: { ...r.values, [seriesId]: safeVal } } : r
      ),
    }));
  };

  const handleApplyPaste = () => {
    const parsed = parseQuickPasteData(pasteText, lang);
    if (!parsed) {
      onNotify(
        lang === 'tr'
          ? 'Geçerli en az 2 satırlık Excel/CSV verisi yapıştırın.'
          : 'Paste at least 2 valid Excel/CSV rows.'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      series: parsed.series,
      rows: parsed.rows,
    }));
    setShowPaste(false);
    setPasteText('');
    onNotify(
      lang === 'tr'
        ? `${parsed.rows.length} satır ve ${parsed.series.length} seri tabloya aktarıldı!`
        : `Imported ${parsed.rows.length} rows and ${parsed.series.length} series!`
    );
  };

  return (
    <div className="space-y-4">
      {/* Title & Axis Names */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
          <Type className="w-3.5 h-3.5 text-indigo-500" />
          <span>{t.chartTextsTitle}</span>
        </div>
        <input
          type="text"
          value={state.title}
          onChange={(e) => setState((s) => ({ ...s, title: e.target.value }))}
          placeholder={t.placeholderTitle}
          className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={state.xLabel}
            onChange={(e) => setState((s) => ({ ...s, xLabel: e.target.value }))}
            placeholder={t.placeholderX}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={state.yLabel}
            onChange={(e) => setState((s) => ({ ...s, yLabel: e.target.value }))}
            placeholder={state.chartType === 'combo' ? t.placeholderYLeft : t.placeholderY}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
          />
        </div>
        {state.chartType === 'combo' && (
          <input
            type="text"
            value={state.yRightLabel}
            onChange={(e) => setState((s) => ({ ...s, yRightLabel: e.target.value }))}
            placeholder={t.placeholderYRight}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-violet-50/40 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800/70 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-violet-500"
          />
        )}
      </div>

      {/* Series Names & Color Pickers */}
      {!isSimple && (
        <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              <Palette className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t.seriesConfigTitle}</span>
            </div>
            {state.series.length < 3 && (
              <button
                type="button"
                onClick={addSeries}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                {t.addSeries}
              </button>
            )}
          </div>
          <div className="space-y-2">
            {state.series.map((ser) => {
              const ax = ser.axis ?? 'left';
              const sType = ser.seriesType ?? (ax === 'right' ? 'line' : 'bar');
              return (
                <div
                  key={ser.id}
                  className="p-2 rounded-xl bg-stone-50/80 dark:bg-slate-800/40 border border-stone-200/70 dark:border-slate-700/70 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={ser.color}
                      onChange={(e) => updateSeries(ser.id, { color: e.target.value })}
                      className="w-6 h-6 rounded-md border border-stone-200 dark:border-slate-700 bg-transparent cursor-pointer shrink-0"
                      title={lang === 'tr' ? 'Seri rengi' : 'Series color'}
                    />
                    <input
                      type="text"
                      value={ser.name}
                      onChange={(e) => updateSeries(ser.id, { name: e.target.value })}
                      className="flex-1 px-2 py-1 rounded-lg text-xs bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={state.series.length <= 1}
                      onClick={() => removeSeries(ser.id)}
                      className="p-1 text-stone-400 hover:text-rose-600 disabled:opacity-25 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Per-Series Axis (Y1/Y2) & Type (Bar/Line) Controls */}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="inline-flex rounded-lg bg-stone-200/70 dark:bg-slate-900 p-0.5">
                      <button
                        type="button"
                        onClick={() => updateSeries(ser.id, { axis: 'left' })}
                        className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                          ax === 'left'
                            ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-2xs'
                            : 'text-stone-500 dark:text-slate-400'
                        }`}
                      >
                        {t.axisLeft}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSeries(ser.id, { axis: 'right' })}
                        className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                          ax === 'right'
                            ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-300 shadow-2xs'
                            : 'text-stone-500 dark:text-slate-400'
                        }`}
                      >
                        {t.axisRight}
                      </button>
                    </div>

                    <div className="inline-flex rounded-lg bg-stone-200/70 dark:bg-slate-900 p-0.5">
                      <button
                        type="button"
                        onClick={() => updateSeries(ser.id, { seriesType: 'bar' })}
                        className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                          sType === 'bar'
                            ? 'bg-white dark:bg-slate-700 text-stone-900 dark:text-white shadow-2xs'
                            : 'text-stone-500 dark:text-slate-400'
                        }`}
                      >
                        {t.chartBar}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSeries(ser.id, { seriesType: 'line' })}
                        className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                          sType === 'line'
                            ? 'bg-white dark:bg-slate-700 text-stone-900 dark:text-white shadow-2xs'
                            : 'text-stone-500 dark:text-slate-400'
                        }`}
                      >
                        {t.chartLine}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Paste (Excel / CSV) */}
      {!isSimple && (
        <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setShowPaste((v) => !v)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            {t.quickPaste}
          </button>

          {showPaste && (
            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 space-y-2">
              <p className="text-[11px] text-stone-500 dark:text-slate-400 leading-snug">
                {t.quickPasteHint}
              </p>
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'Yıl,İhracat,İthalat\n2022,254,364\n2023,256,362\n2024,262,344'}
                className="w-full p-2 rounded-lg text-[11px] font-mono-num bg-white dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowPaste(false)}
                  className="px-2.5 py-1 rounded-lg text-xs text-stone-600 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.quickPasteCancel}
                </button>
                <button
                  type="button"
                  onClick={handleApplyPaste}
                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  {t.quickPasteApply}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live Editable Data Table */}
      <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            <Table2 className="w-3.5 h-3.5 text-blue-500" />
            <span>{t.dataTableTitle}</span>
          </div>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            {t.addRow}
          </button>
        </div>

        <div className="max-h-[260px] overflow-y-auto pr-1 space-y-1">
          <div
            className="grid gap-1 text-[10.5px] font-semibold text-stone-500 dark:text-slate-400 px-0.5"
            style={{
              gridTemplateColumns: `66px repeat(${state.series.length}, minmax(0, 1fr)) 22px`,
            }}
          >
            <span>X</span>
            {state.series.map((s) => (
              <span key={s.id} className="truncate text-right" style={{ color: s.color }}>
                {s.name}
              </span>
            ))}
            <span />
          </div>
          {state.rows.map((row) => (
            <div
              key={row.id}
              className="grid gap-1 items-center"
              style={{
                gridTemplateColumns: `66px repeat(${state.series.length}, minmax(0, 1fr)) 22px`,
              }}
            >
              <input
                type="text"
                value={row.xLabel}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    rows: prev.rows.map((r) =>
                      r.id === row.id ? { ...r, xLabel: e.target.value } : r
                    ),
                  }))
                }
                className="w-full px-1.5 py-1 rounded-md text-xs font-mono-num bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-100"
              />
              {state.series.map((s) => (
                <input
                  key={s.id}
                  type="number"
                  step="0.1"
                  value={row.values[s.id] ?? 0}
                  onChange={(e) => updateCell(row.id, s.id, e.target.value)}
                  className="w-full px-1.5 py-1 rounded-md text-xs font-mono-num text-right bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              ))}
              <button
                type="button"
                disabled={state.rows.length <= 2}
                onClick={() => removeRow(row.id)}
                className="p-0.5 text-stone-400 hover:text-rose-600 disabled:opacity-25 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
