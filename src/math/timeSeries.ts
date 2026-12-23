import type {
  ComparisonRow,
  CustomStudioState,
  DataRowPoint,
  DataSeriesDef,
  Language,
  TimeSeriesState,
  TimeSeriesTemplateId,
} from '../types/econ';

export interface TimeSeriesTemplateMeta {
  id: TimeSeriesTemplateId;
  isDualAxis?: boolean;
  name: { tr: string; en: string };
  description: { tr: string; en: string };
  build: (lang: Language) => TimeSeriesState;
}

export const TIME_SERIES_TEMPLATES: TimeSeriesTemplateMeta[] = [
  {
    id: 'gdp-combo',
    isDualAxis: true,
    name: { tr: 'GSYH & Büyüme (Çift Eksen)', en: 'GDP & Growth (Dual-Axis)' },
    description: {
      tr: 'Sol eksende GSYH (Sütun, Mlr $), sağ eksende yıllık reel büyüme oranı (Çizgi, %).',
      en: 'Left axis: Nominal GDP (Bar, Bn $); Right axis: Real GDP growth rate (Line, %).',
    },
    build: (lang) => ({
      templateId: 'gdp-combo',
      chartType: 'combo',
      title: lang === 'tr' ? 'GSYH (Milyar $) ve Yıllık Büyüme Oranı (%)' : 'GDP (Bn $) & Annual Growth Rate (%)',
      xLabel: lang === 'tr' ? 'Yıl' : 'Year',
      yLabel: lang === 'tr' ? 'GSYH (Milyar $)' : 'GDP (Bn $)',
      yRightLabel: lang === 'tr' ? 'Büyüme Oranı (%)' : 'Growth Rate (%)',
      series: [
        { id: 's1', name: lang === 'tr' ? 'GSYH (Mlr $)' : 'GDP (Bn $)', color: '#1d4ed8', axis: 'left', seriesType: 'bar' },
        { id: 's2', name: lang === 'tr' ? 'Büyüme (%)' : 'Growth (%)', color: '#dc2626', axis: 'right', seriesType: 'line' },
      ],
      rows: [
        { id: 'r1', xLabel: '2019', values: { s1: 761, s2: 0.8 } },
        { id: 'r2', xLabel: '2020', values: { s1: 720, s2: 1.9 } },
        { id: 'r3', xLabel: '2021', values: { s1: 819, s2: 11.4 } },
        { id: 'r4', xLabel: '2022', values: { s1: 907, s2: 5.5 } },
        { id: 'r5', xLabel: '2023', values: { s1: 1118, s2: 5.1 } },
        { id: 'r6', xLabel: '2024', values: { s1: 1322, s2: 3.2 } },
        { id: 'r7', xLabel: '2025', values: { s1: 1410, s2: 3.4 } },
        { id: 'r8', xLabel: '2026', values: { s1: 1505, s2: 3.8 } },
      ],
    }),
  },
  {
    id: 'trade-coverage-combo',
    isDualAxis: true,
    name: { tr: 'Dış Ticaret & Karşılama Oranı', en: 'Trade & Export/Import Coverage' },
    description: {
      tr: 'Sol eksende İhracat ve İthalat (Sütun, Mlr $), sağ eksende Karşılama Oranı (Çizgi, %).',
      en: 'Left axis: Exports & Imports (Bars, Bn $); Right axis: Export-to-Import Coverage Ratio (Line, %).',
    },
    build: (lang) => ({
      templateId: 'trade-coverage-combo',
      chartType: 'combo',
      title: lang === 'tr' ? 'Dış Ticaret Hacmi & İhracatın İthalatı Karşılama Oranı' : 'Foreign Trade & Export Coverage Ratio',
      xLabel: lang === 'tr' ? 'Yıl' : 'Year',
      yLabel: lang === 'tr' ? 'Milyar USD' : 'Billion USD',
      yRightLabel: lang === 'tr' ? 'Karşılama Oranı (%)' : 'Coverage Ratio (%)',
      series: [
        { id: 's1', name: lang === 'tr' ? 'İhracat (Mlr $)' : 'Exports (Bn $)', color: '#1d4ed8', axis: 'left', seriesType: 'bar' },
        { id: 's2', name: lang === 'tr' ? 'İthalat (Mlr $)' : 'Imports (Bn $)', color: '#64748b', axis: 'left', seriesType: 'bar' },
        { id: 's3', name: lang === 'tr' ? 'Karşılama (%)' : 'Coverage (%)', color: '#d97706', axis: 'right', seriesType: 'line' },
      ],
      rows: [
        { id: 'r1', xLabel: '2019', values: { s1: 181, s2: 210, s3: 86.2 } },
        { id: 'r2', xLabel: '2020', values: { s1: 170, s2: 220, s3: 77.3 } },
        { id: 'r3', xLabel: '2021', values: { s1: 225, s2: 271, s3: 83.0 } },
        { id: 'r4', xLabel: '2022', values: { s1: 254, s2: 364, s3: 69.8 } },
        { id: 'r5', xLabel: '2023', values: { s1: 256, s2: 362, s3: 70.7 } },
        { id: 'r6', xLabel: '2024', values: { s1: 262, s2: 344, s3: 76.2 } },
        { id: 'r7', xLabel: '2025', values: { s1: 274, s2: 355, s3: 77.2 } },
        { id: 'r8', xLabel: '2026', values: { s1: 288, s2: 365, s3: 78.9 } },
      ],
    }),
  },
  {
    id: 'inflation-fx-combo',
    isDualAxis: true,
    name: { tr: 'Enflasyon & Döviz Kuru', en: 'Inflation & Exchange Rate' },
    description: {
      tr: 'Sol eksende yıllık TÜFE enflasyonu (Çizgi, %), sağ eksende USD/TL kuru (Çizgi, TL).',
      en: 'Left axis: Annual CPI Inflation (Line, %); Right axis: USD/TRY Exchange Rate (Line, TRY).',
    },
    build: (lang) => ({
      templateId: 'inflation-fx-combo',
      chartType: 'combo',
      title: lang === 'tr' ? 'Yıllık TÜFE Enflasyonu (%) ve USD/TL Kuru' : 'Annual CPI Inflation (%) & USD/TRY Rate',
      xLabel: lang === 'tr' ? 'Yıl' : 'Year',
      yLabel: lang === 'tr' ? 'TÜFE Enflasyonu (%)' : 'CPI Inflation (%)',
      yRightLabel: lang === 'tr' ? 'USD / TL Kuru' : 'USD / TRY Rate',
      series: [
        { id: 's1', name: lang === 'tr' ? 'TÜFE (%)' : 'CPI (%)', color: '#dc2626', axis: 'left', seriesType: 'line' },
        { id: 's2', name: 'USD / TL', color: '#0d9488', axis: 'right', seriesType: 'line' },
      ],
      rows: [
        { id: 'r1', xLabel: '2018', values: { s1: 20.3, s2: 4.8 } },
        { id: 'r2', xLabel: '2019', values: { s1: 11.8, s2: 5.7 } },
        { id: 'r3', xLabel: '2020', values: { s1: 14.6, s2: 7.0 } },
        { id: 'r4', xLabel: '2021', values: { s1: 36.1, s2: 8.9 } },
        { id: 'r5', xLabel: '2022', values: { s1: 64.3, s2: 16.6 } },
        { id: 'r6', xLabel: '2023', values: { s1: 64.8, s2: 23.8 } },
        { id: 'r7', xLabel: '2024', values: { s1: 44.4, s2: 32.8 } },
        { id: 'r8', xLabel: '2025', values: { s1: 30.9, s2: 38.4 } },
        { id: 'r9', xLabel: '2026', values: { s1: 21.5, s2: 43.2 } },
      ],
    }),
  },
  {
    id: 'inflation-rate',
    name: { tr: 'Yıllık Enflasyon & Faiz', en: 'Annual Inflation & Policy Rate' },
    description: {
      tr: '2018–2026 döneminde TÜFE enflasyonu ve politika faizi trendini kıyaslar.',
      en: 'Compares annual CPI inflation against the central bank policy rate (2018–2026).',
    },
    build: (lang) => ({
      templateId: 'inflation-rate',
      chartType: 'line',
      title: lang === 'tr' ? 'Yıllık Enflasyon & Politika Faizi (%)' : 'Annual Inflation & Policy Rate (%)',
      xLabel: lang === 'tr' ? 'Yıl' : 'Year',
      yLabel: lang === 'tr' ? 'Oran (%)' : 'Rate (%)',
      yRightLabel: lang === 'tr' ? 'Faiz (%)' : 'Rate (%)',
      series: [
        { id: 's1', name: lang === 'tr' ? 'Enflasyon (%)' : 'Inflation (%)', color: '#dc2626', axis: 'left', seriesType: 'bar' },
        { id: 's2', name: lang === 'tr' ? 'Politika Faizi (%)' : 'Policy Rate (%)', color: '#1d4ed8', axis: 'right', seriesType: 'line' },
      ],
      rows: [
        { id: 'r1', xLabel: '2018', values: { s1: 20.3, s2: 24.0 } },
        { id: 'r2', xLabel: '2019', values: { s1: 11.8, s2: 12.0 } },
        { id: 'r3', xLabel: '2020', values: { s1: 14.6, s2: 17.0 } },
        { id: 'r4', xLabel: '2021', values: { s1: 36.1, s2: 14.0 } },
        { id: 'r5', xLabel: '2022', values: { s1: 64.3, s2: 9.0 } },
        { id: 'r6', xLabel: '2023', values: { s1: 64.8, s2: 42.5 } },
        { id: 'r7', xLabel: '2024', values: { s1: 44.4, s2: 47.5 } },
        { id: 'r8', xLabel: '2025', values: { s1: 30.9, s2: 37.5 } },
        { id: 'r9', xLabel: '2026', values: { s1: 21.5, s2: 28.0 } },
      ],
    }),
  },
  {
    id: 'gdp-growth',
    name: { tr: 'GSYH Büyüme Oranı (%)', en: 'GDP Growth Rate (%)' },
    description: {
      tr: 'Reel GSYH yıllık büyüme hızındaki konjonktürel dalgalanmaları gösterir.',
      en: 'Tracks annual real GDP growth fluctuations across business cycles.',
    },
    build: (lang) => ({
      templateId: 'gdp-growth',
      chartType: 'bar',
      title: lang === 'tr' ? 'Reel GSYH Büyüme Oranı (%)' : 'Real GDP Growth Rate (%)',
      xLabel: lang === 'tr' ? 'Yıl' : 'Year',
      yLabel: lang === 'tr' ? 'Büyüme (%)' : 'Growth (%)',
      yRightLabel: lang === 'tr' ? 'İkincil Eksen' : 'Secondary Axis',
      series: [
        { id: 's1', name: lang === 'tr' ? 'GSYH Büyüme (%)' : 'GDP Growth (%)', color: '#059669', axis: 'left', seriesType: 'bar' },
      ],
      rows: [
        { id: 'r1', xLabel: '2018', values: { s1: 3.0 } },
        { id: 'r2', xLabel: '2019', values: { s1: 0.8 } },
        { id: 'r3', xLabel: '2020', values: { s1: 1.9 } },
        { id: 'r4', xLabel: '2021', values: { s1: 11.4 } },
        { id: 'r5', xLabel: '2022', values: { s1: 5.5 } },
        { id: 'r6', xLabel: '2023', values: { s1: 5.1 } },
        { id: 'r7', xLabel: '2024', values: { s1: 3.2 } },
        { id: 'r8', xLabel: '2025', values: { s1: 3.4 } },
        { id: 'r9', xLabel: '2026', values: { s1: 3.8 } },
      ],
    }),
  },
  {
    id: 'fx-trend',
    name: { tr: 'Döviz Kuru Trendi', en: 'Exchange Rate Trend' },
    description: {
      tr: 'Yıllık ortalama USD/TL ve EUR/TL kur seyrini karşılaştırır.',
      en: 'Tracks annual average USD/TRY and EUR/TRY exchange rate trends.',
    },
    build: (lang) => ({
      templateId: 'fx-trend',
      chartType: 'area',
      title: lang === 'tr' ? 'Yıllık Döviz Kuru Trendi (TL)' : 'Annual Exchange Rate Trend (TRY)',
      xLabel: lang === 'tr' ? 'Yıl' : 'Year',
      yLabel: lang === 'tr' ? 'Kur (TL)' : 'Rate (TRY)',
      yRightLabel: lang === 'tr' ? 'EUR / TL' : 'EUR / TRY',
      series: [
        { id: 's1', name: 'USD / TL', color: '#1d4ed8', axis: 'left', seriesType: 'line' },
        { id: 's2', name: 'EUR / TL', color: '#7c3aed', axis: 'right', seriesType: 'line' },
      ],
      rows: [
        { id: 'r1', xLabel: '2018', values: { s1: 4.8, s2: 5.7 } },
        { id: 'r2', xLabel: '2019', values: { s1: 5.7, s2: 6.4 } },
        { id: 'r3', xLabel: '2020', values: { s1: 7.0, s2: 8.0 } },
        { id: 'r4', xLabel: '2021', values: { s1: 8.9, s2: 10.5 } },
        { id: 'r5', xLabel: '2022', values: { s1: 16.6, s2: 17.4 } },
        { id: 'r6', xLabel: '2023', values: { s1: 23.8, s2: 25.8 } },
        { id: 'r7', xLabel: '2024', values: { s1: 32.8, s2: 35.5 } },
        { id: 'r8', xLabel: '2025', values: { s1: 38.4, s2: 41.8 } },
        { id: 'r9', xLabel: '2026', values: { s1: 43.2, s2: 47.1 } },
      ],
    }),
  },
  {
    id: 'trade-balance',
    name: { tr: 'İhracat–İthalat Dengesi', en: 'Exports–Imports Balance' },
    description: {
      tr: 'Yıllık mal ihracatı ve ithalatı (Milyar $) karşılaştırmasını gösterir.',
      en: 'Compares annual merchandise exports and imports (Billion USD).',
    },
    build: (lang) => ({
      templateId: 'trade-balance',
      chartType: 'bar',
      title: lang === 'tr' ? 'İhracat & İthalat Dengesi (Milyar $)' : 'Exports & Imports Balance (Bn USD)',
      xLabel: lang === 'tr' ? 'Yıl' : 'Year',
      yLabel: lang === 'tr' ? 'Milyar USD' : 'Billion USD',
      yRightLabel: lang === 'tr' ? 'İthalat (Mlr $)' : 'Imports (Bn $)',
      series: [
        { id: 's1', name: lang === 'tr' ? 'İhracat (Mlr $)' : 'Exports (Bn $)', color: '#059669', axis: 'left', seriesType: 'bar' },
        { id: 's2', name: lang === 'tr' ? 'İthalat (Mlr $)' : 'Imports (Bn $)', color: '#dc2626', axis: 'right', seriesType: 'line' },
      ],
      rows: [
        { id: 'r1', xLabel: '2018', values: { s1: 177, s2: 231 } },
        { id: 'r2', xLabel: '2019', values: { s1: 181, s2: 210 } },
        { id: 'r3', xLabel: '2020', values: { s1: 170, s2: 220 } },
        { id: 'r4', xLabel: '2021', values: { s1: 225, s2: 271 } },
        { id: 'r5', xLabel: '2022', values: { s1: 254, s2: 364 } },
        { id: 'r6', xLabel: '2023', values: { s1: 256, s2: 362 } },
        { id: 'r7', xLabel: '2024', values: { s1: 262, s2: 344 } },
        { id: 'r8', xLabel: '2025', values: { s1: 274, s2: 355 } },
        { id: 'r9', xLabel: '2026', values: { s1: 288, s2: 365 } },
      ],
    }),
  },
];

export function getDefaultTimeSeries(lang: Language): TimeSeriesState {
  return TIME_SERIES_TEMPLATES[0].build(lang);
}

export function getDefaultCustomStudio(lang: Language): CustomStudioState {
  return {
    chartType: 'combo',
    title: lang === 'tr' ? 'GSYH & Büyüme Raporu' : 'GDP & Growth Report',
    xLabel: lang === 'tr' ? 'Yıl' : 'Year',
    yLabel: lang === 'tr' ? 'GSYH (Milyar $)' : 'GDP (Bn $)',
    yRightLabel: lang === 'tr' ? 'Büyüme Oranı (%)' : 'Growth Rate (%)',
    series: [
      { id: 's1', name: lang === 'tr' ? 'GSYH (Mlr $)' : 'GDP (Bn $)', color: '#1d4ed8', axis: 'left', seriesType: 'bar' },
      { id: 's2', name: lang === 'tr' ? 'Büyüme (%)' : 'Growth (%)', color: '#dc2626', axis: 'right', seriesType: 'line' },
    ],
    rows: [
      { id: 'r1', xLabel: '2021', values: { s1: 819, s2: 11.4 } },
      { id: 'r2', xLabel: '2022', values: { s1: 907, s2: 5.5 } },
      { id: 'r3', xLabel: '2023', values: { s1: 1118, s2: 5.1 } },
      { id: 'r4', xLabel: '2024', values: { s1: 1322, s2: 3.2 } },
      { id: 'r5', xLabel: '2025', values: { s1: 1410, s2: 3.4 } },
    ],
  };
}

const DEFAULT_SERIES_COLORS = ['#1d4ed8', '#dc2626', '#059669'];

/**
 * Parses pasted Excel (tab-separated) or CSV (comma/semicolon-separated) text
 * into series definitions + data rows (up to 3 series, safe numeric clamping).
 */
export function parseQuickPasteData(
  rawText: string,
  lang: Language
): { series: DataSeriesDef[]; rows: DataRowPoint[] } | null {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return null;

  const first = lines[0];
  const delimiter = first.includes('\t')
    ? '\t'
    : first.includes(';')
      ? ';'
      : ',';

  const splitLine = (line: string) =>
    line.split(delimiter).map((cell) => cell.trim().replace(/^"|"$/g, ''));

  const firstCells = splitLine(lines[0]);
  if (firstCells.length < 2) return null;

  // Detect whether first row is header (non-numeric values in column 1+)
  const col1Val = Number(firstCells[1].replace(',', '.'));
  const hasHeader = Number.isNaN(col1Val);

  const numSeries = Math.min(3, Math.max(1, firstCells.length - 1));
  const series: DataSeriesDef[] = [];
  for (let i = 0; i < numSeries; i++) {
    const fallback = lang === 'tr' ? `Seri ${i + 1}` : `Series ${i + 1}`;
    series.push({
      id: `s${i + 1}`,
      name: hasHeader && firstCells[i + 1] ? firstCells[i + 1] : fallback,
      color: DEFAULT_SERIES_COLORS[i % DEFAULT_SERIES_COLORS.length],
      axis: i === numSeries - 1 && numSeries > 1 ? 'right' : 'left',
      seriesType: i === numSeries - 1 && numSeries > 1 ? 'line' : 'bar',
    });
  }

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const rows: DataRowPoint[] = [];

  dataLines.forEach((line, idx) => {
    const cells = splitLine(line);
    if (cells.length < 2) return;
    const values: Record<string, number> = {};
    series.forEach((ser, sIdx) => {
      const rawNum = (cells[sIdx + 1] ?? '0').replace(',', '.');
      const parsed = parseFloat(rawNum);
      values[ser.id] = Number.isFinite(parsed) ? Math.max(-1e6, Math.min(1e6, parsed)) : 0;
    });
    rows.push({
      id: `r_${Date.now()}_${idx}`,
      xLabel: cells[0] || `${idx + 1}`,
      values,
    });
  });

  if (rows.length < 2) return null;
  return { series, rows };
}

export function getDataSeriesComparison(
  series: DataSeriesDef[],
  rows: DataRowPoint[],
  lang: Language
): ComparisonRow[] {
  if (rows.length === 0 || series.length === 0) return [];
  const firstRow = rows[0];
  const lastRow = rows[rows.length - 1];

  const metrics: ComparisonRow[] = [];
  series.forEach((ser, idx) => {
    const vals = rows.map((r) => r.values[ser.id] ?? 0);
    const startVal = firstRow.values[ser.id] ?? 0;
    const endVal = lastRow.values[ser.id] ?? 0;
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const maxVal = Math.max(...vals);

    metrics.push({
      id: `${ser.id}_trend`,
      label: `${ser.name} (${firstRow.xLabel} → ${lastRow.xLabel})`,
      symbol: `S${idx + 1}`,
      baseline: startVal,
      current: endVal,
      delta: endVal - startVal,
      higherIsBetter: null,
    });
    metrics.push({
      id: `${ser.id}_stats`,
      label:
        lang === 'tr'
          ? `${ser.name} (Ortalama / Zirve)`
          : `${ser.name} (Average / Peak)`,
      symbol: 'Avg',
      baseline: avg,
      current: maxVal,
      delta: maxVal - avg,
      higherIsBetter: null,
    });
  });

  return metrics;
}

export function getDataSeriesCommentary(
  title: string,
  series: DataSeriesDef[],
  rows: DataRowPoint[],
  lang: Language
): string {
  if (rows.length === 0 || series.length === 0) {
    return lang === 'tr'
      ? 'Grafiği görüntülemek için veri tablosuna en az 2 satır ve 1 seri ekleyin.'
      : 'Add at least 2 rows and 1 series in the data table to render the chart.';
  }

  const primary = series[0];
  const vals = rows.map((r) => r.values[primary.id] ?? 0);
  const startVal = vals[0];
  const endVal = vals[vals.length - 1];
  const diff = endVal - startVal;
  const maxVal = Math.max(...vals);
  const maxIdx = vals.indexOf(maxVal);
  const peakLabel = rows[maxIdx]?.xLabel ?? '';
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;

  const startLabel = rows[0].xLabel;
  const endLabel = rows[rows.length - 1].xLabel;

  if (lang === 'tr') {
    const dir = diff > 0.05 ? 'yükselerek' : diff < -0.05 ? 'gerileyerek' : 'yatay seyrederek';
    return `${title} serisinde "${primary.name}" göstergesi ${startLabel} (${startVal.toFixed(1)}) ile ${endLabel} (${endVal.toFixed(1)}) arasında ${dir} ${diff >= 0 ? '+' : ''}${diff.toFixed(1)} birim değişim göstermiştir. Dönem ortalaması ${avg.toFixed(1)} olup en yüksek değer ${peakLabel} döneminde (${maxVal.toFixed(1)}) kaydedilmiştir.`;
  }

  const dir = diff > 0.05 ? 'rose' : diff < -0.05 ? 'declined' : 'remained flat';
  return `In "${title}", ${primary.name} ${dir} from ${startVal.toFixed(1)} (${startLabel}) to ${endVal.toFixed(1)} (${endLabel}), a net change of ${diff >= 0 ? '+' : ''}${diff.toFixed(1)}. The period average stands at ${avg.toFixed(1)}, peaking at ${maxVal.toFixed(1)} in ${peakLabel}.`;
}
