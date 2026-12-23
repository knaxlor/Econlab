import type { ComparisonRow, ConsumerParams, Language, Preset } from '../types/econ';
import { term } from '../i18n/translations';

export const DEFAULT_CONSUMER: ConsumerParams = {
  income: 120,
  px: 3.0,
  py: 3.0,
  alpha: 0.5,
};

export const CONSUMER_PRESETS: Preset<ConsumerParams>[] = [
  {
    id: 'price-drop-x',
    name: { tr: 'X Malında İndirim', en: 'Price Drop in Good X' },
    description: {
      tr: 'Px düştüğünde bütçe doğrusu X ekseninde dışa döner; tüketici daha yüksek farksızlık eğrisine çıkar.',
      en: 'Lower Px pivots the budget line outward along the X-axis, moving the consumer to a higher indifference curve.',
    },
    params: {
      income: 120,
      px: 1.8,
      py: 3.0,
      alpha: 0.5,
    },
  },
  {
    id: 'income-boost',
    name: { tr: 'Reel Gelir Artışı', en: 'Income Expansion' },
    description: {
      tr: 'Gelir (I) arttığında bütçe doğrusu paralel olarak dışa kayar; her iki normal malın tüketimi ve fayda yükselir.',
      en: 'Higher income (I) shifts the budget line outward in parallel, raising consumption of both goods and total utility.',
    },
    params: {
      income: 180,
      px: 3.0,
      py: 3.0,
      alpha: 0.5,
    },
  },
  {
    id: 'price-rise-y',
    name: { tr: 'Y Malında Fiyat Artışı', en: 'Price Surge in Good Y' },
    description: {
      tr: 'Py arttığında bütçe doğrusu Y ekseninde içe döner; alım gücü daralır ve optimum fayda düşer.',
      en: 'Higher Py pivots the budget line inward on the Y-axis, eroding purchasing power and lowering utility.',
    },
    params: {
      income: 120,
      px: 3.0,
      py: 5.5,
      alpha: 0.5,
    },
  },
];

export interface ConsumerResult {
  income: number;
  px: number;
  py: number;
  alpha: number;
  xInt: number;
  yInt: number;
  xOpt: number;
  yOpt: number;
  utility: number;
  mrs: number; // = px / py at tangency
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function computeConsumer(raw: ConsumerParams): ConsumerResult {
  const income = clamp(raw.income, 40, 240);
  const px = clamp(raw.px, 1.0, 10.0);
  const py = clamp(raw.py, 1.0, 10.0);
  const alpha = clamp(raw.alpha, 0.2, 0.8);

  const xInt = income / px;
  const yInt = income / py;
  const xOpt = (alpha * income) / px;
  const yOpt = ((1 - alpha) * income) / py;
  const utility = Math.pow(Math.max(1e-6, xOpt), alpha) * Math.pow(Math.max(1e-6, yOpt), 1 - alpha);
  const mrs = px / py;

  return {
    income,
    px,
    py,
    alpha,
    xInt,
    yInt,
    xOpt,
    yOpt,
    utility,
    mrs,
  };
}

export function indifferenceY(x: number, u: number, alpha: number): number {
  if (x <= 0.05 || u <= 0) return Infinity;
  return Math.pow(u / Math.pow(x, alpha), 1 / (1 - alpha));
}

export function getConsumerComparison(
  params: ConsumerParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const base = computeConsumer(DEFAULT_CONSUMER);
  const curr = computeConsumer(params);

  return [
    {
      id: 'xOpt',
      label: lang === 'tr' ? 'Optimum X Miktarı' : 'Optimal Good X',
      symbol: 'X*',
      baseline: base.xOpt,
      current: curr.xOpt,
      delta: curr.xOpt - base.xOpt,
      higherIsBetter: true,
    },
    {
      id: 'yOpt',
      label: lang === 'tr' ? 'Optimum Y Miktarı' : 'Optimal Good Y',
      symbol: 'Y*',
      baseline: base.yOpt,
      current: curr.yOpt,
      delta: curr.yOpt - base.yOpt,
      higherIsBetter: true,
    },
    {
      id: 'utility',
      label: term('utility', lang, bilingual),
      symbol: 'U*',
      baseline: base.utility,
      current: curr.utility,
      delta: curr.utility - base.utility,
      higherIsBetter: true,
    },
    {
      id: 'mrs',
      label: `${term('mrs', lang, bilingual)} (= Px/Py)`,
      symbol: 'MRS',
      baseline: base.mrs,
      current: curr.mrs,
      delta: curr.mrs - base.mrs,
      higherIsBetter: null,
    },
    {
      id: 'xInt',
      label: lang === 'tr' ? 'Maks. X Alım Gücü (I/Px)' : 'Max X Power (I/Px)',
      symbol: 'I/Px',
      baseline: base.xInt,
      current: curr.xInt,
      delta: curr.xInt - base.xInt,
      higherIsBetter: true,
    },
  ];
}

const fmt = (n: number) => n.toFixed(1);
const fmt2 = (n: number) => n.toFixed(2);

export function getConsumerCommentary(
  params: ConsumerParams,
  lang: Language,
  bilingual: boolean
): string {
  const base = computeConsumer(DEFAULT_CONSUMER);
  const curr = computeConsumer(params);
  const mrsLabel = term('mrs', lang, bilingual);
  const dU = curr.utility - base.utility;

  if (Math.abs(dU) < 0.08 && Math.abs(curr.mrs - base.mrs) < 0.02) {
    return lang === 'tr'
      ? `Tüketici başlangıç dengesinde (X* = ${fmt(curr.xOpt)}, Y* = ${fmt(curr.yOpt)}) olup farksızlık eğrisi bütçe doğrusuna teğettir (${mrsLabel} = Px/Py = ${fmt2(curr.mrs)}). Gelir veya fiyat kaydırıcılarını oynatarak bütçe doğrusunun kaymasını ve yeni fayda düzeyini inceleyebilirsiniz.`
      : `The consumer rests at baseline tangency equilibrium (X* = ${fmt(curr.xOpt)}, Y* = ${fmt(curr.yOpt)}) where ${mrsLabel} = Px/Py = ${fmt2(curr.mrs)}. Adjust income or prices to observe budget line shifts/pivots and the new utility level.`;
  }

  const uDirTr = dU > 0 ? 'yükselerek' : 'gerileyerek';
  const uDirEn = dU > 0 ? 'rose' : 'fell';

  return lang === 'tr'
    ? `Bütçe kısıtındaki değişiklik sonucunda tüketici dengesi (X* = ${fmt(curr.xOpt)}, Y* = ${fmt(curr.yOpt)}) noktasına taşınmış ve toplam fayda ${uDirTr} U* = ${fmt(curr.utility)} olmuştur. Teğetlik koşulu yeni göreli fiyat oranında (${mrsLabel} = Px/Py = ${fmt2(curr.mrs)}) yeniden sağlanmaktadır.`
    : `Following the budget constraint change, optimal consumption moved to (X* = ${fmt(curr.xOpt)}, Y* = ${fmt(curr.yOpt)}) and total utility ${uDirEn} to U* = ${fmt(curr.utility)}. Tangency holds at the new relative price ratio (${mrsLabel} = Px/Py = ${fmt2(curr.mrs)}).`;
}
