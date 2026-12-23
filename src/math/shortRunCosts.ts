import type { ComparisonRow, Language, Preset, ShortRunCostParams } from '../types/econ';
import { term } from '../i18n/translations';

// Cubic total cost: TC(Q) = F + ac*Q - bc*Q^2 + cc*Q^3
export const COST_CC = 0.08;

export const DEFAULT_SHORT_RUN_COSTS: ShortRunCostParams = {
  F: 240,
  ac: 45,
  bc: 3.0,
  marketPrice: 38,
};

export const SHORT_RUN_COST_PRESETS: Preset<ShortRunCostParams>[] = [
  {
    id: 'profit-zone',
    name: { tr: 'Kârlı Üretim (P > Başabaş)', en: 'Profitable Operation (P > Break-Even)' },
    description: {
      tr: 'Piyasa fiyatı minimum ATC (başabaş) üzerinde olduğundan firma pozitif ekonomik kâr elde eder.',
      en: 'Market price exceeds minimum ATC (break-even), yielding positive short-run economic profit.',
    },
    params: {
      F: 240,
      ac: 45,
      bc: 3.0,
      marketPrice: 46,
    },
  },
  {
    id: 'loss-operate',
    name: { tr: 'Zararına Üretim (AVC < P < ATC)', en: 'Operate at Loss (AVC < P < ATC)' },
    description: {
      tr: 'Fiyat ATC altında ancak AVC üzerindedir; firma sabit maliyetin bir kısmını kurtardığı için üretime devam eder.',
      en: 'Price sits below ATC yet above AVC; the firm stays open in the short run to cover part of fixed costs.',
    },
    params: {
      F: 240,
      ac: 45,
      bc: 3.0,
      marketPrice: 23,
    },
  },
  {
    id: 'shutdown-zone',
    name: { tr: 'Kapanma Eşiği Altı (P < min AVC)', en: 'Shutdown Zone (P < min AVC)' },
    description: {
      tr: 'Fiyat kapanma noktasının (min AVC) altına düştüğünde firma zararı sınırlamak için üretimi durdurur (Q* = 0).',
      en: 'Price falls below the shutdown threshold (min AVC), so the firm minimizes losses by producing Q* = 0.',
    },
    params: {
      F: 240,
      ac: 45,
      bc: 3.0,
      marketPrice: 12,
    },
  },
];

export type FirmDecision = 'profit' | 'breakeven' | 'operate-loss' | 'shutdown';

export interface ShortRunCostResult {
  F: number;
  ac: number;
  bc: number;
  cc: number;
  marketPrice: number;
  qShutdown: number;
  pShutdown: number;
  qBreakEven: number;
  pBreakEven: number;
  qOpt: number;
  atcAtOpt: number;
  avcAtOpt: number;
  profit: number;
  decision: FirmDecision;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function costMC(q: number, ac: number, bc: number, cc = COST_CC) {
  return ac - 2 * bc * q + 3 * cc * q * q;
}

export function costAVC(q: number, ac: number, bc: number, cc = COST_CC) {
  return ac - bc * q + cc * q * q;
}

export function costAFC(q: number, F: number) {
  return q > 1e-6 ? F / q : Infinity;
}

export function costATC(q: number, F: number, ac: number, bc: number, cc = COST_CC) {
  return costAFC(q, F) + costAVC(q, ac, bc, cc);
}

export function computeShortRunCosts(raw: ShortRunCostParams): ShortRunCostResult {
  const F = clamp(raw.F, 40, 600);
  const cc = COST_CC;
  const bc = clamp(raw.bc, 1.5, 3.3);
  // Guarantee MC minimum = ac - bc^2/(3*cc) >= 4 so MC never touches or crosses 0
  const minAcRequired = (bc * bc) / (3 * cc) + 4;
  const ac = clamp(raw.ac, minAcRequired, 75);
  const marketPrice = clamp(raw.marketPrice, 5, 90);

  // Exact Shutdown Point: min AVC where MC = AVC => Q_sd = bc / (2*cc)
  const qShutdown = bc / (2 * cc);
  const pShutdown = costAVC(qShutdown, ac, bc, cc);

  // Exact Break-Even Point: unique root > qShutdown of 2*cc*Q^3 - bc*Q^2 - F = 0
  let lo = qShutdown;
  let hi = 60;
  for (let i = 0; i < 45; i++) {
    const mid = (lo + hi) / 2;
    const g = 2 * cc * mid * mid * mid - bc * mid * mid - F;
    if (g < 0) lo = mid;
    else hi = mid;
  }
  const qBreakEven = (lo + hi) / 2;
  const pBreakEven = costATC(qBreakEven, F, ac, bc, cc);

  // Optimal competitive output: P = MC on upward-sloping branch above qShutdown
  let qOpt = 0;
  let decision: FirmDecision = 'shutdown';
  if (marketPrice >= pShutdown - 1e-6) {
    // 3*cc*Q^2 - 2*bc*Q + (ac - P) = 0 => upper root
    const disc = Math.max(0, 4 * bc * bc - 12 * cc * (ac - marketPrice));
    qOpt = (2 * bc + Math.sqrt(disc)) / (6 * cc);
    if (marketPrice > pBreakEven + 0.25) decision = 'profit';
    else if (Math.abs(marketPrice - pBreakEven) <= 0.25) decision = 'breakeven';
    else decision = 'operate-loss';
  }

  const atcAtOpt = qOpt > 0 ? costATC(qOpt, F, ac, bc, cc) : 0;
  const avcAtOpt = qOpt > 0 ? costAVC(qOpt, ac, bc, cc) : 0;
  const profit = qOpt > 0 ? (marketPrice - atcAtOpt) * qOpt : -F;

  return {
    F,
    ac,
    bc,
    cc,
    marketPrice,
    qShutdown,
    pShutdown,
    qBreakEven,
    pBreakEven,
    qOpt,
    atcAtOpt,
    avcAtOpt,
    profit,
    decision,
  };
}

export function getShortRunCostsComparison(
  params: ShortRunCostParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const base = computeShortRunCosts(DEFAULT_SHORT_RUN_COSTS);
  const curr = computeShortRunCosts(params);

  const decisionText: Record<FirmDecision, string> = {
    profit: lang === 'tr' ? 'Kârlı Üretim (Π > 0)' : 'Profitable (Π > 0)',
    breakeven: lang === 'tr' ? 'Başabaş (Π = 0)' : 'Break-Even (Π = 0)',
    'operate-loss': lang === 'tr' ? 'Zararına Üretim' : 'Operate at Loss',
    shutdown: lang === 'tr' ? 'Kapanma (Q* = 0)' : 'Shut Down (Q* = 0)',
  };

  return [
    {
      id: 'pBreakEven',
      label: term('breakEvenPoint', lang, bilingual),
      symbol: 'min ATC',
      baseline: base.pBreakEven,
      current: curr.pBreakEven,
      delta: curr.pBreakEven - base.pBreakEven,
      higherIsBetter: false,
    },
    {
      id: 'pShutdown',
      label: term('shutdownPoint', lang, bilingual),
      symbol: 'min AVC',
      baseline: base.pShutdown,
      current: curr.pShutdown,
      delta: curr.pShutdown - base.pShutdown,
      higherIsBetter: false,
    },
    {
      id: 'qOpt',
      label: term('optimalOutput', lang, bilingual),
      symbol: 'Q*',
      baseline: base.qOpt,
      current: curr.qOpt,
      delta: curr.qOpt - base.qOpt,
      higherIsBetter: null,
    },
    {
      id: 'profit',
      label: term('economicProfit', lang, bilingual),
      symbol: 'Π',
      baseline: base.profit,
      current: curr.profit,
      delta: curr.profit - base.profit,
      higherIsBetter: true,
    },
    {
      id: 'decision',
      label: lang === 'tr' ? 'Kısa Dönem Kararı' : 'Short-Run Decision',
      symbol: 'P vs C',
      baseline: decisionText[base.decision],
      current: decisionText[curr.decision],
      format: 'text',
      higherIsBetter: null,
    },
  ];
}

const fmt = (n: number) => n.toFixed(1);

export function getShortRunCostsCommentary(
  params: ShortRunCostParams,
  lang: Language,
  bilingual: boolean
): string {
  const curr = computeShortRunCosts(params);
  const sdLabel = term('shutdownPoint', lang, bilingual);
  const beLabel = term('breakEvenPoint', lang, bilingual);

  if (curr.decision === 'shutdown') {
    return lang === 'tr'
      ? `Piyasa fiyatı (P = ${fmt(curr.marketPrice)}) ${sdLabel} eşiğinin (min AVC = ${fmt(curr.pShutdown)}) altında kaldığından firma değişken maliyetlerini bile karşılayamaz. Zararı sabit maliyetle (−${fmt(curr.F)}) sınırlandırmak için üretimi durdurur (Q* = 0).`
      : `Because market price (P = ${fmt(curr.marketPrice)}) sits below the ${sdLabel} (min AVC = ${fmt(curr.pShutdown)}), the firm cannot even cover average variable cost. It shuts down immediately (Q* = 0) to cap losses at fixed cost (−${fmt(curr.F)}).`;
  }

  if (curr.decision === 'operate-loss') {
    return lang === 'tr'
      ? `Fiyat (P = ${fmt(curr.marketPrice)}) ${sdLabel} (${fmt(curr.pShutdown)}) ile ${beLabel} (${fmt(curr.pBreakEven)}) arasındadır. Firma Q* = ${fmt(curr.qOpt)} üretip ${fmt(Math.abs(curr.profit))} birim zarar yazsa da sabit maliyetinin bir kısmını karşıladığı için kapanmaktan daha avantajlıdır.`
      : `Price (P = ${fmt(curr.marketPrice)}) lies between the ${sdLabel} (${fmt(curr.pShutdown)}) and ${beLabel} (${fmt(curr.pBreakEven)}). Producing Q* = ${fmt(curr.qOpt)} yields a loss of ${fmt(Math.abs(curr.profit))}, which is smaller than fixed cost (${fmt(curr.F)}), so staying open is optimal.`;
  }

  return lang === 'tr'
    ? `Piyasa fiyatı (P = ${fmt(curr.marketPrice)}) ${beLabel} düzeyini (min ATC = ${fmt(curr.pBreakEven)}) aştığı için firma P = MC kuralıyla Q* = ${fmt(curr.qOpt)} birim üretmektedir. Ortalama maliyet ATC = ${fmt(curr.atcAtOpt)} olup firma ${fmt(curr.profit)} birim pozitif ekonomik kâr elde etmektedir.`
    : `With market price (P = ${fmt(curr.marketPrice)}) above the ${beLabel} (min ATC = ${fmt(curr.pBreakEven)}), the firm produces Q* = ${fmt(curr.qOpt)} where P = MC. Average total cost is ${fmt(curr.atcAtOpt)}, generating ${fmt(curr.profit)} in positive economic profit.`;
}
