import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpenCheck,
  Minus,
  TableProperties,
} from 'lucide-react';
import type { ComparisonRow, Language, ModelId, UiMode } from '../types/econ';
import { UI_TEXT } from '../i18n/translations';

interface AnalysisPanelProps {
  activeModel: ModelId;
  uiMode: UiMode;
  lang: Language;
  rows: ComparisonRow[];
  commentary: string;
}

function formatCellValue(val: number | string, format?: ComparisonRow['format']) {
  if (typeof val === 'string') return val;
  if (format === 'percent') return `${val.toFixed(2)}%`;
  return val.toFixed(1);
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({
  activeModel,
  uiMode,
  lang,
  rows,
  commentary,
}) => {
  const t = UI_TEXT[lang];
  const baseHeader =
    activeModel === 'monopoly' ? t.perfectCompTag : t.baselineTag;
  const currHeader =
    activeModel === 'monopoly' ? t.monopolyTag : t.currentTag;

  // Simple Mode: Clean, focused 2-sentence academic commentary only
  if (uiMode === 'simple') {
    return (
      <section className="bg-white dark:bg-[#111622] border border-stone-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/70 flex items-center justify-center text-blue-700 dark:text-blue-400 shrink-0 mt-0.5">
            <BookOpenCheck className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-slate-100">
              {t.commentaryTitle}
            </h2>
            <p className="text-[14px] leading-relaxed text-stone-700 dark:text-slate-200">
              {commentary}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Dynamic Academic Commentary Card */}
      <div className="lg:col-span-5 bg-white dark:bg-[#111622] border border-stone-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/70 flex items-center justify-center text-blue-700 dark:text-blue-400">
              <BookOpenCheck className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-semibold text-stone-900 dark:text-slate-100">
              {t.commentaryTitle}
            </h2>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-50/90 dark:bg-slate-900/60 border-l-4 border-blue-600 dark:border-blue-500 text-[13.5px] leading-relaxed text-stone-700 dark:text-slate-200">
            {commentary}
          </div>
        </div>

        {/* Quick Key KPI Pills */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-stone-100 dark:border-slate-800">
          {rows.slice(0, 3).map((row) => (
            <div
              key={row.id}
              className="rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/70 dark:border-slate-700/60 px-2.5 py-2"
            >
              <div className="text-[10.5px] font-medium text-stone-500 dark:text-slate-400 truncate">
                {row.symbol}
              </div>
              <div className="font-mono-num text-sm font-bold text-stone-900 dark:text-slate-100 mt-0.5">
                {formatCellValue(row.current, row.format)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Comparative Equilibrium Table */}
      <div className="lg:col-span-7 bg-white dark:bg-[#111622] border border-stone-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <TableProperties className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-slate-100">
              {t.comparisonTitle}
            </h2>
          </div>
          <span className="text-[11px] font-mono-num text-stone-500 dark:text-slate-400">
            {baseHeader} → {currHeader}
          </span>
        </div>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-stone-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">{t.colMetric}</th>
                <th className="py-2 px-2 font-semibold text-right">{baseHeader}</th>
                <th className="py-2 px-2 font-semibold text-right">{currHeader}</th>
                <th className="py-2 pl-2 font-semibold text-right">{t.colChange}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-xs">
              {rows.map((row) => {
                const delta = row.delta;
                const hasNumericDelta =
                  typeof delta === 'number' && !Number.isNaN(delta);
                const isUp = hasNumericDelta && delta > 0.04;
                const isDown = hasNumericDelta && delta < -0.04;

                let badgeClass =
                  'text-stone-500 dark:text-slate-400 bg-stone-100 dark:bg-slate-800';
                if (isUp) {
                  badgeClass =
                    row.higherIsBetter === true
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60'
                      : row.higherIsBetter === false
                        ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60'
                        : 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60';
                } else if (isDown) {
                  badgeClass =
                    row.higherIsBetter === true
                      ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60'
                      : row.higherIsBetter === false
                        ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60'
                        : 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60';
                }

                return (
                  <tr
                    key={row.id}
                    className="hover:bg-stone-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[11px] font-semibold px-1.5 py-0.5 rounded bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300 shrink-0">
                          {row.symbol}
                        </span>
                        <span className="font-medium text-stone-800 dark:text-slate-200">
                          {row.label}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num text-stone-500 dark:text-slate-400">
                      {formatCellValue(row.baseline, row.format)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-num font-semibold text-stone-900 dark:text-slate-100">
                      {formatCellValue(row.current, row.format)}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      {hasNumericDelta ? (
                        <span
                          className={`inline-flex items-center gap-0.5 font-mono-num font-semibold px-2 py-0.5 rounded-md text-[11px] ${badgeClass}`}
                        >
                          {isUp && <ArrowUpRight className="w-3.5 h-3.5" />}
                          {isDown && <ArrowDownRight className="w-3.5 h-3.5" />}
                          {!isUp && !isDown && <Minus className="w-3 h-3" />}
                          {delta > 0.04 ? '+' : ''}
                          {row.format === 'percent'
                            ? `${delta.toFixed(2)}%`
                            : delta.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-stone-400 dark:text-slate-500">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
