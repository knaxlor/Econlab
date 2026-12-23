import type { AdAsParams, ComparisonRow, Language, Preset } from '../types/econ';
import { term } from '../i18n/translations';

export const AD_AS_CONSTANTS = {
  adInterceptBase: 200,
  adSlope: 1.0,
  srasInterceptBase: 20, // At Y=100 with slope 0.8 => P = 20 + 80 = 100
};

export const DEFAULT_AD_AS: AdAsParams = {
  adShock: 0,
  srasShock: 0,
  Yp: 100,
  srasSlope: 0.8,
};

export const AD_AS_PRESETS: Preset<AdAsParams>[] = [
  {
    id: 'stagflation',
    name: { tr: 'Stagflasyon (Maliyet Şoku)', en: 'Stagflation (Supply Shock)' },
    description: {
      tr: 'Enerji/maliyet şoku SRAS eğrisini yukarı iter: fiyatlar yükselirken üretim düşer ve durgunluk açığı doğar.',
      en: 'An adverse cost shock shifts SRAS upward: prices rise while output falls into a recessionary gap.',
    },
    params: {
      adShock: 0,
      srasShock: 32,
      Yp: 100,
      srasSlope: 0.8,
    },
  },
  {
    id: 'overheating',
    name: { tr: 'Talep Enflasyonu (Aşırı Isınma)', en: 'Demand-Pull Overheating' },
    description: {
      tr: 'Pozitif talep şoku AD eğrisini sağa kaydırır; hasıla potansiyeli aşar ve enflasyonist açık oluşur.',
      en: 'A positive demand shock shifts AD right, pushing GDP above potential into an inflationary gap.',
    },
    params: {
      adShock: 36,
      srasShock: 0,
      Yp: 100,
      srasSlope: 0.8,
    },
  },
  {
    id: 'recession',
    name: { tr: 'Talep Daralması (Resesyon)', en: 'Demand Contraction (Recession)' },
    description: {
      tr: 'Toplam talepteki sert düşüş hem fiyat düzeyini hem de üretimi potansiyelin altına çeker.',
      en: 'A sharp drop in aggregate demand lowers both the price level and output below potential GDP.',
    },
    params: {
      adShock: -36,
      srasShock: 0,
      Yp: 100,
      srasSlope: 0.8,
    },
  },
];

export type GapStatus = 'inflationary' | 'recessionary' | 'equilibrium';

export interface AdAsResult {
  adIntercept: number;
  srasIntercept: number;
  Y: number;
  P: number;
  Yp: number;
  gap: number; // Y - Yp
  gapStatus: GapStatus;
  pLongRun: number; // Price on current AD at Yp
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function computeAdAs(raw: AdAsParams): AdAsResult {
  const { adInterceptBase, adSlope, srasInterceptBase } = AD_AS_CONSTANTS;
  const adShock = clamp(raw.adShock, -60, 60);
  const srasShock = clamp(raw.srasShock, -50, 50);
  const Yp = clamp(raw.Yp, 65, 135);
  const srasSlope = clamp(raw.srasSlope, 0.35, 1.8);

  const adIntercept = adInterceptBase + adShock;
  // Keep baseline SRAS anchored around (100, 100) when slope changes so slope adjustment pivots cleanly around Y=100
  const baseAnchorIntercept = 100 - srasSlope * 100;
  const srasIntercept =
    Math.abs(srasSlope - 0.8) < 1e-6
      ? srasInterceptBase + srasShock
      : baseAnchorIntercept + srasShock;

  const rawY = (adIntercept - srasIntercept) / (adSlope + srasSlope);
  const Y = clamp(rawY, 0, 200);
  const P = Math.max(5, adIntercept - adSlope * Y);
  const gap = Y - Yp;
  const pLongRun = Math.max(5, adIntercept - adSlope * Yp);

  let gapStatus: GapStatus = 'equilibrium';
  if (gap > 0.75) gapStatus = 'inflationary';
  else if (gap < -0.75) gapStatus = 'recessionary';

  return {
    adIntercept,
    srasIntercept,
    Y,
    P,
    Yp,
    gap,
    gapStatus,
    pLongRun,
  };
}

export function getAdAsComparison(
  params: AdAsParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const base = computeAdAs(DEFAULT_AD_AS);
  const curr = computeAdAs(params);

  const statusText =
    curr.gapStatus === 'inflationary'
      ? term('inflationaryGap', lang, bilingual)
      : curr.gapStatus === 'recessionary'
        ? term('recessionaryGap', lang, bilingual)
        : term('fullEmployment', lang, bilingual);

  return [
    {
      id: 'Y',
      label: term('outputY', lang, bilingual),
      symbol: 'Y*',
      baseline: base.Y,
      current: curr.Y,
      delta: curr.Y - base.Y,
      higherIsBetter: null,
    },
    {
      id: 'P',
      label: term('priceLevel', lang, bilingual),
      symbol: 'P*',
      baseline: base.P,
      current: curr.P,
      delta: curr.P - base.P,
      higherIsBetter: false,
    },
    {
      id: 'Yp',
      label: term('potentialGdp', lang, bilingual),
      symbol: 'Yp',
      baseline: base.Yp,
      current: curr.Yp,
      delta: curr.Yp - base.Yp,
      higherIsBetter: true,
    },
    {
      id: 'gap',
      label: term('outputGap', lang, bilingual),
      symbol: 'Y − Yp',
      baseline: base.gap,
      current: curr.gap,
      delta: curr.gap - base.gap,
      higherIsBetter: null,
    },
    {
      id: 'status',
      label: lang === 'tr' ? 'Ekonomi Durumu' : 'Macro Regime',
      symbol: 'LRAS',
      baseline: term('fullEmployment', lang, bilingual),
      current: statusText,
      format: 'text',
      higherIsBetter: null,
    },
  ];
}

const fmt = (n: number) => n.toFixed(1);

export function getAdAsCommentary(
  params: AdAsParams,
  lang: Language,
  bilingual: boolean
): string {
  const base = computeAdAs(DEFAULT_AD_AS);
  const curr = computeAdAs(params);
  const infLabel = term('inflationaryGap', lang, bilingual);
  const recLabel = term('recessionaryGap', lang, bilingual);

  if (curr.gapStatus === 'equilibrium' && Math.abs(curr.P - base.P) < 0.5) {
    return lang === 'tr'
      ? `Ekonomi uzun dönem tam istihdam dengesinde (Y* = Yp = ${fmt(curr.Yp)}, P* = ${fmt(curr.P)}) yer almaktadır. Talep şoku (ΔAD) veya maliyet şoku (ΔSRAS) uygulayarak kısa dönem dalgalanmalarını analiz edebilirsiniz.`
      : `The economy rests at long-run full-employment equilibrium (Y* = Yp = ${fmt(curr.Yp)}, P* = ${fmt(curr.P)}). Apply a demand shock (ΔAD) or cost shock (ΔSRAS) to examine short-run macroeconomic fluctuations.`;
  }

  if (curr.gapStatus === 'inflationary') {
    return lang === 'tr'
      ? `Kısa dönem dengesi potansiyel hasılanın üzerine çıkarak (Y* = ${fmt(curr.Y)} > Yp = ${fmt(curr.Yp)}) ${fmt(curr.gap)} birimlik ${infLabel} oluşturdu. Fiyatlar genel düzeyi P* = ${fmt(curr.P)} olurken uzun dönemde ücretlerin artmasıyla SRAS'ın yukarı kayması beklenir.`
      : `Short-run output exceeds potential GDP (Y* = ${fmt(curr.Y)} > Yp = ${fmt(curr.Yp)}), opening an ${infLabel} of ${fmt(curr.gap)} units. The price level stands at P* = ${fmt(curr.P)}, creating upward wage pressure that pushes SRAS higher over the long run.`;
  }

  if (curr.gapStatus === 'recessionary') {
    const stag = curr.P > base.P + 1 && params.srasShock > 2;
    if (stag) {
      return lang === 'tr'
        ? `Olumsuz maliyet şoku SRAS eğrisini yukarı iterek hem fiyat düzeyini ${fmt(curr.P)}'e yükseltti hem de hasılayı ${fmt(curr.Y)} birime düşürdü (Stagflasyon). Potansiyel hasılanın ${fmt(Math.abs(curr.gap))} birim altında kalınması nedeniyle belirgin bir ${recLabel} oluşmuştur.`
        : `An adverse cost shock shifts SRAS upward, simultaneously lifting prices to ${fmt(curr.P)} and lowering output to ${fmt(curr.Y)} (stagflation). Operating ${fmt(Math.abs(curr.gap))} units below potential GDP opens a clear ${recLabel}.`;
    }
    return lang === 'tr'
      ? `Kısa dönem üretimi potansiyel hasılanın altında kalarak (Y* = ${fmt(curr.Y)} < Yp = ${fmt(curr.Yp)}) ${fmt(Math.abs(curr.gap))} birimlik ${recLabel} yarattı. Fiyatlar genel düzeyi P* = ${fmt(curr.P)} olup talep canlandırması veya uzun dönem maliyet uyarlaması dengeyi geri getirebilir.`
      : `Short-run output falls short of potential GDP (Y* = ${fmt(curr.Y)} < Yp = ${fmt(curr.Yp)}), creating a ${recLabel} of ${fmt(Math.abs(curr.gap))} units. With the price level at P* = ${fmt(curr.P)}, demand stimulus or downward wage adjustment can restore full employment.`;
  }

  return lang === 'tr'
    ? `Kısa dönem hasılası potansiyel düzeyle uyumlu (Y* = ${fmt(curr.Y)} ≈ Yp) olup fiyatlar genel düzeyi P* = ${fmt(curr.P)} olarak dengelenmiştir. Uzun dönem toplam arz (LRAS) ekseninde tam istihdam korunmaktadır.`
    : `Short-run output aligns with potential GDP (Y* = ${fmt(curr.Y)} ≈ Yp) at a price level of P* = ${fmt(curr.P)}. Full employment is maintained along the long-run aggregate supply (LRAS) curve.`;
}
