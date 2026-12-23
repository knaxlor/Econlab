import type { ComparisonRow, ForexParams, Language, Preset } from '../types/econ';
import { term } from '../i18n/translations';

export const FOREX_CONSTANTS = {
  a0: 62, // Demand intercept: E = 62 - 0.5*Q
  b0: 0.5,
  c0: 2, // Supply intercept: E = 2 + 0.5*Q
  d0: 0.5,
  baseDomesticRate: 15,
  baseForeignRate: 5,
};

export const DEFAULT_FOREX: ForexParams = {
  domesticRate: 15,
  foreignRate: 5,
  inflationDiff: 0,
  exportTourism: 0,
  cbIntervention: 0,
};

export const FOREX_PRESETS: Preset<ForexParams>[] = [
  {
    id: 'rate-hike',
    name: { tr: 'Faiz Artırımı', en: 'Domestic Rate Hike' },
    description: {
      tr: 'Yerli faiz artışı yabancı sermaye girişini hızlandırır; döviz arzı sağa kayar ve yerli para değerlenir.',
      en: 'Higher domestic interest rates attract foreign capital inflows, shifting FX supply right and appreciating domestic currency.',
    },
    params: {
      domesticRate: 35,
      foreignRate: 5,
      inflationDiff: 0,
      exportTourism: 0,
      cbIntervention: 0,
    },
  },
  {
    id: 'tourism-boom',
    name: { tr: 'Turizm Sezonu (Döviz Girişi)', en: 'Tourism Boom (FX Inflow)' },
    description: {
      tr: 'Artan ihracat ve turizm gelirleri piyasaya döviz arzını artırarak denge kurunu aşağı çeker.',
      en: 'Surging tourism and export receipts expand FX supply, lowering the equilibrium exchange rate.',
    },
    params: {
      domesticRate: 15,
      foreignRate: 5,
      inflationDiff: 0,
      exportTourism: 28,
      cbIntervention: 0,
    },
  },
  {
    id: 'inflation-shock',
    name: { tr: 'Enflasyon Şoku', en: 'Inflation Shock' },
    description: {
      tr: 'Yüksek enflasyon farkı döviz talebini artırıp döviz arzını daraltır; yerli para belirgin değer kaybeder.',
      en: 'A sharp inflation differential increases FX demand and curtails supply, causing significant currency depreciation.',
    },
    params: {
      domesticRate: 15,
      foreignRate: 5,
      inflationDiff: 26,
      exportTourism: 0,
      cbIntervention: 0,
    },
  },
];

export type FxDirection = 'appreciation' | 'depreciation' | 'stable';

export interface ForexResult {
  aCurr: number;
  cCurr: number;
  qEq: number;
  eEq: number;
  eBase: number;
  qBase: number;
  pctChange: number;
  direction: FxDirection;
  rateSpread: number;
  dShiftQ: number;
  sShiftQ: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function computeForex(raw: ForexParams): ForexResult {
  const { a0, b0, c0, d0, baseDomesticRate, baseForeignRate } = FOREX_CONSTANTS;
  const domesticRate = clamp(raw.domesticRate, 0, 60);
  const foreignRate = clamp(raw.foreignRate, 0, 20);
  const inflationDiff = clamp(raw.inflationDiff, -15, 45);
  const exportTourism = clamp(raw.exportTourism, -35, 45);
  const cbIntervention = clamp(raw.cbIntervention, -30, 30);

  const dDom = domesticRate - baseDomesticRate;
  const dFor = foreignRate - baseForeignRate;

  // Horizontal shifts in FX quantity (Billion USD)
  const dShiftQ = 1.4 * dFor + 0.65 * inflationDiff - 0.35 * dDom;
  const sShiftQ = 0.75 * dDom - 0.35 * inflationDiff + 0.7 * exportTourism + 1.0 * cbIntervention;

  const aCurr = a0 + b0 * dShiftQ;
  const cCurr = c0 - d0 * sShiftQ;

  const qBase = (a0 - c0) / (b0 + d0); // 60
  const eBase = a0 - b0 * qBase; // 32

  const qRaw = (aCurr - cCurr) / (b0 + d0);
  const qEq = clamp(qRaw, 2, 118);
  const eRaw = aCurr - b0 * qEq;
  const eEq = clamp(eRaw, 2, 58);

  const pctChange = ((eEq - eBase) / eBase) * 100;
  let direction: FxDirection = 'stable';
  if (eEq < eBase - 0.15) direction = 'appreciation';
  else if (eEq > eBase + 0.15) direction = 'depreciation';

  return {
    aCurr,
    cCurr,
    qEq,
    eEq,
    eBase,
    qBase,
    pctChange,
    direction,
    rateSpread: domesticRate - foreignRate,
    dShiftQ,
    sShiftQ,
  };
}

export function getForexComparison(
  params: ForexParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const base = computeForex(DEFAULT_FOREX);
  const curr = computeForex(params);

  const dirText =
    curr.direction === 'appreciation'
      ? term('appreciation', lang, bilingual)
      : curr.direction === 'depreciation'
        ? term('depreciation', lang, bilingual)
        : term('stableFx', lang, bilingual);

  return [
    {
      id: 'eEq',
      label: term('exchangeRate', lang, bilingual),
      symbol: 'E*',
      baseline: base.eEq,
      current: curr.eEq,
      delta: curr.eEq - base.eEq,
      higherIsBetter: false,
    },
    {
      id: 'qEq',
      label: term('fxQuantity', lang, bilingual),
      symbol: 'Q_FX',
      baseline: base.qEq,
      current: curr.qEq,
      delta: curr.qEq - base.qEq,
      higherIsBetter: null,
    },
    {
      id: 'pct',
      label: lang === 'tr' ? 'Kur Değişimi (%)' : 'Exchange Rate Change (%)',
      symbol: '%ΔE',
      baseline: 0,
      current: curr.pctChange,
      delta: curr.pctChange,
      format: 'percent',
      higherIsBetter: false,
    },
    {
      id: 'spread',
      label: lang === 'tr' ? 'Faiz Farkı (i_TR − i_USD)' : 'Interest Spread (i_TR − i_USD)',
      symbol: 'Δi',
      baseline: base.rateSpread,
      current: curr.rateSpread,
      delta: curr.rateSpread - base.rateSpread,
      format: 'percent',
      higherIsBetter: null,
    },
    {
      id: 'direction',
      label: lang === 'tr' ? 'Kur Hareketi' : 'Currency Movement',
      symbol: 'FX',
      baseline: term('stableFx', lang, bilingual),
      current: dirText,
      format: 'text',
      higherIsBetter: null,
    },
  ];
}

const fmt = (n: number) => n.toFixed(2);
const fmt1 = (n: number) => n.toFixed(1);

export function getForexCommentary(
  params: ForexParams,
  lang: Language,
  bilingual: boolean
): string {
  const curr = computeForex(params);
  const appLabel = term('appreciation', lang, bilingual);
  const depLabel = term('depreciation', lang, bilingual);

  if (curr.direction === 'stable') {
    return lang === 'tr'
      ? `Döviz piyasası başlangıç dengesinde (E₀ = ${fmt(curr.eEq)} TL/USD, Q₀ = ${fmt1(curr.qEq)} Mlr $) bulunmaktadır. Faiz oranları, enflasyon farkı, turizm gelirleri veya MB rezerv müdahalesini değiştirerek kurun değerlenme/değer kaybı tepkisini inceleyebilirsiniz.`
      : `The foreign exchange market sits at baseline equilibrium (E₀ = ${fmt(curr.eEq)} TRY/USD, Q₀ = ${fmt1(curr.qEq)} Bn USD). Adjust interest rates, inflation differential, tourism inflows, or central bank intervention to observe appreciation or depreciation.`;
  }

  if (curr.direction === 'appreciation') {
    return lang === 'tr'
      ? `Artan döviz arzı ve/veya azalan döviz talebi denge kurunu ${fmt(curr.eBase)}'den ${fmt(curr.eEq)} TL/USD seviyesine (%${fmt1(Math.abs(curr.pctChange))} düşüş) çekerek yerli parada ${appLabel} yarattı. Piyasadaki döviz işlem hacmi ${fmt1(curr.qEq)} Mlr $ düzeyinde dengelenmiştir.`
      : `Expanded FX supply and/or softer FX demand lowered the equilibrium exchange rate from ${fmt(curr.eBase)} to ${fmt(curr.eEq)} TRY/USD (−${fmt1(Math.abs(curr.pctChange))}%), driving ${appLabel}. Market FX volume settled at ${fmt1(curr.qEq)} Bn USD.`;
  }

  return lang === 'tr'
    ? `Döviz talebindeki artış ve/veya döviz arzındaki daralma denge kurunu ${fmt(curr.eBase)}'den ${fmt(curr.eEq)} TL/USD düzeyine (+%${fmt1(Math.abs(curr.pctChange))}) taşıyarak ${depLabel} doğurdu. Yeni dengede piyasa işlem hacmi ${fmt1(curr.qEq)} Mlr $ olarak gerçekleşmiştir.`
    : `Higher FX demand and/or tighter FX supply pushed the equilibrium exchange rate up from ${fmt(curr.eBase)} to ${fmt(curr.eEq)} TRY/USD (+${fmt1(Math.abs(curr.pctChange))}%), resulting in ${depLabel}. Traded FX volume settled at ${fmt1(curr.qEq)} Bn USD.`;
}
