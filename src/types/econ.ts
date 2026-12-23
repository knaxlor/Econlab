export type Language = 'tr' | 'en';

export type UiMode = 'simple' | 'advanced';

export type PaletteId = 'academic' | 'bw' | 'pastel';

export type ChartType = 'line' | 'bar' | 'area' | 'scatter' | 'combo';

export type SeriesAxis = 'left' | 'right';
export type ComboSeriesType = 'bar' | 'line';

export type ModelId =
  | 'supply-demand'
  | 'monopoly'
  | 'is-lm'
  | 'ad-as'
  | 'ppf'
  | 'consumer'
  | 'short-run-costs'
  | 'phillips'
  | 'forex'
  | 'time-series'
  | 'custom-studio';

export interface SupplyDemandParams {
  a: number;
  b: number;
  c: number;
  d: number;
  taxEnabled: boolean;
  tax: number;
  ceilingEnabled: boolean;
  priceCeiling: number;
  floorEnabled: boolean;
  priceFloor: number;
}

export interface MonopolyParams {
  a: number;
  b: number;
  F: number;
  c: number;
  d: number;
}

export interface IsLmParams {
  G: number;
  T: number;
  MP: number;
  mpc: number;
}

export interface AdAsParams {
  adShock: number;
  srasShock: number;
  Yp: number;
  srasSlope: number;
}

export interface PpfParams {
  xMaxCap: number; // Max capacity for Good X
  yMaxCap: number; // Max capacity for Good Y
  alpha: number; // Concavity (1 = linear constant opp. cost, >1 = bowed-out)
  pointX: number; // Interactive test point X
  pointY: number; // Interactive test point Y
}

export interface ConsumerParams {
  income: number; // I
  px: number; // Price of X
  py: number; // Price of Y
  alpha: number; // Cobb-Douglas weight on X (U = X^alpha * Y^(1-alpha))
}

export interface ShortRunCostParams {
  F: number; // Fixed cost
  ac: number; // Base variable cost coefficient
  bc: number; // Scale efficiency coefficient (U-shape depth)
  marketPrice: number; // Competitive market price P
}

export interface PhillipsParams {
  un: number; // Natural rate of unemployment (LRPC)
  piE: number; // Expected inflation
  u: number; // Actual unemployment rate
  slope: number; // Trade-off slope beta
  supplyShock: number; // Cost-push inflation shock epsilon
}

export interface ForexParams {
  domesticRate: number; // Yerli faiz oranı (%)
  foreignRate: number; // Yabancı faiz oranı (%)
  inflationDiff: number; // Enflasyon farkı (π_dom - π_for %)
  exportTourism: number; // İhracat & turizm döviz girişi (Mlr $)
  cbIntervention: number; // MB müdahalesi (+ rezerv satışı, - rezerv alımı)
}

export interface DataSeriesDef {
  id: string;
  name: string;
  color: string;
  axis?: SeriesAxis;
  seriesType?: ComboSeriesType;
}

export interface DataRowPoint {
  id: string;
  xLabel: string;
  values: Record<string, number>;
}

export type TimeSeriesTemplateId =
  | 'gdp-combo'
  | 'trade-coverage-combo'
  | 'inflation-fx-combo'
  | 'inflation-rate'
  | 'gdp-growth'
  | 'fx-trend'
  | 'trade-balance';

export interface TimeSeriesState {
  templateId: TimeSeriesTemplateId;
  chartType: ChartType;
  title: string;
  xLabel: string;
  yLabel: string;
  yRightLabel: string;
  series: DataSeriesDef[];
  rows: DataRowPoint[];
}

export interface CustomStudioState {
  chartType: ChartType;
  title: string;
  xLabel: string;
  yLabel: string;
  yRightLabel: string;
  series: DataSeriesDef[];
  rows: DataRowPoint[];
}

export interface GraphOptions {
  showGrid: boolean;
  showEquilibriumGuides: boolean;
  showBaseline: boolean;
  showShadedAreas: boolean;
  showCurveLabels: boolean;
  showShiftArrows: boolean;
  customTitle: string;
  customXLabel: string;
  customYLabel: string;
  palette: PaletteId;
  strokeScale: number; // 0.75 | 1 | 1.35
  customPointEnabled: boolean;
  customPointLabel: string;
  customPointX: number;
  customPointY: number;
  customPointRefLines: boolean;
  pngTransparent: boolean;
}

export const DEFAULT_GRAPH_OPTIONS: GraphOptions = {
  showGrid: true,
  showEquilibriumGuides: true,
  showBaseline: true,
  showShadedAreas: true,
  showCurveLabels: true,
  showShiftArrows: true,
  customTitle: '',
  customXLabel: '',
  customYLabel: '',
  palette: 'academic',
  strokeScale: 1,
  customPointEnabled: false,
  customPointLabel: 'A',
  customPointX: 30,
  customPointY: 65,
  customPointRefLines: true,
  pngTransparent: false,
};

export interface ComparisonRow {
  id: string;
  label: string;
  symbol: string;
  baseline: number | string;
  current: number | string;
  delta?: number;
  unit?: string;
  format?: 'number' | 'percent' | 'currency' | 'text';
  higherIsBetter?: boolean | null;
}

export interface Preset<T> {
  id: string;
  name: { tr: string; en: string };
  description: { tr: string; en: string };
  params: T;
}

export interface ChartTheme {
  isDark: boolean;
  palette: PaletteId;
  bg: string;
  grid: string;
  axis: string;
  axisText: string;
  mutedCurve: string;
  demand: string;
  supply: string;
  mr: string;
  atc: string;
  is: string;
  lm: string;
  lras: string;
  csFill: string;
  csStroke: string;
  psFill: string;
  psStroke: string;
  taxFill: string;
  taxStroke: string;
  dwlFill: string;
  dwlStroke: string;
  profitFill: string;
  profitStroke: string;
  lossFill: string;
  lossStroke: string;
  ceilingColor: string;
  floorColor: string;
  crowdFill: string;
  crowdStroke: string;
  inflationFill: string;
  recessionFill: string;
  eqDot: string;
  eqRefDot: string;
  labelBg: string;
  labelText: string;
}

export const LIGHT_CHART_THEME: ChartTheme = {
  isDark: false,
  palette: 'academic',
  bg: '#ffffff',
  grid: '#e7e5e4',
  axis: '#292524',
  axisText: '#57534e',
  mutedCurve: '#a8a29e',
  demand: '#1d4ed8',
  supply: '#dc2626',
  mr: '#7c3aed',
  atc: '#0d9488',
  is: '#1d4ed8',
  lm: '#b45309',
  lras: '#15803d',
  csFill: 'rgba(37, 99, 235, 0.16)',
  csStroke: '#2563eb',
  psFill: 'rgba(16, 185, 129, 0.17)',
  psStroke: '#059669',
  taxFill: 'rgba(139, 92, 246, 0.22)',
  taxStroke: '#7c3aed',
  dwlFill: 'rgba(239, 68, 68, 0.24)',
  dwlStroke: '#dc2626',
  profitFill: 'rgba(16, 185, 129, 0.22)',
  profitStroke: '#059669',
  lossFill: 'rgba(225, 29, 72, 0.20)',
  lossStroke: '#e11d48',
  ceilingColor: '#d97706',
  floorColor: '#0284c7',
  crowdFill: 'rgba(234, 88, 12, 0.18)',
  crowdStroke: '#ea580c',
  inflationFill: 'rgba(239, 68, 68, 0.15)',
  recessionFill: 'rgba(37, 99, 235, 0.14)',
  eqDot: '#0f172a',
  eqRefDot: '#78716c',
  labelBg: '#ffffff',
  labelText: '#1c1917',
};

export const DARK_CHART_THEME: ChartTheme = {
  isDark: true,
  palette: 'academic',
  bg: '#111622',
  grid: '#1f293d',
  axis: '#cbd5e1',
  axisText: '#94a3b8',
  mutedCurve: '#64748b',
  demand: '#60a5fa',
  supply: '#f87171',
  mr: '#a78bfa',
  atc: '#2dd4bf',
  is: '#60a5fa',
  lm: '#fbbf24',
  lras: '#4ade80',
  csFill: 'rgba(96, 165, 250, 0.20)',
  csStroke: '#60a5fa',
  psFill: 'rgba(52, 211, 153, 0.20)',
  psStroke: '#34d399',
  taxFill: 'rgba(167, 139, 250, 0.25)',
  taxStroke: '#a78bfa',
  dwlFill: 'rgba(248, 113, 113, 0.26)',
  dwlStroke: '#f87171',
  profitFill: 'rgba(52, 211, 153, 0.24)',
  profitStroke: '#34d399',
  lossFill: 'rgba(251, 113, 133, 0.24)',
  lossStroke: '#fb7185',
  ceilingColor: '#fbbf24',
  floorColor: '#38bdf8',
  crowdFill: 'rgba(251, 146, 60, 0.22)',
  crowdStroke: '#fb923c',
  inflationFill: 'rgba(248, 113, 113, 0.18)',
  recessionFill: 'rgba(96, 165, 250, 0.18)',
  eqDot: '#f8fafc',
  eqRefDot: '#94a3b8',
  labelBg: '#111622',
  labelText: '#f1f5f9',
};

export const BW_LIGHT_THEME: ChartTheme = {
  isDark: false,
  palette: 'bw',
  bg: '#ffffff',
  grid: '#e5e5e5',
  axis: '#0a0a0a',
  axisText: '#404040',
  mutedCurve: '#a3a3a3',
  demand: '#171717',
  supply: '#404040',
  mr: '#525252',
  atc: '#262626',
  is: '#171717',
  lm: '#525252',
  lras: '#0a0a0a',
  csFill: 'rgba(23, 23, 23, 0.10)',
  csStroke: '#262626',
  psFill: 'rgba(23, 23, 23, 0.18)',
  psStroke: '#404040',
  taxFill: 'rgba(23, 23, 23, 0.26)',
  taxStroke: '#171717',
  dwlFill: 'rgba(23, 23, 23, 0.34)',
  dwlStroke: '#0a0a0a',
  profitFill: 'rgba(23, 23, 23, 0.16)',
  profitStroke: '#171717',
  lossFill: 'rgba(23, 23, 23, 0.28)',
  lossStroke: '#0a0a0a',
  ceilingColor: '#262626',
  floorColor: '#525252',
  crowdFill: 'rgba(23, 23, 23, 0.16)',
  crowdStroke: '#171717',
  inflationFill: 'rgba(23, 23, 23, 0.20)',
  recessionFill: 'rgba(23, 23, 23, 0.11)',
  eqDot: '#0a0a0a',
  eqRefDot: '#737373',
  labelBg: '#ffffff',
  labelText: '#0a0a0a',
};

export const BW_DARK_THEME: ChartTheme = {
  ...BW_LIGHT_THEME,
  isDark: true,
  bg: '#111622',
  grid: '#262e3d',
  axis: '#e5e7eb',
  axisText: '#9ca3af',
  mutedCurve: '#6b7280',
  demand: '#f9fafb',
  supply: '#d1d5db',
  mr: '#9ca3af',
  atc: '#e5e7eb',
  is: '#f9fafb',
  lm: '#d1d5db',
  lras: '#ffffff',
  csFill: 'rgba(249, 250, 251, 0.12)',
  csStroke: '#e5e7eb',
  psFill: 'rgba(249, 250, 251, 0.20)',
  psStroke: '#d1d5db',
  taxFill: 'rgba(249, 250, 251, 0.28)',
  taxStroke: '#f9fafb',
  dwlFill: 'rgba(249, 250, 251, 0.35)',
  dwlStroke: '#ffffff',
  profitFill: 'rgba(249, 250, 251, 0.18)',
  profitStroke: '#f9fafb',
  lossFill: 'rgba(249, 250, 251, 0.28)',
  lossStroke: '#e5e7eb',
  ceilingColor: '#e5e7eb',
  floorColor: '#d1d5db',
  crowdFill: 'rgba(249, 250, 251, 0.18)',
  crowdStroke: '#f9fafb',
  inflationFill: 'rgba(249, 250, 251, 0.22)',
  recessionFill: 'rgba(249, 250, 251, 0.12)',
  eqDot: '#ffffff',
  eqRefDot: '#9ca3af',
  labelBg: '#111622',
  labelText: '#f9fafb',
};

export const PASTEL_LIGHT_THEME: ChartTheme = {
  isDark: false,
  palette: 'pastel',
  bg: '#fffdfa',
  grid: '#f1ebe4',
  axis: '#44403c',
  axisText: '#78716c',
  mutedCurve: '#c7bfb5',
  demand: '#5b8def',
  supply: '#e87a7a',
  mr: '#9f85e3',
  atc: '#4db6ac',
  is: '#5b8def',
  lm: '#e6a15c',
  lras: '#66bb8a',
  csFill: 'rgba(91, 141, 239, 0.16)',
  csStroke: '#5b8def',
  psFill: 'rgba(102, 187, 138, 0.18)',
  psStroke: '#52a876',
  taxFill: 'rgba(159, 133, 227, 0.22)',
  taxStroke: '#8d71d6',
  dwlFill: 'rgba(232, 122, 122, 0.24)',
  dwlStroke: '#d96666',
  profitFill: 'rgba(102, 187, 138, 0.22)',
  profitStroke: '#52a876',
  lossFill: 'rgba(232, 122, 145, 0.22)',
  lossStroke: '#d96680',
  ceilingColor: '#e6a15c',
  floorColor: '#67b7dc',
  crowdFill: 'rgba(230, 161, 92, 0.20)',
  crowdStroke: '#d98a3f',
  inflationFill: 'rgba(232, 122, 122, 0.16)',
  recessionFill: 'rgba(91, 141, 239, 0.15)',
  eqDot: '#334155',
  eqRefDot: '#a8a29e',
  labelBg: '#fffdfa',
  labelText: '#292524',
};

export const PASTEL_DARK_THEME: ChartTheme = {
  ...PASTEL_LIGHT_THEME,
  isDark: true,
  bg: '#131724',
  grid: '#232a3d',
  axis: '#cbd5e1',
  axisText: '#94a3b8',
  mutedCurve: '#64748b',
  demand: '#93c5fd',
  supply: '#fda4af',
  mr: '#c4b5fd',
  atc: '#5eead4',
  is: '#93c5fd',
  lm: '#fcd34d',
  lras: '#86efac',
  csStroke: '#93c5fd',
  psStroke: '#86efac',
  taxStroke: '#c4b5fd',
  dwlStroke: '#fda4af',
  profitStroke: '#86efac',
  lossStroke: '#fda4af',
  ceilingColor: '#fcd34d',
  floorColor: '#7dd3fc',
  crowdStroke: '#fdba74',
  eqDot: '#f8fafc',
  eqRefDot: '#94a3b8',
  labelBg: '#131724',
  labelText: '#f1f5f9',
};

export function getChartTheme(isDark: boolean, palette: PaletteId): ChartTheme {
  if (palette === 'bw') return isDark ? BW_DARK_THEME : BW_LIGHT_THEME;
  if (palette === 'pastel') return isDark ? PASTEL_DARK_THEME : PASTEL_LIGHT_THEME;
  return isDark ? DARK_CHART_THEME : LIGHT_CHART_THEME;
}
