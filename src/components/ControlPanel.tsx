import React, { useState } from 'react';
import {
  Palette,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type {
  AdAsParams,
  ConsumerParams,
  CustomStudioState,
  ForexParams,
  GraphOptions,
  IsLmParams,
  Language,
  ModelId,
  MonopolyParams,
  PhillipsParams,
  PpfParams,
  Preset,
  ShortRunCostParams,
  SupplyDemandParams,
  TimeSeriesState,
  UiMode,
} from '../types/econ';
import { term, UI_TEXT } from '../i18n/translations';
import { SUPPLY_DEMAND_PRESETS } from '../math/supplyDemand';
import { MONOPOLY_PRESETS } from '../math/monopoly';
import { IS_LM_CONSTANTS, IS_LM_PRESETS } from '../math/isLm';
import { AD_AS_PRESETS, computeAdAs } from '../math/adAs';
import { PPF_PRESETS } from '../math/ppf';
import { CONSUMER_PRESETS } from '../math/consumer';
import { COST_CC, SHORT_RUN_COST_PRESETS } from '../math/shortRunCosts';
import { PHILLIPS_PRESETS } from '../math/phillips';
import { computeForex, FOREX_PRESETS } from '../math/forex';
import { CustomizePanel } from './CustomizePanel';
import { NumericSlider as SliderControl } from './NumericSlider';
import { CustomStudioControls, TimeSeriesControls } from './DataStudioControls';

interface ControlPanelProps {
  activeModel: ModelId;
  uiMode: UiMode;
  lang: Language;
  bilingual: boolean;
  sdParams: SupplyDemandParams;
  setSdParams: React.Dispatch<React.SetStateAction<SupplyDemandParams>>;
  monoParams: MonopolyParams;
  setMonoParams: React.Dispatch<React.SetStateAction<MonopolyParams>>;
  isLmParams: IsLmParams;
  setIsLmParams: React.Dispatch<React.SetStateAction<IsLmParams>>;
  adAsParams: AdAsParams;
  setAdAsParams: React.Dispatch<React.SetStateAction<AdAsParams>>;
  ppfParams: PpfParams;
  setPpfParams: React.Dispatch<React.SetStateAction<PpfParams>>;
  consumerParams: ConsumerParams;
  setConsumerParams: React.Dispatch<React.SetStateAction<ConsumerParams>>;
  costParams: ShortRunCostParams;
  setCostParams: React.Dispatch<React.SetStateAction<ShortRunCostParams>>;
  phillipsParams: PhillipsParams;
  setPhillipsParams: React.Dispatch<React.SetStateAction<PhillipsParams>>;
  forexParams: ForexParams;
  setForexParams: React.Dispatch<React.SetStateAction<ForexParams>>;
  timeSeriesState: TimeSeriesState;
  setTimeSeriesState: React.Dispatch<React.SetStateAction<TimeSeriesState>>;
  customStudioState: CustomStudioState;
  setCustomStudioState: React.Dispatch<React.SetStateAction<CustomStudioState>>;
  graphOptions: GraphOptions;
  setGraphOptions: React.Dispatch<React.SetStateAction<GraphOptions>>;
  onReset: () => void;
  onApplyPresetNotice: (presetName: string) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  activeModel,
  uiMode,
  lang,
  bilingual,
  sdParams,
  setSdParams,
  monoParams,
  setMonoParams,
  isLmParams,
  setIsLmParams,
  adAsParams,
  setAdAsParams,
  ppfParams,
  setPpfParams,
  consumerParams,
  setConsumerParams,
  costParams,
  setCostParams,
  phillipsParams,
  setPhillipsParams,
  forexParams,
  setForexParams,
  timeSeriesState,
  setTimeSeriesState,
  customStudioState,
  setCustomStudioState,
  graphOptions,
  setGraphOptions,
  onReset,
  onApplyPresetNotice,
}) => {
  const [tab, setTab] = useState<'params' | 'customize'>('params');
  const t = UI_TEXT[lang];
  const isSimple = uiMode === 'simple';
  const activeTab = isSimple ? 'params' : tab;

  function renderPresets<T>(presets: Preset<T>[], apply: (p: T) => void) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>{t.presetsTitle}</span>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                apply(preset.params);
                onApplyPresetNotice(preset.name[lang]);
              }}
              className="group text-left px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700/80 bg-stone-50/70 dark:bg-slate-800/50 hover:bg-blue-50/80 dark:hover:bg-blue-950/40 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-stone-800 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                {preset.name[lang]}
              </div>
              <div className="text-[11px] text-stone-500 dark:text-slate-400 leading-snug mt-0.5">
                {preset.description[lang]}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const adAsComputed = computeAdAs(adAsParams);
  const forexComputed = computeForex(forexParams);
  const isDataStudioModel = activeModel === 'time-series' || activeModel === 'custom-studio';

  return (
    <aside className="flex flex-col gap-4 bg-white dark:bg-[#111622] border border-stone-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
      {/* Header + Tabs (Advanced) or Simple Title */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-stone-100 dark:border-slate-800">
        {isSimple ? (
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-slate-100">
            <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{t.basicControlsTitle}</span>
          </div>
        ) : (
          <div className="inline-flex rounded-xl bg-stone-100 dark:bg-slate-800 p-0.5 border border-stone-200/70 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setTab('params')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'params'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-2xs'
                  : 'text-stone-600 dark:text-slate-400'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t.tabParams}
            </button>
            <button
              type="button"
              onClick={() => setTab('customize')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'customize'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-2xs'
                  : 'text-stone-600 dark:text-slate-400'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              {t.tabCustomize}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-stone-600 dark:text-slate-300 bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t.reset}
        </button>
      </div>

      {activeTab === 'customize' ? (
        <CustomizePanel
          activeModel={activeModel}
          lang={lang}
          options={graphOptions}
          setOptions={setGraphOptions}
        />
      ) : (
        <>
          {/* Presets (Advanced Mode only, parameter models) */}
          {!isSimple && !isDataStudioModel && (
            <>
              {activeModel === 'supply-demand' &&
                renderPresets(SUPPLY_DEMAND_PRESETS, (p) => setSdParams(p))}
              {activeModel === 'monopoly' &&
                renderPresets(MONOPOLY_PRESETS, (p) => setMonoParams(p))}
              {activeModel === 'is-lm' &&
                renderPresets(IS_LM_PRESETS, (p) => setIsLmParams(p))}
              {activeModel === 'ad-as' &&
                renderPresets(AD_AS_PRESETS, (p) => setAdAsParams(p))}
              {activeModel === 'ppf' &&
                renderPresets(PPF_PRESETS, (p) => setPpfParams(p))}
              {activeModel === 'consumer' &&
                renderPresets(CONSUMER_PRESETS, (p) => setConsumerParams(p))}
              {activeModel === 'short-run-costs' &&
                renderPresets(SHORT_RUN_COST_PRESETS, (p) => setCostParams(p))}
              {activeModel === 'phillips' &&
                renderPresets(PHILLIPS_PRESETS, (p) => setPhillipsParams(p))}
              {activeModel === 'forex' &&
                renderPresets(FOREX_PRESETS, (p) => setForexParams(p))}
              <hr className="border-stone-100 dark:border-slate-800" />
            </>
          )}

          {/* Sliders per Model (Simple = core 2-3 sliders, Advanced = all) */}
          {activeModel === 'supply-demand' && (
            <div className="space-y-4">
              <div className="space-y-3">
                <SliderControl
                  label={t.demandIntercept}
                  value={sdParams.a}
                  min={50}
                  max={150}
                  step={1}
                  onChange={(v) => setSdParams((s) => ({ ...s, a: v }))}
                />
                {!isSimple && (
                  <SliderControl
                    label={t.demandSlope}
                    value={sdParams.b}
                    min={0.4}
                    max={2.4}
                    step={0.05}
                    decimals={2}
                    onChange={(v) => setSdParams((s) => ({ ...s, b: v }))}
                  />
                )}
                <SliderControl
                  label={t.supplyIntercept}
                  value={sdParams.c}
                  min={0}
                  max={70}
                  step={1}
                  onChange={(v) => setSdParams((s) => ({ ...s, c: v }))}
                />
                {!isSimple && (
                  <SliderControl
                    label={t.supplySlope}
                    value={sdParams.d}
                    min={0.4}
                    max={2.4}
                    step={0.05}
                    decimals={2}
                    onChange={(v) => setSdParams((s) => ({ ...s, d: v }))}
                  />
                )}
                {isSimple && (
                  <SliderControl
                    label={`${term('unitTax', lang, bilingual)} (t)`}
                    value={sdParams.taxEnabled ? sdParams.tax : 0}
                    min={0}
                    max={45}
                    step={1}
                    onChange={(v) =>
                      setSdParams((s) => ({ ...s, taxEnabled: v > 0, tax: v }))
                    }
                  />
                )}
              </div>

              {!isSimple && (
                <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                    <ShieldAlert className="w-3.5 h-3.5 text-violet-500" />
                    <span>{t.interventionsTitle}</span>
                  </div>

                  {/* Per-Unit Tax */}
                  <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-700/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800 dark:text-slate-200">
                        {term('unitTax', lang, bilingual)} (t)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSdParams((s) => ({ ...s, taxEnabled: !s.taxEnabled }))
                        }
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                          sdParams.taxEnabled
                            ? 'bg-violet-600 text-white'
                            : 'bg-stone-200 dark:bg-slate-700 text-stone-600 dark:text-slate-300'
                        }`}
                      >
                        {sdParams.taxEnabled ? t.active : t.inactive}
                      </button>
                    </div>
                    {sdParams.taxEnabled && (
                      <SliderControl
                        label="t"
                        value={sdParams.tax}
                        min={0}
                        max={50}
                        step={1}
                        onChange={(v) => setSdParams((s) => ({ ...s, tax: v }))}
                      />
                    )}
                  </div>

                  {/* Price Ceiling */}
                  <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-700/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800 dark:text-slate-200">
                        {term('priceCeiling', lang, bilingual)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSdParams((s) => ({
                            ...s,
                            ceilingEnabled: !s.ceilingEnabled,
                            floorEnabled: !s.ceilingEnabled ? false : s.floorEnabled,
                          }))
                        }
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                          sdParams.ceilingEnabled
                            ? 'bg-amber-600 text-white'
                            : 'bg-stone-200 dark:bg-slate-700 text-stone-600 dark:text-slate-300'
                        }`}
                      >
                        {sdParams.ceilingEnabled ? t.active : t.inactive}
                      </button>
                    </div>
                    {sdParams.ceilingEnabled && (
                      <SliderControl
                        label="Pc"
                        value={sdParams.priceCeiling}
                        min={10}
                        max={120}
                        step={1}
                        onChange={(v) => setSdParams((s) => ({ ...s, priceCeiling: v }))}
                      />
                    )}
                  </div>

                  {/* Price Floor */}
                  <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-700/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800 dark:text-slate-200">
                        {term('priceFloor', lang, bilingual)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSdParams((s) => ({
                            ...s,
                            floorEnabled: !s.floorEnabled,
                            ceilingEnabled: !s.floorEnabled ? false : s.ceilingEnabled,
                          }))
                        }
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                          sdParams.floorEnabled
                            ? 'bg-sky-600 text-white'
                            : 'bg-stone-200 dark:bg-slate-700 text-stone-600 dark:text-slate-300'
                        }`}
                      >
                        {sdParams.floorEnabled ? t.active : t.inactive}
                      </button>
                    </div>
                    {sdParams.floorEnabled && (
                      <SliderControl
                        label="Pf"
                        value={sdParams.priceFloor}
                        min={15}
                        max={130}
                        step={1}
                        onChange={(v) => setSdParams((s) => ({ ...s, priceFloor: v }))}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeModel === 'monopoly' && (
            <div className="space-y-3">
              <SliderControl
                label={t.demandIntercept}
                value={monoParams.a}
                min={55}
                max={150}
                step={1}
                onChange={(v) => setMonoParams((s) => ({ ...s, a: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={t.demandSlope}
                  value={monoParams.b}
                  min={0.4}
                  max={2.2}
                  step={0.05}
                  decimals={2}
                  onChange={(v) => setMonoParams((s) => ({ ...s, b: v }))}
                />
              )}
              <SliderControl
                label={`${term('fixedCost', lang, bilingual)} (F)`}
                value={monoParams.F}
                min={0}
                max={1800}
                step={25}
                onChange={(v) => setMonoParams((s) => ({ ...s, F: v }))}
              />
              <SliderControl
                label={t.mcIntercept}
                value={monoParams.c}
                min={0}
                max={65}
                step={1}
                onChange={(v) => setMonoParams((s) => ({ ...s, c: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={t.mcSlope}
                  value={monoParams.d}
                  min={0.25}
                  max={2.0}
                  step={0.05}
                  decimals={2}
                  onChange={(v) => setMonoParams((s) => ({ ...s, d: v }))}
                />
              )}
            </div>
          )}

          {activeModel === 'is-lm' && (
            <div className="space-y-3">
              <SliderControl
                label={`${term('govSpending', lang, bilingual)} (G)`}
                value={isLmParams.G}
                min={30}
                max={230}
                step={5}
                onChange={(v) => setIsLmParams((s) => ({ ...s, G: v }))}
              />
              <SliderControl
                label={`${term('taxes', lang, bilingual)} (T)`}
                value={isLmParams.T}
                min={30}
                max={230}
                step={5}
                onChange={(v) => setIsLmParams((s) => ({ ...s, T: v }))}
              />
              <SliderControl
                label={`${term('moneySupply', lang, bilingual)} (M/P)`}
                value={isLmParams.MP}
                min={100}
                max={440}
                step={5}
                onChange={(v) => setIsLmParams((s) => ({ ...s, MP: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={`${term('mpc', lang, bilingual)} (c)`}
                  value={isLmParams.mpc}
                  min={0.5}
                  max={0.85}
                  step={0.01}
                  decimals={2}
                  onChange={(v) => setIsLmParams((s) => ({ ...s, mpc: v }))}
                />
              )}
            </div>
          )}

          {activeModel === 'ad-as' && (
            <div className="space-y-3">
              <SliderControl
                label={`${term('demandShock', lang, bilingual)} (ΔAD)`}
                value={adAsParams.adShock}
                min={-50}
                max={50}
                step={2}
                onChange={(v) => setAdAsParams((s) => ({ ...s, adShock: v }))}
              />
              <SliderControl
                label={`${term('supplyShock', lang, bilingual)} (ΔSRAS)`}
                value={adAsParams.srasShock}
                min={-40}
                max={45}
                step={2}
                onChange={(v) => setAdAsParams((s) => ({ ...s, srasShock: v }))}
              />
              <SliderControl
                label={`${term('potentialGdp', lang, bilingual)} (Yp)`}
                value={adAsParams.Yp}
                min={70}
                max={130}
                step={2}
                onChange={(v) => setAdAsParams((s) => ({ ...s, Yp: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={`${term('srasSlope', lang, bilingual)} (d)`}
                  value={adAsParams.srasSlope}
                  min={0.4}
                  max={1.6}
                  step={0.05}
                  decimals={2}
                  onChange={(v) => setAdAsParams((s) => ({ ...s, srasSlope: v }))}
                />
              )}
            </div>
          )}

          {activeModel === 'ppf' && (
            <div className="space-y-3">
              <SliderControl
                label={`${term('goodX', lang, bilingual)} Kapasite (X_max)`}
                value={ppfParams.xMaxCap}
                min={60}
                max={150}
                step={2}
                onChange={(v) => setPpfParams((s) => ({ ...s, xMaxCap: v }))}
              />
              <SliderControl
                label={`${term('goodY', lang, bilingual)} Kapasite (Y_max)`}
                value={ppfParams.yMaxCap}
                min={60}
                max={150}
                step={2}
                onChange={(v) => setPpfParams((s) => ({ ...s, yMaxCap: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={lang === 'tr' ? 'Fırsat Maliyeti Eğriliği (α)' : 'Concavity Curvature (α)'}
                  value={ppfParams.alpha}
                  min={1.0}
                  max={3.0}
                  step={0.1}
                  decimals={1}
                  onChange={(v) => setPpfParams((s) => ({ ...s, alpha: v }))}
                />
              )}
              <SliderControl
                label={lang === 'tr' ? 'Üretim Noktası X' : 'Production Point X'}
                value={ppfParams.pointX}
                min={5}
                max={140}
                step={1}
                onChange={(v) => setPpfParams((s) => ({ ...s, pointX: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={lang === 'tr' ? 'Üretim Noktası Y' : 'Production Point Y'}
                  value={ppfParams.pointY}
                  min={5}
                  max={140}
                  step={1}
                  onChange={(v) => setPpfParams((s) => ({ ...s, pointY: v }))}
                />
              )}
            </div>
          )}

          {activeModel === 'consumer' && (
            <div className="space-y-3">
              <SliderControl
                label={`${term('income', lang, bilingual)} (I)`}
                value={consumerParams.income}
                min={50}
                max={220}
                step={5}
                onChange={(v) => setConsumerParams((s) => ({ ...s, income: v }))}
              />
              <SliderControl
                label={`${term('priceX', lang, bilingual)} (Px)`}
                value={consumerParams.px}
                min={1.0}
                max={8.0}
                step={0.2}
                decimals={1}
                onChange={(v) => setConsumerParams((s) => ({ ...s, px: v }))}
              />
              <SliderControl
                label={`${term('priceY', lang, bilingual)} (Py)`}
                value={consumerParams.py}
                min={1.0}
                max={8.0}
                step={0.2}
                decimals={1}
                onChange={(v) => setConsumerParams((s) => ({ ...s, py: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={lang === 'tr' ? 'X Tercih Ağırlığı (α)' : 'Good X Preference Weight (α)'}
                  value={consumerParams.alpha}
                  min={0.25}
                  max={0.75}
                  step={0.05}
                  decimals={2}
                  onChange={(v) => setConsumerParams((s) => ({ ...s, alpha: v }))}
                />
              )}
            </div>
          )}

          {activeModel === 'short-run-costs' && (
            <div className="space-y-3">
              <SliderControl
                label={`${term('marketPrice', lang, bilingual)} (P)`}
                value={costParams.marketPrice}
                min={6}
                max={80}
                step={1}
                onChange={(v) => setCostParams((s) => ({ ...s, marketPrice: v }))}
              />
              <SliderControl
                label={`${term('fixedCost', lang, bilingual)} (F)`}
                value={costParams.F}
                min={60}
                max={550}
                step={10}
                onChange={(v) => setCostParams((s) => ({ ...s, F: v }))}
              />
              <SliderControl
                label={lang === 'tr' ? 'Değişken Maliyet Tabanı (a)' : 'Base Variable Cost (a)'}
                value={costParams.ac}
                min={42}
                max={68}
                step={1}
                onChange={(v) => setCostParams((s) => ({ ...s, ac: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={lang === 'tr' ? 'Ölçek Verimliliği (b)' : 'Scale Efficiency (b)'}
                  value={costParams.bc}
                  min={1.8}
                  max={3.1}
                  step={0.1}
                  decimals={1}
                  onChange={(v) => setCostParams((s) => ({ ...s, bc: v }))}
                />
              )}
            </div>
          )}

          {activeModel === 'phillips' && (
            <div className="space-y-3">
              <SliderControl
                label={`${term('unemploymentRate', lang, bilingual)} (u)`}
                value={phillipsParams.u}
                min={1.5}
                max={10.5}
                step={0.2}
                decimals={1}
                unit="%"
                onChange={(v) => setPhillipsParams((s) => ({ ...s, u: v }))}
              />
              <SliderControl
                label={`${term('expectedInflation', lang, bilingual)} (πᵉ)`}
                value={phillipsParams.piE}
                min={0}
                max={9}
                step={0.2}
                decimals={1}
                unit="%"
                onChange={(v) => setPhillipsParams((s) => ({ ...s, piE: v }))}
              />
              <SliderControl
                label={`${term('naturalUnemployment', lang, bilingual)} (uₙ)`}
                value={phillipsParams.un}
                min={3.0}
                max={8.0}
                step={0.2}
                decimals={1}
                unit="%"
                onChange={(v) => setPhillipsParams((s) => ({ ...s, un: v }))}
              />
              {!isSimple && (
                <>
                  <SliderControl
                    label={lang === 'tr' ? 'Arz / Maliyet Şoku (ε)' : 'Cost-Push Shock (ε)'}
                    value={phillipsParams.supplyShock}
                    min={-2.5}
                    max={4.5}
                    step={0.5}
                    decimals={1}
                    unit="%"
                    onChange={(v) => setPhillipsParams((s) => ({ ...s, supplyShock: v }))}
                  />
                  <SliderControl
                    label={lang === 'tr' ? 'Ödünleşme Eğimi (β)' : 'Trade-off Slope (β)'}
                    value={phillipsParams.slope}
                    min={0.5}
                    max={2.2}
                    step={0.1}
                    decimals={1}
                    onChange={(v) => setPhillipsParams((s) => ({ ...s, slope: v }))}
                  />
                </>
              )}
            </div>
          )}

          {activeModel === 'forex' && (
            <div className="space-y-3">
              <SliderControl
                label={`${term('domesticRate', lang, bilingual)} (i_TR)`}
                value={forexParams.domesticRate}
                min={0}
                max={55}
                step={0.5}
                decimals={1}
                unit="%"
                onChange={(v) => setForexParams((s) => ({ ...s, domesticRate: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={`${term('foreignRate', lang, bilingual)} (i_USD)`}
                  value={forexParams.foreignRate}
                  min={0}
                  max={15}
                  step={0.25}
                  decimals={2}
                  unit="%"
                  onChange={(v) => setForexParams((s) => ({ ...s, foreignRate: v }))}
                />
              )}
              <SliderControl
                label={`${term('inflationDiff', lang, bilingual)} (Δπ)`}
                value={forexParams.inflationDiff}
                min={-10}
                max={40}
                step={1}
                unit="%"
                onChange={(v) => setForexParams((s) => ({ ...s, inflationDiff: v }))}
              />
              <SliderControl
                label={`${term('exportTourism', lang, bilingual)} (X)`}
                value={forexParams.exportTourism}
                min={-30}
                max={40}
                step={1}
                onChange={(v) => setForexParams((s) => ({ ...s, exportTourism: v }))}
              />
              {!isSimple && (
                <SliderControl
                  label={`${term('cbIntervention', lang, bilingual)} (CB)`}
                  value={forexParams.cbIntervention}
                  min={-25}
                  max={25}
                  step={1}
                  onChange={(v) => setForexParams((s) => ({ ...s, cbIntervention: v }))}
                />
              )}
            </div>
          )}

          {activeModel === 'time-series' && (
            <TimeSeriesControls
              lang={lang}
              uiMode={uiMode}
              state={timeSeriesState}
              setState={setTimeSeriesState}
              onNotify={onApplyPresetNotice}
            />
          )}

          {activeModel === 'custom-studio' && (
            <CustomStudioControls
              lang={lang}
              uiMode={uiMode}
              state={customStudioState}
              setState={setCustomStudioState}
              onNotify={onApplyPresetNotice}
            />
          )}

          {/* Active Equations Card (Advanced Mode only, analytical models) */}
          {!isSimple && !isDataStudioModel && (
            <div className="mt-auto pt-3 border-t border-stone-100 dark:border-slate-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-slate-500 mb-1.5">
                {t.activeEquations}
              </div>
              <div className="font-mono-num text-[11.5px] leading-relaxed bg-stone-50 dark:bg-slate-900/80 border border-stone-200/70 dark:border-slate-800 rounded-xl p-2.5 text-stone-700 dark:text-slate-300 space-y-0.5">
                {activeModel === 'supply-demand' && (
                  <>
                    <div><span className="text-blue-600 dark:text-blue-400 font-semibold">D:</span> P = {sdParams.a.toFixed(0)} − {sdParams.b.toFixed(2)}Q</div>
                    <div><span className="text-red-600 dark:text-red-400 font-semibold">S:</span> P = {sdParams.c.toFixed(0)} + {sdParams.d.toFixed(2)}Q</div>
                    {sdParams.taxEnabled && sdParams.tax > 0 && (
                      <div><span className="text-violet-600 dark:text-violet-400 font-semibold">S+t:</span> P = {(sdParams.c + sdParams.tax).toFixed(0)} + {sdParams.d.toFixed(2)}Q</div>
                    )}
                  </>
                )}
                {activeModel === 'monopoly' && (
                  <>
                    <div><span className="text-blue-600 dark:text-blue-400 font-semibold">D:</span> P = {monoParams.a.toFixed(0)} − {monoParams.b.toFixed(2)}Q</div>
                    <div><span className="text-violet-600 dark:text-violet-400 font-semibold">MR:</span> {monoParams.a.toFixed(0)} − {(2 * monoParams.b).toFixed(2)}Q</div>
                    <div><span className="text-red-600 dark:text-red-400 font-semibold">MC:</span> {monoParams.c.toFixed(0)} + {monoParams.d.toFixed(2)}Q</div>
                    <div><span className="text-teal-600 dark:text-teal-400 font-semibold">ATC:</span> {monoParams.F}/Q + {monoParams.c} + {(0.5 * monoParams.d).toFixed(2)}Q</div>
                  </>
                )}
                {activeModel === 'is-lm' && (
                  <>
                    <div><span className="text-blue-600 dark:text-blue-400 font-semibold">IS:</span> r = ({(IS_LM_CONSTANTS.C0 + IS_LM_CONSTANTS.I0 + isLmParams.G - isLmParams.mpc * isLmParams.T).toFixed(1)} − {(1 - isLmParams.mpc).toFixed(2)}Y) / {IS_LM_CONSTANTS.bI}</div>
                    <div><span className="text-amber-600 dark:text-amber-400 font-semibold">LM:</span> r = ({IS_LM_CONSTANTS.km}Y − {isLmParams.MP}) / {IS_LM_CONSTANTS.hm}</div>
                  </>
                )}
                {activeModel === 'ad-as' && (
                  <>
                    <div><span className="text-blue-600 dark:text-blue-400 font-semibold">AD:</span> P = {adAsComputed.adIntercept.toFixed(0)} − 1.00Y</div>
                    <div><span className="text-red-600 dark:text-red-400 font-semibold">SRAS:</span> P = {adAsComputed.srasIntercept.toFixed(0)} + {adAsParams.srasSlope.toFixed(2)}Y</div>
                    <div><span className="text-emerald-600 dark:text-emerald-400 font-semibold">LRAS:</span> Yp = {adAsParams.Yp.toFixed(0)}</div>
                  </>
                )}
                {activeModel === 'ppf' && (
                  <>
                    <div><span className="text-blue-600 dark:text-blue-400 font-semibold">PPF:</span> (X/{ppfParams.xMaxCap})^{ppfParams.alpha.toFixed(1)} + (Y/{ppfParams.yMaxCap})^{ppfParams.alpha.toFixed(1)} = 1</div>
                    <div><span className="text-emerald-600 dark:text-emerald-400 font-semibold">P:</span> ({ppfParams.pointX}, {ppfParams.pointY})</div>
                  </>
                )}
                {activeModel === 'consumer' && (
                  <>
                    <div><span className="text-blue-600 dark:text-blue-400 font-semibold">BL:</span> {consumerParams.px.toFixed(1)}X + {consumerParams.py.toFixed(1)}Y = {consumerParams.income}</div>
                    <div><span className="text-violet-600 dark:text-violet-400 font-semibold">U:</span> X^{consumerParams.alpha.toFixed(2)} · Y^{(1 - consumerParams.alpha).toFixed(2)}</div>
                  </>
                )}
                {activeModel === 'short-run-costs' && (
                  <>
                    <div><span className="text-red-600 dark:text-red-400 font-semibold">MC:</span> {costParams.ac} − {(2 * costParams.bc).toFixed(1)}Q + {(3 * COST_CC).toFixed(2)}Q²</div>
                    <div><span className="text-teal-600 dark:text-teal-400 font-semibold">AVC:</span> {costParams.ac} − {costParams.bc.toFixed(1)}Q + {COST_CC}Q²</div>
                    <div><span className="text-blue-600 dark:text-blue-400 font-semibold">ATC:</span> {costParams.F}/Q + AVC(Q)</div>
                  </>
                )}
                {activeModel === 'phillips' && (
                  <>
                    <div><span className="text-red-600 dark:text-red-400 font-semibold">SRPC:</span> π = {phillipsParams.piE.toFixed(1)} − {phillipsParams.slope.toFixed(1)}(u − {phillipsParams.un.toFixed(1)}){phillipsParams.supplyShock !== 0 ? ` ${phillipsParams.supplyShock > 0 ? '+' : '−'} ${Math.abs(phillipsParams.supplyShock).toFixed(1)}` : ''}</div>
                    <div><span className="text-emerald-600 dark:text-emerald-400 font-semibold">LRPC:</span> uₙ = {phillipsParams.un.toFixed(1)}%</div>
                  </>
                )}
                {activeModel === 'forex' && (
                  <>
                    <div><span className="text-blue-600 dark:text-blue-400 font-semibold">D_FX:</span> E = {forexComputed.aCurr.toFixed(1)} − 0.50Q</div>
                    <div><span className="text-red-600 dark:text-red-400 font-semibold">S_FX:</span> E = {forexComputed.cCurr.toFixed(1)} + 0.50Q</div>
                    <div><span className="text-emerald-600 dark:text-emerald-400 font-semibold">E*:</span> {forexComputed.eEq.toFixed(2)} TL/USD (Q = {forexComputed.qEq.toFixed(1)})</div>
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </aside>
  );
};
