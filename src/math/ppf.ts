import type { ComparisonRow, Language, PpfParams, Preset } from '../types/econ';
import { term } from '../i18n/translations';

export const DEFAULT_PPF: PpfParams = {
  xMaxCap: 100,
  yMaxCap: 100,
  alpha: 2.0,
  pointX: 60,
  pointY: 80,
};

export const PPF_PRESETS: Preset<PpfParams>[] = [
  {
    id: 'economic-growth',
    name: { tr: 'Ekonomik Büyüme', en: 'Economic Growth' },
    description: {
      tr: 'Sermaye birikimi ve genel verimlilik artışı ÜİE eğrisini dışa kaydırarak daha önce ulaşılamaz noktaları erişilebilir kılar.',
      en: 'Capital accumulation and broad productivity growth shift the PPF outward, making previously unattainable output feasible.',
    },
    params: {
      xMaxCap: 130,
      yMaxCap: 130,
      alpha: 2.0,
      pointX: 78,
      pointY: 104,
    },
  },
  {
    id: 'tech-shock-x',
    name: { tr: 'Sanayi Teknoloji Sıçraması', en: 'Good X Tech Breakthrough' },
    description: {
      tr: 'Yalnızca X sektöründeki teknolojik yenilik eğriyi X ekseninde dışa döndürür ve X üretiminin fırsat maliyetini düşürür.',
      en: 'Sector-specific innovation pivots the PPF outward along the X-axis, reducing the opportunity cost of Good X.',
    },
    params: {
      xMaxCap: 140,
      yMaxCap: 100,
      alpha: 2.0,
      pointX: 84,
      pointY: 80,
    },
  },
  {
    id: 'recession-idle',
    name: { tr: 'Eksik İstihdam (Atıl Kapasite)', en: 'Idle Capacity (Inefficient)' },
    description: {
      tr: 'Ekonomi eğrinin içinde üretim yaptığında kaynaklar tam kullanılmaz; başka maldan vazgeçmeden üretim artırılabilir.',
      en: 'Producing inside the frontier reflects unemployed resources; output of both goods can rise with zero opportunity cost.',
    },
    params: {
      xMaxCap: 100,
      yMaxCap: 100,
      alpha: 2.0,
      pointX: 42,
      pointY: 48,
    },
  },
];

export type PpfStatus = 'efficient' | 'inefficient' | 'unattainable';

export interface PpfResult {
  xMaxCap: number;
  yMaxCap: number;
  alpha: number;
  pointX: number;
  pointY: number;
  frontierYAtPointX: number;
  utilizationRatio: number; // radial distance ratio (1 = on frontier, <1 inside, >1 outside)
  status: PpfStatus;
  mrt: number; // Opportunity cost of 1 unit of X in terms of Y at frontier
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function ppfYAtX(x: number, xMaxCap: number, yMaxCap: number, alpha: number): number {
  if (x <= 0) return yMaxCap;
  if (x >= xMaxCap) return 0;
  const ratio = clamp(x / xMaxCap, 0, 1);
  const inside = Math.max(0, 1 - Math.pow(ratio, alpha));
  return yMaxCap * Math.pow(inside, 1 / alpha);
}

export function computePpf(raw: PpfParams): PpfResult {
  const xMaxCap = clamp(raw.xMaxCap, 50, 150);
  const yMaxCap = clamp(raw.yMaxCap, 50, 150);
  const alpha = clamp(raw.alpha, 1.0, 3.0);
  const pointX = clamp(raw.pointX, 1, 145);
  const pointY = clamp(raw.pointY, 1, 145);

  const frontierYAtPointX = ppfYAtX(pointX, xMaxCap, yMaxCap, alpha);
  const norm = Math.pow(pointX / xMaxCap, alpha) + Math.pow(pointY / yMaxCap, alpha);
  const utilizationRatio = Math.pow(Math.max(0, norm), 1 / alpha);

  let status: PpfStatus = 'efficient';
  if (utilizationRatio < 0.965) status = 'inefficient';
  else if (utilizationRatio > 1.035) status = 'unattainable';

  // Opportunity cost (MRT = |dY/dX|) evaluated at clamped frontier point X
  const xSafe = clamp(pointX, 2, xMaxCap - 2);
  const r = xSafe / xMaxCap;
  const mrt =
    alpha <= 1.001
      ? yMaxCap / xMaxCap
      : (yMaxCap / xMaxCap) *
        Math.pow(r, alpha - 1) *
        Math.pow(Math.max(1e-6, 1 - Math.pow(r, alpha)), 1 / alpha - 1);

  return {
    xMaxCap,
    yMaxCap,
    alpha,
    pointX,
    pointY,
    frontierYAtPointX,
    utilizationRatio,
    status,
    mrt: clamp(mrt, 0, 25),
  };
}

export function getPpfComparison(
  params: PpfParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const base = computePpf(DEFAULT_PPF);
  const curr = computePpf(params);

  const statusLabel =
    curr.status === 'efficient'
      ? term('efficientPoint', lang, bilingual)
      : curr.status === 'inefficient'
        ? term('inefficientPoint', lang, bilingual)
        : term('unattainablePoint', lang, bilingual);

  return [
    {
      id: 'xMax',
      label: `${term('goodX', lang, bilingual)} Max`,
      symbol: 'X_max',
      baseline: base.xMaxCap,
      current: curr.xMaxCap,
      delta: curr.xMaxCap - base.xMaxCap,
      higherIsBetter: true,
    },
    {
      id: 'yMax',
      label: `${term('goodY', lang, bilingual)} Max`,
      symbol: 'Y_max',
      baseline: base.yMaxCap,
      current: curr.yMaxCap,
      delta: curr.yMaxCap - base.yMaxCap,
      higherIsBetter: true,
    },
    {
      id: 'mrt',
      label: term('opportunityCost', lang, bilingual),
      symbol: 'MRT',
      baseline: base.mrt,
      current: curr.mrt,
      delta: curr.mrt - base.mrt,
      higherIsBetter: null,
    },
    {
      id: 'util',
      label: lang === 'tr' ? 'Kapasite Kullanımı' : 'Frontier Ratio',
      symbol: 'U%',
      baseline: base.utilizationRatio * 100,
      current: curr.utilizationRatio * 100,
      delta: (curr.utilizationRatio - base.utilizationRatio) * 100,
      format: 'percent',
      higherIsBetter: null,
    },
    {
      id: 'status',
      label: lang === 'tr' ? 'Nokta Durumu' : 'Point Status',
      symbol: 'P(X,Y)',
      baseline: term('efficientPoint', lang, bilingual),
      current: statusLabel,
      format: 'text',
      higherIsBetter: null,
    },
  ];
}

const fmt = (n: number) => n.toFixed(1);
const fmt2 = (n: number) => n.toFixed(2);

export function getPpfCommentary(
  params: PpfParams,
  lang: Language,
  bilingual: boolean
): string {
  const curr = computePpf(params);
  const oppLabel = term('opportunityCost', lang, bilingual);

  if (curr.status === 'unattainable') {
    return lang === 'tr'
      ? `Seçili üretim bileşimi P(${fmt(curr.pointX)}, ${fmt(curr.pointY)}) mevcut kaynaklar ve teknoloji ile ÜİE sınırının dışında kaldığı için ulaşılamaz bölgededir. Bu noktaya erişmek için ekonomik büyüme veya teknolojik gelişmeyle X/Y kapasitelerinin genişletilmesi gerekir.`
      : `The chosen bundle P(${fmt(curr.pointX)}, ${fmt(curr.pointY)}) lies outside the PPF and is currently unattainable with existing resources and technology. Reaching this output requires economic growth or technological progress to expand capacity.`;
  }

  if (curr.status === 'inefficient') {
    return lang === 'tr'
      ? `P(${fmt(curr.pointX)}, ${fmt(curr.pointY)}) noktası eğrinin iç bölgesinde (kapasite oranı %${fmt(curr.utilizationRatio * 100)}) yer aldığından kaynaklar etkin kullanılmamaktadır. Mevcut üretimde Y malından vazgeçmeden X üretimini artırarak sınıra ulaşmak mümkündür.`
      : `Point P(${fmt(curr.pointX)}, ${fmt(curr.pointY)}) lies inside the frontier (${fmt(curr.utilizationRatio * 100)}% of capacity), indicating unemployed or misallocated resources. The economy can expand output of both goods toward the frontier with zero trade-off.`;
  }

  return lang === 'tr'
    ? `Ekonomi P(${fmt(curr.pointX)}, ${fmt(curr.pointY)}) noktasında tam istihdam ve üretim etkinliği içindedir. Bu noktada 1 ek birim X üretmenin ${oppLabel} yaklaşık ${fmt2(curr.mrt)} birim Y malından vazgeçmeyi gerektirir.`
    : `The economy operates efficiently on the frontier at P(${fmt(curr.pointX)}, ${fmt(curr.pointY)}) with full resource utilization. At this bundle, the ${oppLabel} of producing 1 additional unit of Good X is ${fmt2(curr.mrt)} units of Good Y.`;
}
