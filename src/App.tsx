import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AreaChart,
  BarChart2,
  BarChart3,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Compass,
  DollarSign,
  Download,
  FileSpreadsheet,
  Flame,
  GitCompareArrows,
  Image as ImageIcon,
  Languages,
  Layers,
  LineChart,
  Moon,
  PenTool,
  Scale,
  ScatterChart,
  ShoppingBag,
  Sparkles,
  Sun,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_GRAPH_OPTIONS,
  getChartTheme,
  type AdAsParams,
  type ChartType,
  type ConsumerParams,
  type CustomStudioState,
  type ForexParams,
  type GraphOptions,
  type IsLmParams,
  type Language,
  type ModelId,
  type MonopolyParams,
  type PhillipsParams,
  type PpfParams,
  type ShortRunCostParams,
  type SupplyDemandParams,
  type TimeSeriesState,
  type UiMode,
} from './types/econ';
import { MODEL_META, UI_TEXT } from './i18n/translations';
import {
  DEFAULT_SUPPLY_DEMAND,
  getSupplyDemandCommentary,
  getSupplyDemandComparison,
} from './math/supplyDemand';
import {
  DEFAULT_MONOPOLY,
  getMonopolyCommentary,
  getMonopolyComparison,
} from './math/monopoly';
import {
  DEFAULT_IS_LM,
  getIsLmCommentary,
  getIsLmComparison,
} from './math/isLm';
import {
  DEFAULT_AD_AS,
  getAdAsCommentary,
  getAdAsComparison,
} from './math/adAs';
import {
  DEFAULT_PPF,
  getPpfCommentary,
  getPpfComparison,
} from './math/ppf';
import {
  DEFAULT_CONSUMER,
  getConsumerCommentary,
  getConsumerComparison,
} from './math/consumer';
import {
  DEFAULT_SHORT_RUN_COSTS,
  getShortRunCostsCommentary,
  getShortRunCostsComparison,
} from './math/shortRunCosts';
import {
  DEFAULT_PHILLIPS,
  getPhillipsCommentary,
  getPhillipsComparison,
} from './math/phillips';
import {
  DEFAULT_FOREX,
  getForexCommentary,
  getForexComparison,
} from './math/forex';
import {
  getDataSeriesCommentary,
  getDataSeriesComparison,
  getDefaultCustomStudio,
  getDefaultTimeSeries,
} from './math/timeSeries';
import { SupplyDemandChart } from './components/charts/SupplyDemandChart';
import { MonopolyChart } from './components/charts/MonopolyChart';
import { IsLmChart } from './components/charts/IsLmChart';
import { AdAsChart } from './components/charts/AdAsChart';
import { PpfChart } from './components/charts/PpfChart';
import { ConsumerChart } from './components/charts/ConsumerChart';
import { ShortRunCostsChart } from './components/charts/ShortRunCostsChart';
import { PhillipsChart } from './components/charts/PhillipsChart';
import { ForexChart } from './components/charts/ForexChart';
import { DataSeriesChart } from './components/charts/DataSeriesChart';
import { ControlPanel } from './components/ControlPanel';
import { AnalysisPanel } from './components/AnalysisPanel';
import { downloadCleanSvg, downloadHighResPng } from './utils/exportGraph';

const MODEL_IDS: ModelId[] = [
  'supply-demand',
  'monopoly',
  'is-lm',
  'ad-as',
  'ppf',
  'consumer',
  'short-run-costs',
  'phillips',
  'forex',
  'time-series',
  'custom-studio',
];

const MODEL_ICONS: Record<ModelId, React.ReactNode> = {
  'supply-demand': <Scale className="w-3.5 h-3.5" />,
  monopoly: <BarChart3 className="w-3.5 h-3.5" />,
  'is-lm': <Activity className="w-3.5 h-3.5" />,
  'ad-as': <TrendingUp className="w-3.5 h-3.5" />,
  ppf: <Compass className="w-3.5 h-3.5" />,
  consumer: <ShoppingBag className="w-3.5 h-3.5" />,
  'short-run-costs': <Layers className="w-3.5 h-3.5" />,
  phillips: <Flame className="w-3.5 h-3.5" />,
  forex: <DollarSign className="w-3.5 h-3.5" />,
  'time-series': <CalendarRange className="w-3.5 h-3.5" />,
  'custom-studio': <PenTool className="w-3.5 h-3.5" />,
};

export function App() {
  const [activeModel, setActiveModel] = useState<ModelId>('supply-demand');
  const [uiMode, setUiMode] = useState<UiMode>('advanced');
  const [lang, setLang] = useState<Language>('tr');
  const [bilingual, setBilingual] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(false);

  const [sdParams, setSdParams] = useState<SupplyDemandParams>(DEFAULT_SUPPLY_DEMAND);
  const [monoParams, setMonoParams] = useState<MonopolyParams>(DEFAULT_MONOPOLY);
  const [isLmParams, setIsLmParams] = useState<IsLmParams>(DEFAULT_IS_LM);
  const [adAsParams, setAdAsParams] = useState<AdAsParams>(DEFAULT_AD_AS);
  const [ppfParams, setPpfParams] = useState<PpfParams>(DEFAULT_PPF);
  const [consumerParams, setConsumerParams] = useState<ConsumerParams>(DEFAULT_CONSUMER);
  const [costParams, setCostParams] = useState<ShortRunCostParams>(DEFAULT_SHORT_RUN_COSTS);
  const [phillipsParams, setPhillipsParams] = useState<PhillipsParams>(DEFAULT_PHILLIPS);
  const [forexParams, setForexParams] = useState<ForexParams>(DEFAULT_FOREX);
  const [timeSeriesState, setTimeSeriesState] = useState<TimeSeriesState>(() =>
    getDefaultTimeSeries('tr')
  );
  const [customStudioState, setCustomStudioState] = useState<CustomStudioState>(() =>
    getDefaultCustomStudio('tr')
  );
  const [graphOptions, setGraphOptions] = useState<GraphOptions>(DEFAULT_GRAPH_OPTIONS);

  const [exportingExcel, setExportingExcel] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  };

  const t = UI_TEXT[lang];
  const chartTheme = getChartTheme(isDark, graphOptions.palette);

  const comparisonRows = useMemo(() => {
    switch (activeModel) {
      case 'supply-demand':
        return getSupplyDemandComparison(sdParams, lang, bilingual);
      case 'monopoly':
        return getMonopolyComparison(monoParams, lang, bilingual);
      case 'is-lm':
        return getIsLmComparison(isLmParams, lang, bilingual);
      case 'ad-as':
        return getAdAsComparison(adAsParams, lang, bilingual);
      case 'ppf':
        return getPpfComparison(ppfParams, lang, bilingual);
      case 'consumer':
        return getConsumerComparison(consumerParams, lang, bilingual);
      case 'short-run-costs':
        return getShortRunCostsComparison(costParams, lang, bilingual);
      case 'phillips':
        return getPhillipsComparison(phillipsParams, lang, bilingual);
      case 'forex':
        return getForexComparison(forexParams, lang, bilingual);
      case 'time-series':
        return getDataSeriesComparison(timeSeriesState.series, timeSeriesState.rows, lang);
      case 'custom-studio':
        return getDataSeriesComparison(customStudioState.series, customStudioState.rows, lang);
    }
  }, [
    activeModel,
    sdParams,
    monoParams,
    isLmParams,
    adAsParams,
    ppfParams,
    consumerParams,
    costParams,
    phillipsParams,
    forexParams,
    timeSeriesState,
    customStudioState,
    lang,
    bilingual,
  ]);

  const commentary = useMemo(() => {
    switch (activeModel) {
      case 'supply-demand':
        return getSupplyDemandCommentary(sdParams, lang, bilingual);
      case 'monopoly':
        return getMonopolyCommentary(monoParams, lang, bilingual);
      case 'is-lm':
        return getIsLmCommentary(isLmParams, lang, bilingual);
      case 'ad-as':
        return getAdAsCommentary(adAsParams, lang, bilingual);
      case 'ppf':
        return getPpfCommentary(ppfParams, lang, bilingual);
      case 'consumer':
        return getConsumerCommentary(consumerParams, lang, bilingual);
      case 'short-run-costs':
        return getShortRunCostsCommentary(costParams, lang, bilingual);
      case 'phillips':
        return getPhillipsCommentary(phillipsParams, lang, bilingual);
      case 'forex':
        return getForexCommentary(forexParams, lang, bilingual);
      case 'time-series':
        return getDataSeriesCommentary(
          timeSeriesState.title,
          timeSeriesState.series,
          timeSeriesState.rows,
          lang
        );
      case 'custom-studio':
        return getDataSeriesCommentary(
          customStudioState.title,
          customStudioState.series,
          customStudioState.rows,
          lang
        );
    }
  }, [
    activeModel,
    sdParams,
    monoParams,
    isLmParams,
    adAsParams,
    ppfParams,
    consumerParams,
    costParams,
    phillipsParams,
    forexParams,
    timeSeriesState,
    customStudioState,
    lang,
    bilingual,
  ]);

  const handleReset = () => {
    switch (activeModel) {
      case 'supply-demand':
        setSdParams(DEFAULT_SUPPLY_DEMAND);
        break;
      case 'monopoly':
        setMonoParams(DEFAULT_MONOPOLY);
        break;
      case 'is-lm':
        setIsLmParams(DEFAULT_IS_LM);
        break;
      case 'ad-as':
        setAdAsParams(DEFAULT_AD_AS);
        break;
      case 'ppf':
        setPpfParams(DEFAULT_PPF);
        break;
      case 'consumer':
        setConsumerParams(DEFAULT_CONSUMER);
        break;
      case 'short-run-costs':
        setCostParams(DEFAULT_SHORT_RUN_COSTS);
        break;
      case 'phillips':
        setPhillipsParams(DEFAULT_PHILLIPS);
        break;
      case 'forex':
        setForexParams(DEFAULT_FOREX);
        break;
      case 'time-series':
        setTimeSeriesState(getDefaultTimeSeries(lang));
        break;
      case 'custom-studio':
        setCustomStudioState(getDefaultCustomStudio(lang));
        break;
    }
  };

  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      const { exportModelToExcel } = await import('./utils/exportExcel');
      await exportModelToExcel({
        model: activeModel,
        lang,
        sdParams,
        monoParams,
        isLmParams,
        adAsParams,
        ppfParams,
        consumerParams,
        costParams,
        phillipsParams,
        forexParams,
        timeSeriesState,
        customStudioState,
      });
      showToast(t.exportSuccessExcel);
    } catch (err) {
      console.error(err);
      showToast(t.exportError);
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPng = async () => {
    if (!svgRef.current) return;
    try {
      await downloadHighResPng(
        svgRef.current,
        `EconLab_${activeModel}_${lang.toUpperCase()}.png`,
        graphOptions.palette,
        graphOptions.pngTransparent
      );
      showToast(t.exportSuccessPng);
    } catch (err) {
      console.error(err);
      showToast(t.exportError);
    }
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    try {
      downloadCleanSvg(
        svgRef.current,
        `EconLab_${activeModel}_${lang.toUpperCase()}.svg`,
        graphOptions.palette,
        graphOptions.pngTransparent
      );
      showToast(t.exportSuccessSvg);
    } catch (err) {
      console.error(err);
      showToast(t.exportError);
    }
  };

  const activeMeta = MODEL_META[activeModel];
  const supportsChartTypeSwitcher =
    activeModel === 'time-series' || activeModel === 'custom-studio';
  const activeChartType: ChartType =
    activeModel === 'time-series'
      ? timeSeriesState.chartType
      : customStudioState.chartType;

  const setActiveChartType = (next: ChartType) => {
    const ensureComboAxes = <T extends { series: Array<{ axis?: 'left' | 'right'; seriesType?: 'bar' | 'line' }> }>(
      prev: T
    ): T => {
      if (next !== 'combo' || prev.series.length < 2) return prev;
      if (prev.series.some((s) => s.axis === 'right')) return prev;
      return {
        ...prev,
        series: prev.series.map((s, idx) => ({
          ...s,
          axis: idx === prev.series.length - 1 ? 'right' : 'left',
          seriesType: idx === prev.series.length - 1 ? 'line' : 'bar',
        })),
      };
    };

    if (activeModel === 'time-series') {
      setTimeSeriesState((prev) => ({ ...ensureComboAxes(prev), chartType: next }));
    } else if (activeModel === 'custom-studio') {
      setCustomStudioState((prev) => ({ ...ensureComboAxes(prev), chartType: next }));
    }
  };

  const chartTypeButtons: Array<{ id: ChartType; label: string; icon: React.ReactNode }> = [
    { id: 'line', label: t.chartLine, icon: <LineChart className="w-3.5 h-3.5" /> },
    { id: 'bar', label: t.chartBar, icon: <BarChart2 className="w-3.5 h-3.5" /> },
    { id: 'area', label: t.chartArea, icon: <AreaChart className="w-3.5 h-3.5" /> },
    { id: 'scatter', label: t.chartScatter, icon: <ScatterChart className="w-3.5 h-3.5" /> },
    { id: 'combo', label: t.chartCombo, icon: <GitCompareArrows className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#faf9f6] dark:bg-[#0c0f14] text-stone-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Academic Navbar */}
      <header className="sticky top-0 z-30 bg-[#faf9f6]/92 dark:bg-[#0c0f14]/92 backdrop-blur-md border-b border-stone-200/90 dark:border-slate-800/90">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-700 dark:bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <LineChart className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-stone-900 dark:text-white leading-none">
                  {t.appTitle}
                </h1>
              </div>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          {/* Right Controls: Simple/Advanced Mode, Bilingual Terms, TR/EN, Theme */}
          <div className="flex items-center gap-2 flex-wrap">
            <div
              className="inline-flex items-center rounded-xl bg-stone-200/80 dark:bg-slate-800/90 p-0.5 border border-stone-200 dark:border-slate-700"
              role="group"
              aria-label="Interface Mode"
            >
              <button
                type="button"
                onClick={() => setUiMode('simple')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  uiMode === 'simple'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-2xs'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t.simpleMode}
              </button>
              <button
                type="button"
                onClick={() => setUiMode('advanced')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  uiMode === 'advanced'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-2xs'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                {t.advancedMode}
              </button>
            </div>

            <button
              type="button"
              title={t.bilingualTooltip}
              onClick={() => setBilingual((b) => !b)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                bilingual
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 shadow-2xs'
                  : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.bilingualTerms}</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  bilingual ? 'bg-blue-600 dark:bg-blue-400' : 'bg-stone-300 dark:bg-slate-600'
                }`}
              />
            </button>

            <div
              className="inline-flex items-center rounded-xl bg-stone-200/75 dark:bg-slate-800/90 p-0.5 border border-stone-200 dark:border-slate-700"
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                onClick={() => setLang('tr')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  lang === 'tr'
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-white shadow-2xs'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                }`}
              >
                <Languages className="w-3 h-3 opacity-70" />
                TR
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-white shadow-2xs'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              title={isDark ? t.lightMode : t.darkMode}
              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* 11-Tab Model & Studio Selector */}
        <nav
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2"
          aria-label="Economics models"
        >
          {MODEL_IDS.map((id) => {
            const meta = MODEL_META[id];
            const isActive = activeModel === id;
            const isStudio = id === 'custom-studio';
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveModel(id)}
                className={`text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? isStudio
                      ? 'bg-violet-50/70 dark:bg-violet-950/40 border-violet-600 dark:border-violet-500 shadow-sm ring-1 ring-violet-600/20'
                      : 'bg-white dark:bg-[#111622] border-blue-600 dark:border-blue-500 shadow-sm ring-1 ring-blue-600/15'
                    : isStudio
                      ? 'bg-violet-50/35 dark:bg-violet-950/20 border-violet-200/80 dark:border-violet-900/60 hover:border-violet-400'
                      : 'bg-white/70 dark:bg-[#111622]/60 border-stone-200/90 dark:border-slate-800 hover:border-stone-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-[#111622]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold truncate ${
                      isActive
                        ? isStudio
                          ? 'text-violet-700 dark:text-violet-300'
                          : 'text-blue-700 dark:text-blue-400'
                        : 'text-stone-800 dark:text-slate-200'
                    }`}
                  >
                    {MODEL_ICONS[id]}
                    <span className="truncate">{meta.shortTitle[lang]}</span>
                  </span>
                  <span
                    className={`text-[9.5px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ${
                      isStudio
                        ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
                        : 'bg-stone-100 dark:bg-slate-800 text-stone-500 dark:text-slate-400'
                    }`}
                  >
                    {meta.category[lang]}
                  </span>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Center SVG Graph + Right Control Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Interactive SVG Graph Card */}
          <div className="lg:col-span-8 bg-white dark:bg-[#111622] border border-stone-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
            {/* Card Header + Chart Type Switcher + Export Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-white tracking-tight">
                  {activeMeta.fullTitle[lang]}
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  {activeMeta.subtitle[lang]}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Chart Type Switcher (Line / Bar / Area / Scatter) */}
                {supportsChartTypeSwitcher && (
                  <div
                    className="inline-flex items-center rounded-xl bg-stone-100 dark:bg-slate-800 p-0.5 border border-stone-200/90 dark:border-slate-700"
                    role="group"
                    aria-label="Chart Type"
                  >
                    {chartTypeButtons.map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => setActiveChartType(btn.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          activeChartType === btn.id
                            ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-2xs'
                            : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {btn.icon}
                        <span>{btn.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {uiMode === 'advanced' && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleExportExcel}
                      disabled={exportingExcel}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white shadow-2xs transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>{exportingExcel ? '...' : t.exportExcel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportPng}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 border border-stone-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{t.exportPng}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGraphOptions((o) => ({ ...o, pngTransparent: !o.pngTransparent }))
                      }
                      className={`px-2 py-1.5 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                        graphOptions.pngTransparent
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300'
                          : 'bg-stone-50 dark:bg-slate-900 border-stone-200 dark:border-slate-700 text-stone-500 dark:text-slate-400'
                      }`}
                    >
                      {graphOptions.pngTransparent ? t.pngBgTransparent : t.pngBgWhite}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportSvg}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 border border-stone-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.exportSvg}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Precision SVG Viewport */}
            <div className="w-full rounded-xl overflow-hidden border border-stone-100 dark:border-slate-800/80">
              {activeModel === 'supply-demand' && (
                <SupplyDemandChart
                  params={sdParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'monopoly' && (
                <MonopolyChart
                  params={monoParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'is-lm' && (
                <IsLmChart
                  params={isLmParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'ad-as' && (
                <AdAsChart
                  params={adAsParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'ppf' && (
                <PpfChart
                  params={ppfParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'consumer' && (
                <ConsumerChart
                  params={consumerParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'short-run-costs' && (
                <ShortRunCostsChart
                  params={costParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'phillips' && (
                <PhillipsChart
                  params={phillipsParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'forex' && (
                <ForexChart
                  params={forexParams}
                  lang={lang}
                  bilingual={bilingual}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'time-series' && (
                <DataSeriesChart
                  title={timeSeriesState.title}
                  xLabel={timeSeriesState.xLabel}
                  yLabel={timeSeriesState.yLabel}
                  yRightLabel={timeSeriesState.yRightLabel}
                  chartType={timeSeriesState.chartType}
                  series={timeSeriesState.series}
                  rows={timeSeriesState.rows}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
              {activeModel === 'custom-studio' && (
                <DataSeriesChart
                  title={customStudioState.title}
                  xLabel={customStudioState.xLabel}
                  yLabel={customStudioState.yLabel}
                  yRightLabel={customStudioState.yRightLabel}
                  chartType={customStudioState.chartType}
                  series={customStudioState.series}
                  rows={customStudioState.rows}
                  theme={chartTheme}
                  options={graphOptions}
                  svgRef={svgRef}
                />
              )}
            </div>

            <div className="text-[11px] text-stone-400 dark:text-slate-500 px-1">
              <span>{t.hoverHint}</span>
            </div>
          </div>

          {/* Right Parameter, Data Table & Customization Panel */}
          <div className="lg:col-span-4">
            <ControlPanel
              activeModel={activeModel}
              uiMode={uiMode}
              lang={lang}
              bilingual={bilingual}
              sdParams={sdParams}
              setSdParams={setSdParams}
              monoParams={monoParams}
              setMonoParams={setMonoParams}
              isLmParams={isLmParams}
              setIsLmParams={setIsLmParams}
              adAsParams={adAsParams}
              setAdAsParams={setAdAsParams}
              ppfParams={ppfParams}
              setPpfParams={setPpfParams}
              consumerParams={consumerParams}
              setConsumerParams={setConsumerParams}
              costParams={costParams}
              setCostParams={setCostParams}
              phillipsParams={phillipsParams}
              setPhillipsParams={setPhillipsParams}
              forexParams={forexParams}
              setForexParams={setForexParams}
              timeSeriesState={timeSeriesState}
              setTimeSeriesState={setTimeSeriesState}
              customStudioState={customStudioState}
              setCustomStudioState={setCustomStudioState}
              graphOptions={graphOptions}
              setGraphOptions={setGraphOptions}
              onReset={handleReset}
              onApplyPresetNotice={(name) =>
                showToast(
                  lang === 'tr' ? `Uygulandı: ${name}` : `Applied: ${name}`
                )
              }
            />
          </div>
        </div>

        {/* Bottom Live Analysis Panel */}
        <AnalysisPanel
          activeModel={activeModel}
          uiMode={uiMode}
          lang={lang}
          rows={comparisonRows}
          commentary={commentary}
        />
      </main>

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
