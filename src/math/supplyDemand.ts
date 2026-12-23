import type { ComparisonRow, Language, Preset, SupplyDemandParams } from '../types/econ';
import { term } from '../i18n/translations';

export const DEFAULT_SUPPLY_DEMAND: SupplyDemandParams = {
  a: 100,
  b: 1.0,
  c: 20,
  d: 1.0,
  taxEnabled: false,
  tax: 20,
  ceilingEnabled: false,
  priceCeiling: 45,
  floorEnabled: false,
  priceFloor: 75,
};

export const SUPPLY_DEMAND_PRESETS: Preset<SupplyDemandParams>[] = [
  {
    id: 'rent-control',
    name: { tr: 'Kira Tavan Fiyatı', en: 'Rent Price Ceiling' },
    description: {
      tr: 'Denge altındaki bağlayıcı tavan fiyat talep fazlası (kıtlık) ve dara kaybı yaratır.',
      en: 'A binding ceiling below equilibrium creates housing shortage and deadweight loss.',
    },
    params: {
      a: 100,
      b: 1.0,
      c: 20,
      d: 1.0,
      taxEnabled: false,
      tax: 20,
      ceilingEnabled: true,
      priceCeiling: 44,
      floorEnabled: false,
      priceFloor: 75,
    },
  },
  {
    id: 'fuel-excise-tax',
    name: { tr: 'Akaryakıt ÖTV Artışı', en: 'Fuel Excise Tax' },
    description: {
      tr: 'İnelastik talep yapısında birim verginin büyük yükü tüketicilere yansır, vergi geliri artar.',
      en: 'With inelastic demand, consumers bear most of the per-unit tax burden while generating tax revenue.',
    },
    params: {
      a: 120,
      b: 1.8,
      c: 20,
      d: 0.7,
      taxEnabled: true,
      tax: 25,
      ceilingEnabled: false,
      priceCeiling: 45,
      floorEnabled: false,
      priceFloor: 75,
    },
  },
  {
    id: 'demand-shock',
    name: { tr: 'Talep Şoku', en: 'Positive Demand Shock' },
    description: {
      tr: 'Talep eğrisinin sağa/yukarı kayması hem denge fiyatını hem de denge miktarını yükseltir.',
      en: 'An outward shift in demand increases both equilibrium price and quantity.',
    },
    params: {
      a: 130,
      b: 1.0,
      c: 20,
      d: 1.0,
      taxEnabled: false,
      tax: 20,
      ceilingEnabled: false,
      priceCeiling: 45,
      floorEnabled: false,
      priceFloor: 75,
    },
  },
];

export interface SupplyDemandResult {
  qFree: number;
  pFree: number;
  qActual: number;
  pBuyer: number;
  pSeller: number;
  pDemandAtQ: number;
  pSupplyAtQ: number;
  effTax: number;
  isCeilingBinding: boolean;
  isFloorBinding: boolean;
  qDemandedAtControl: number;
  qSuppliedAtControl: number;
  shortage: number;
  surplusMarket: number;
  cs: number;
  ps: number;
  taxRevenue: number;
  dwl: number;
  totalSurplus: number;
  freeTotalSurplus: number;
  noTrade: boolean;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function computeSupplyDemand(raw: SupplyDemandParams): SupplyDemandResult {
  const a = clamp(raw.a, 20, 180);
  const b = clamp(raw.b, 0.25, 3.5);
  const c = clamp(raw.c, 0, 120);
  const d = clamp(raw.d, 0.25, 3.5);
  const effTax = raw.taxEnabled ? clamp(raw.tax, 0, 80) : 0;

  if (a <= c) {
    return {
      qFree: 0,
      pFree: Math.max(0, a),
      qActual: 0,
      pBuyer: Math.max(0, a),
      pSeller: Math.max(0, a),
      pDemandAtQ: Math.max(0, a),
      pSupplyAtQ: Math.max(0, c),
      effTax,
      isCeilingBinding: false,
      isFloorBinding: false,
      qDemandedAtControl: 0,
      qSuppliedAtControl: 0,
      shortage: 0,
      surplusMarket: 0,
      cs: 0,
      ps: 0,
      taxRevenue: 0,
      dwl: 0,
      totalSurplus: 0,
      freeTotalSurplus: 0,
      noTrade: true,
    };
  }

  const qFree = Math.max(0, (a - c) / (b + d));
  const pFree = Math.max(0, c + d * qFree);
  const freeTotalSurplus = 0.5 * (a - c) * qFree;

  // Tax-only unconstrained equilibrium
  const qTax = Math.max(0, (a - c - effTax) / (b + d));
  const pTaxBuyer = qTax > 0 ? Math.max(0, a - b * qTax) : Math.max(0, a);
  const pTaxSeller = qTax > 0 ? Math.max(0, pTaxBuyer - effTax) : Math.max(0, c);

  const ceilingVal = clamp(raw.priceCeiling, 0, 180);
  const floorVal = clamp(raw.priceFloor, 0, 180);

  const isCeilingBinding = raw.ceilingEnabled && ceilingVal < pTaxBuyer - 1e-6;
  const isFloorBinding = !raw.ceilingEnabled && raw.floorEnabled && floorVal > pTaxBuyer + 1e-6;

  let qActual = qTax;
  let pBuyer = pTaxBuyer;
  let pSeller = pTaxSeller;
  let qDemandedAtControl = qTax;
  let qSuppliedAtControl = qTax;
  let shortage = 0;
  let surplusMarket = 0;

  if (isCeilingBinding) {
    pBuyer = ceilingVal;
    pSeller = Math.max(0, ceilingVal - effTax);
    qDemandedAtControl = Math.max(0, (a - pBuyer) / b);
    qSuppliedAtControl = Math.max(0, (pSeller - c) / d);
    qActual = Math.min(qDemandedAtControl, qSuppliedAtControl);
    shortage = Math.max(0, qDemandedAtControl - qSuppliedAtControl);
  } else if (isFloorBinding) {
    pBuyer = floorVal;
    pSeller = Math.max(0, floorVal - effTax);
    qDemandedAtControl = Math.max(0, (a - pBuyer) / b);
    qSuppliedAtControl = Math.max(0, (pSeller - c) / d);
    qActual = Math.min(qDemandedAtControl, qSuppliedAtControl);
    surplusMarket = Math.max(0, qSuppliedAtControl - qDemandedAtControl);
  }

  const pDemandAtQ = Math.max(0, a - b * qActual);
  const pSupplyAtQ = Math.max(0, c + d * qActual);

  let cs = 0;
  let ps = 0;
  if (qActual > 1e-6) {
    cs = Math.max(0, 0.5 * ((a - pBuyer) + (pDemandAtQ - pBuyer)) * qActual);
    ps = Math.max(0, 0.5 * ((pSeller - c) + (pSeller - pSupplyAtQ)) * qActual);
  }
  const taxRevenue = Math.max(0, effTax * qActual);
  const dwl = Math.max(0, 0.5 * Math.max(0, pDemandAtQ - pSupplyAtQ) * Math.max(0, qFree - qActual));
  const totalSurplus = cs + ps + taxRevenue;

  return {
    qFree,
    pFree,
    qActual,
    pBuyer,
    pSeller,
    pDemandAtQ,
    pSupplyAtQ,
    effTax,
    isCeilingBinding,
    isFloorBinding,
    qDemandedAtControl,
    qSuppliedAtControl,
    shortage,
    surplusMarket,
    cs,
    ps,
    taxRevenue,
    dwl,
    totalSurplus,
    freeTotalSurplus,
    noTrade: qActual <= 1e-6,
  };
}

export function getSupplyDemandComparison(
  params: SupplyDemandParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const base = computeSupplyDemand(DEFAULT_SUPPLY_DEMAND);
  const curr = computeSupplyDemand(params);

  const rows: ComparisonRow[] = [
    {
      id: 'pBuyer',
      label: curr.effTax > 0 ? term('buyerPrice', lang, bilingual) : term('equilibriumPrice', lang, bilingual),
      symbol: curr.effTax > 0 ? 'Pb' : 'P*',
      baseline: base.pBuyer,
      current: curr.pBuyer,
      delta: curr.pBuyer - base.pBuyer,
      higherIsBetter: null,
    },
    ...(curr.effTax > 0
      ? [
          {
            id: 'pSeller',
            label: term('sellerPrice', lang, bilingual),
            symbol: 'Ps',
            baseline: base.pSeller,
            current: curr.pSeller,
            delta: curr.pSeller - base.pSeller,
            higherIsBetter: null,
          } satisfies ComparisonRow,
        ]
      : []),
    {
      id: 'qActual',
      label: term('equilibriumQty', lang, bilingual),
      symbol: 'Q*',
      baseline: base.qActual,
      current: curr.qActual,
      delta: curr.qActual - base.qActual,
      higherIsBetter: null,
    },
    {
      id: 'cs',
      label: term('consumerSurplus', lang, bilingual),
      symbol: 'CS',
      baseline: base.cs,
      current: curr.cs,
      delta: curr.cs - base.cs,
      higherIsBetter: true,
    },
    {
      id: 'ps',
      label: term('producerSurplus', lang, bilingual),
      symbol: 'PS',
      baseline: base.ps,
      current: curr.ps,
      delta: curr.ps - base.ps,
      higherIsBetter: true,
    },
    {
      id: 'tr',
      label: term('taxRevenue', lang, bilingual),
      symbol: 'TR',
      baseline: base.taxRevenue,
      current: curr.taxRevenue,
      delta: curr.taxRevenue - base.taxRevenue,
      higherIsBetter: null,
    },
    {
      id: 'dwl',
      label: term('deadweightLoss', lang, bilingual),
      symbol: 'DWL',
      baseline: base.dwl,
      current: curr.dwl,
      delta: curr.dwl - base.dwl,
      higherIsBetter: false,
    },
  ];

  if (curr.isCeilingBinding) {
    rows.push({
      id: 'shortage',
      label: term('shortage', lang, bilingual),
      symbol: 'Qd − Qs',
      baseline: 0,
      current: curr.shortage,
      delta: curr.shortage,
      higherIsBetter: false,
    });
  } else if (curr.isFloorBinding) {
    rows.push({
      id: 'surplus',
      label: term('surplusMarket', lang, bilingual),
      symbol: 'Qs − Qd',
      baseline: 0,
      current: curr.surplusMarket,
      delta: curr.surplusMarket,
      higherIsBetter: false,
    });
  }

  return rows;
}

const fmt = (n: number) => n.toFixed(1);

export function getSupplyDemandCommentary(
  params: SupplyDemandParams,
  lang: Language,
  bilingual: boolean
): string {
  const base = computeSupplyDemand(DEFAULT_SUPPLY_DEMAND);
  const curr = computeSupplyDemand(params);
  const dwlLabel = term('deadweightLoss', lang, bilingual);
  const csLabel = term('consumerSurplus', lang, bilingual);
  const psLabel = term('producerSurplus', lang, bilingual);

  if (curr.noTrade) {
    return lang === 'tr'
      ? `Mevcut parametreler veya müdahale altında alıcıların ödeme istekliliği satıcıların maliyetini karşılamadığı için piyasada işlem miktarı sıfıra (Q* = 0) düşmüştür. Piyasanın yeniden açılması için talep kesenini yükseltin veya vergi/fiyat kısıtını gevşetin.`
      : `Under the current parameters or intervention, willingness to pay does not cover supply cost, collapsing market quantity to zero (Q* = 0). Raise the demand intercept or relax the tax/price control to restore trade.`;
  }

  if (curr.isCeilingBinding) {
    return lang === 'tr'
      ? `Denge fiyatının (P = ${fmt(curr.pFree)}) altındaki bağlayıcı tavan fiyat (Pc = ${fmt(params.priceCeiling)}), işlem miktarını ${fmt(curr.qActual)} birime düşürerek ${fmt(curr.shortage)} birimlik talep fazlası (kıtlık) yarattı. Bu müdahale toplamda ${fmt(curr.dwl)} birimlik ${dwlLabel} doğururken ${psLabel} ${fmt(curr.ps)} birime geriledi.`
      : `A binding price ceiling (Pc = ${fmt(params.priceCeiling)}) below equilibrium (P = ${fmt(curr.pFree)}) lowers traded quantity to ${fmt(curr.qActual)} and creates a shortage of ${fmt(curr.shortage)} units. This intervention generates ${fmt(curr.dwl)} in ${dwlLabel} while reducing ${psLabel} to ${fmt(curr.ps)}.`;
  }

  if (curr.isFloorBinding) {
    return lang === 'tr'
      ? `Denge fiyatının (P = ${fmt(curr.pFree)}) üzerindeki bağlayıcı taban fiyat (Pf = ${fmt(params.priceFloor)}), talep edilen miktarı ${fmt(curr.qActual)} birime daraltarak ${fmt(curr.surplusMarket)} birimlik arz fazlası oluşturdu. Tüketicilerin refahı (${csLabel}) ${fmt(curr.cs)} birime inerken piyasada ${fmt(curr.dwl)} birimlik ${dwlLabel} oluştu.`
      : `A binding price floor (Pf = ${fmt(params.priceFloor)}) above equilibrium (P = ${fmt(curr.pFree)}) shrinks quantity demanded to ${fmt(curr.qActual)} and creates a surplus of ${fmt(curr.surplusMarket)} units. ${csLabel} falls to ${fmt(curr.cs)} alongside ${fmt(curr.dwl)} in ${dwlLabel}.`;
  }

  if (params.ceilingEnabled && !curr.isCeilingBinding) {
    return lang === 'tr'
      ? `Belirlenen tavan fiyat (Pc = ${fmt(params.priceCeiling)}) piyasa denge fiyatının (${fmt(curr.pBuyer)}) üzerinde kaldığı için bağlayıcı değildir. Piyasa kendi dengesinde (P* = ${fmt(curr.pBuyer)}, Q* = ${fmt(curr.qActual)}) işlem görmeye devam etmektedir.`
      : `The set price ceiling (Pc = ${fmt(params.priceCeiling)}) sits above the market price (${fmt(curr.pBuyer)}) and is therefore non-binding. The market clears freely at P* = ${fmt(curr.pBuyer)} and Q* = ${fmt(curr.qActual)}.`;
  }

  if (params.floorEnabled && !curr.isFloorBinding) {
    return lang === 'tr'
      ? `Belirlenen taban fiyat (Pf = ${fmt(params.priceFloor)}) piyasa denge fiyatının (${fmt(curr.pBuyer)}) altında kaldığı için bağlayıcı değildir. Piyasa dengesi (P* = ${fmt(curr.pBuyer)}, Q* = ${fmt(curr.qActual)}) bu kısıttan etkilenmeden korunmaktadır.`
      : `The set price floor (Pf = ${fmt(params.priceFloor)}) lies below the market price (${fmt(curr.pBuyer)}) and is non-binding. Market equilibrium remains unaffected at P* = ${fmt(curr.pBuyer)} and Q* = ${fmt(curr.qActual)}.`;
  }

  if (curr.effTax > 0) {
    return lang === 'tr'
      ? `${fmt(curr.effTax)} birimlik vergi uygulaması arz eğrisini yukarı kaydırarak alıcı fiyatını ${fmt(curr.pBuyer)}'e yükseltirken satıcı net fiyatını ${fmt(curr.pSeller)}'e ve miktarı ${fmt(curr.qActual)}'e düşürdü. Devlet ${fmt(curr.taxRevenue)} birim vergi geliri elde ederken piyasada ${fmt(curr.dwl)} birimlik ${dwlLabel} oluştu.`
      : `A per-unit tax of ${fmt(curr.effTax)} shifts the supply curve upward, raising buyer price to ${fmt(curr.pBuyer)}, lowering seller net price to ${fmt(curr.pSeller)}, and cutting quantity to ${fmt(curr.qActual)}. Government collects ${fmt(curr.taxRevenue)} in tax revenue, while ${fmt(curr.dwl)} is lost as ${dwlLabel}.`;
  }

  const dP = curr.pBuyer - base.pBuyer;
  const dQ = curr.qActual - base.qActual;
  if (Math.abs(dP) < 0.05 && Math.abs(dQ) < 0.05) {
    return lang === 'tr'
      ? `Piyasa müdahalesiz başlangıç dengesinde (P* = ${fmt(curr.pBuyer)}, Q* = ${fmt(curr.qActual)}) olup kaynak dağılımı Pareto etkindir (${dwlLabel} = 0). Toplam refah ${fmt(curr.totalSurplus)} birimdir (${csLabel}: ${fmt(curr.cs)}, ${psLabel}: ${fmt(curr.ps)}).`
      : `The market is at its baseline unconstrained equilibrium (P* = ${fmt(curr.pBuyer)}, Q* = ${fmt(curr.qActual)}) with zero ${dwlLabel}. Total welfare is maximized at ${fmt(curr.totalSurplus)} (${csLabel}: ${fmt(curr.cs)}, ${psLabel}: ${fmt(curr.ps)}).`;
  }

  const pDirTr = dP > 0 ? 'yükselerek' : dP < 0 ? 'gerileyerek' : 'sabit kalarak';
  const qDirTr = dQ > 0 ? 'arttı' : dQ < 0 ? 'azaldı' : 'değişmedi';
  const pDirEn = dP > 0 ? 'rose' : dP < 0 ? 'fell' : 'stayed unchanged';
  const qDirEn = dQ > 0 ? 'expanded' : dQ < 0 ? 'contracted' : 'remained unchanged';

  return lang === 'tr'
    ? `Eğrilerdeki kayma/eğim değişikliği sonucunda denge fiyatı ${pDirTr} ${fmt(curr.pBuyer)} olurken denge miktarı ${fmt(curr.qActual)} birime ${qDirTr}. Müdahale bulunmadığından ${dwlLabel} sıfırdır ve toplam refah ${fmt(curr.totalSurplus)} birime ulaşmıştır.`
    : `Following the curve shift/slope change, equilibrium price ${pDirEn} to ${fmt(curr.pBuyer)} while quantity ${qDirEn} to ${fmt(curr.qActual)}. With no market distortion, ${dwlLabel} remains zero and total surplus equals ${fmt(curr.totalSurplus)}.`;
}
