import type { ComparisonRow, Language, PhillipsParams, Preset } from '../types/econ';
import { term } from '../i18n/translations';

export const DEFAULT_PHILLIPS: PhillipsParams = {
  un: 5.0,
  piE: 2.0,
  u: 5.0,
  slope: 1.2,
  supplyShock: 0.0,
};

export const PHILLIPS_PRESETS: Preset<PhillipsParams>[] = [
  {
    id: 'demand-tradeoff',
    name: { tr: 'Kısa Dönem Ödünleşme (Düşük İşsizlik)', en: 'Short-Run Trade-off (Low Unemployment)' },
    description: {
      tr: 'Genişletici talep işsizliği doğal oranın altına çeker; SRPC boyunca sola hareketle enflasyon yükselir.',
      en: 'Expansionary demand pushes unemployment below the natural rate, moving up along SRPC with higher inflation.',
    },
    params: {
      un: 5.0,
      piE: 2.0,
      u: 3.0,
      slope: 1.2,
      supplyShock: 0.0,
    },
  },
  {
    id: 'expectations-shift',
    name: { tr: 'Enflasyon Beklentisi Sıçraması', en: 'Unanchored Inflation Expectations' },
    description: {
      tr: 'Beklenen enflasyon (πᵉ) yükseldiğinde SRPC yukarı kayar; aynı işsizlik oranında daha yüksek enflasyon görülür.',
      en: 'Higher expected inflation (πᵉ) shifts the entire SRPC upward, raising inflation at every unemployment level.',
    },
    params: {
      un: 5.0,
      piE: 6.0,
      u: 5.0,
      slope: 1.2,
      supplyShock: 0.0,
    },
  },
  {
    id: 'stagflation-pc',
    name: { tr: 'Arz Şoku / Stagflasyon', en: 'Adverse Supply Shock (Stagflation)' },
    description: {
      tr: 'Pozitif maliyet şoku (ε > 0) SRPC’yi yukarı iterek hem işsizliği hem enflasyonu eşanlı artırır.',
      en: 'An adverse cost-push shock (ε > 0) shifts SRPC upward, driving both unemployment and inflation up together.',
    },
    params: {
      un: 5.0,
      piE: 3.0,
      u: 6.8,
      slope: 1.2,
      supplyShock: 3.5,
    },
  },
];

export interface PhillipsResult {
  un: number;
  piE: number;
  u: number;
  slope: number;
  supplyShock: number;
  piActual: number;
  unemploymentGap: number; // u - un
  srpcIntercept: number; // pi at u = 0
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function computePhillips(raw: PhillipsParams): PhillipsResult {
  const un = clamp(raw.un, 3.0, 8.0);
  const piE = clamp(raw.piE, 0.0, 10.0);
  const u = clamp(raw.u, 1.5, 11.0);
  const slope = clamp(raw.slope, 0.5, 2.5);
  const supplyShock = clamp(raw.supplyShock, -3.0, 5.0);

  const rawPi = piE - slope * (u - un) + supplyShock;
  const piActual = clamp(rawPi, 0.0, 14.0);
  const srpcIntercept = piE + slope * un + supplyShock;

  return {
    un,
    piE,
    u,
    slope,
    supplyShock,
    piActual,
    unemploymentGap: u - un,
    srpcIntercept,
  };
}

export function getPhillipsComparison(
  params: PhillipsParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const base = computePhillips(DEFAULT_PHILLIPS);
  const curr = computePhillips(params);

  return [
    {
      id: 'piActual',
      label: term('inflationRate', lang, bilingual),
      symbol: 'π',
      baseline: base.piActual,
      current: curr.piActual,
      delta: curr.piActual - base.piActual,
      format: 'percent',
      higherIsBetter: false,
    },
    {
      id: 'u',
      label: term('unemploymentRate', lang, bilingual),
      symbol: 'u',
      baseline: base.u,
      current: curr.u,
      delta: curr.u - base.u,
      format: 'percent',
      higherIsBetter: false,
    },
    {
      id: 'piE',
      label: term('expectedInflation', lang, bilingual),
      symbol: 'πᵉ',
      baseline: base.piE,
      current: curr.piE,
      delta: curr.piE - base.piE,
      format: 'percent',
      higherIsBetter: false,
    },
    {
      id: 'un',
      label: term('naturalUnemployment', lang, bilingual),
      symbol: 'uₙ',
      baseline: base.un,
      current: curr.un,
      delta: curr.un - base.un,
      format: 'percent',
      higherIsBetter: false,
    },
    {
      id: 'uGap',
      label: lang === 'tr' ? 'İşsizlik Açığı (u − uₙ)' : 'Unemployment Gap (u − uₙ)',
      symbol: 'u−uₙ',
      baseline: base.unemploymentGap,
      current: curr.unemploymentGap,
      delta: curr.unemploymentGap - base.unemploymentGap,
      format: 'percent',
      higherIsBetter: null,
    },
  ];
}

const fmt1 = (n: number) => n.toFixed(1);

export function getPhillipsCommentary(
  params: PhillipsParams,
  lang: Language,
  bilingual: boolean
): string {
  const curr = computePhillips(params);
  const srpcLabel = term('srpc', lang, bilingual);
  const expLabel = term('expectedInflation', lang, bilingual);

  const shifted = Math.abs(curr.piE - DEFAULT_PHILLIPS.piE) > 0.2 || Math.abs(curr.supplyShock) > 0.2;

  if (!shifted && Math.abs(curr.unemploymentGap) < 0.2) {
    return lang === 'tr'
      ? `Ekonomi uzun dönem Phillips eğrisi (LRPC) üzerinde doğal işsizlik oranında (u = uₙ = %${fmt1(curr.un)}) ve beklenen enflasyonla uyumlu (π = πᵉ = %${fmt1(curr.piActual)}) dengededir. Uzun dönemde enflasyon ile işsizlik arasında kalıcı bir ödünleşme bulunmaz.`
      : `The economy sits on the vertical LRPC at the natural unemployment rate (u = uₙ = ${fmt1(curr.un)}%) with inflation matching expectations (π = πᵉ = ${fmt1(curr.piActual)}%). In the long run, there is no permanent inflation-unemployment trade-off.`;
  }

  if (curr.supplyShock > 0.3) {
    return lang === 'tr'
      ? `Olumsuz arz şoku (+%${fmt1(curr.supplyShock)}) ${srpcLabel}'ni yukarı kaydırarak enflasyonu %${fmt1(curr.piActual)} düzeyine taşımıştır. İşsizliğin %${fmt1(curr.u)} seviyesinde seyretmesi politika yapıcılar için klasik stagflasyon ikilemini yaratır.`
      : `An adverse supply shock (+${fmt1(curr.supplyShock)}%) shifts the ${srpcLabel} upward, lifting inflation to ${fmt1(curr.piActual)}%. With unemployment at ${fmt1(curr.u)}%, policymakers face a classic stagflation dilemma.`;
  }

  if (Math.abs(curr.piE - DEFAULT_PHILLIPS.piE) > 0.2) {
    return lang === 'tr'
      ? `${expLabel} %${fmt1(curr.piE)} düzeyine çıktığı için ${srpcLabel} yukarı kaymış ve fiili enflasyon %${fmt1(curr.piActual)} olarak gerçekleşmiştir. Beklentiler çıpalanmadıkça işsizliği doğal oranın (%${fmt1(curr.un)}) altında tutmak enflasyonu kalıcı biçimde hızlandırır.`
      : `Higher ${expLabel} (${fmt1(curr.piE)}%) shifts the ${srpcLabel} upward, driving actual inflation to ${fmt1(curr.piActual)}%. Unless expectations are anchored, holding unemployment below the natural rate (${fmt1(curr.un)}%) accelerates inflation.`;
  }

  if (curr.unemploymentGap < -0.2) {
    return lang === 'tr'
      ? `İşsizlik oranı (%${fmt1(curr.u)}) doğal işsizlik oranının (%${fmt1(curr.un)}) altına indirilerek ${srpcLabel} boyunca yukarı hareket edilmiş ve enflasyon %${fmt1(curr.piActual)} düzeyine çıkmıştır. Uzun dönemde beklentilerin uyarlanmasıyla SRPC'nin yukarı kayması beklenir.`
      : `Lowering unemployment (${fmt1(curr.u)}%) below the natural rate (${fmt1(curr.un)}%) moves the economy up along the ${srpcLabel}, lifting inflation to ${fmt1(curr.piActual)}%. Over time, rising inflation expectations will shift SRPC upward toward LRPC.`;
  }

  return lang === 'tr'
    ? `İşsizlik oranı (%${fmt1(curr.u)}) doğal işsizlik oranının (%${fmt1(curr.un)}) üzerinde kaldığı için fiyat baskıları hafiflemiş ve enflasyon %${fmt1(curr.piActual)} düzeyine gerilemiştir. Kısa dönemde dezenflasyon süreci geçici işsizlik maliyetiyle birlikte ilerlemektedir.`
    : `Unemployment (${fmt1(curr.u)}%) exceeds the natural rate (${fmt1(curr.un)}%), easing price pressures and bringing inflation down to ${fmt1(curr.piActual)}%. Short-run disinflation comes with a temporary output and employment sacrifice.`;
}
