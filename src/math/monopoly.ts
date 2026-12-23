import type { ComparisonRow, Language, MonopolyParams, Preset } from '../types/econ';
import { term } from '../i18n/translations';

export const DEFAULT_MONOPOLY: MonopolyParams = {
  a: 110,
  b: 1.2,
  F: 350,
  c: 18,
  d: 0.6,
};

export const MONOPOLY_PRESETS: Preset<MonopolyParams>[] = [
  {
    id: 'profitable-monopoly',
    name: { tr: 'Klasik Kârlı Tekel', en: 'Profitable Patent Monopoly' },
    description: {
      tr: 'MR = MC kuralıyla fiyat ATC üzerinde belirlenir; pozitif tekel kârı ve belirgin dara kaybı oluşur.',
      en: 'Under MR = MC, price exceeds ATC, yielding positive economic profit and a clear deadweight loss.',
    },
    params: {
      a: 110,
      b: 1.2,
      F: 350,
      c: 18,
      d: 0.6,
    },
  },
  {
    id: 'loss-monopoly',
    name: { tr: 'Yüksek Sabit Maliyet (Zarar)', en: 'High Fixed Cost (Loss)' },
    description: {
      tr: 'Yüksek sabit maliyet (F) ATC eğrisini tekel fiyatının üzerine taşır; firma kısa dönemde zarar eder.',
      en: 'High fixed costs push ATC above the monopoly price, generating a short-run economic loss.',
    },
    params: {
      a: 100,
      b: 1.3,
      F: 1450,
      c: 20,
      d: 0.7,
    },
  },
  {
    id: 'elastic-monopoly',
    name: { tr: 'Esnek Talep (Zayıf Pazar Gücü)', en: 'Elastic Demand (Low Market Power)' },
    description: {
      tr: 'Daha yatay talep eğrisi fiyat-maliyet marjını (Lerner endeksi) ve dara kaybını daraltır.',
      en: 'A flatter demand curve shrinks the price-cost markup (Lerner index) and deadweight loss.',
    },
    params: {
      a: 95,
      b: 0.55,
      F: 250,
      c: 22,
      d: 0.8,
    },
  },
];

export interface MonopolyResult {
  qMonopoly: number;
  pMonopoly: number;
  mcAtQm: number;
  atcAtQm: number;
  profit: number;
  qCompetitive: number;
  pCompetitive: number;
  csMonopoly: number;
  psMonopoly: number;
  csCompetitive: number;
  psCompetitive: number;
  dwl: number;
  lernerIndex: number;
  qMinAtc: number;
  minAtc: number;
  noProduction: boolean;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function computeMonopoly(raw: MonopolyParams): MonopolyResult {
  const a = clamp(raw.a, 40, 160);
  const b = clamp(raw.b, 0.3, 3.0);
  const F = clamp(raw.F, 0, 2200);
  const c = clamp(raw.c, 0, 90);
  const d = clamp(raw.d, 0.2, 2.5);

  const qMinAtc = F > 0 ? Math.sqrt((2 * F) / d) : 0;
  const minAtc = c + Math.sqrt(2 * F * d);

  if (a <= c) {
    return {
      qMonopoly: 0,
      pMonopoly: Math.max(0, a),
      mcAtQm: c,
      atcAtQm: c,
      profit: -F,
      qCompetitive: 0,
      pCompetitive: Math.max(0, a),
      csMonopoly: 0,
      psMonopoly: 0,
      csCompetitive: 0,
      psCompetitive: 0,
      dwl: 0,
      lernerIndex: 0,
      qMinAtc,
      minAtc,
      noProduction: true,
    };
  }

  // Monopoly: MR = a - 2bQ = MC = c + dQ => Qm = (a - c) / (2b + d)
  const qMonopoly = Math.max(0, (a - c) / (2 * b + d));
  const pMonopoly = Math.max(0, a - b * qMonopoly);
  const mcAtQm = c + d * qMonopoly;
  const atcAtQm = qMonopoly > 1e-6 ? F / qMonopoly + c + 0.5 * d * qMonopoly : c;
  const profit = (pMonopoly - atcAtQm) * qMonopoly;

  // Perfect Competition: P = a - bQ = MC = c + dQ => Qc = (a - c) / (b + d)
  const qCompetitive = Math.max(0, (a - c) / (b + d));
  const pCompetitive = Math.max(0, c + d * qCompetitive);

  const csMonopoly = Math.max(0, 0.5 * (a - pMonopoly) * qMonopoly);
  const psMonopoly = Math.max(0, 0.5 * ((pMonopoly - c) + (pMonopoly - mcAtQm)) * qMonopoly);
  const csCompetitive = Math.max(0, 0.5 * (a - pCompetitive) * qCompetitive);
  const psCompetitive = Math.max(0, 0.5 * (pCompetitive - c) * qCompetitive);
  const dwl = Math.max(0, 0.5 * (pMonopoly - mcAtQm) * (qCompetitive - qMonopoly));
  const lernerIndex = pMonopoly > 1e-6 ? clamp((pMonopoly - mcAtQm) / pMonopoly, 0, 1) : 0;

  return {
    qMonopoly,
    pMonopoly,
    mcAtQm,
    atcAtQm,
    profit,
    qCompetitive,
    pCompetitive,
    csMonopoly,
    psMonopoly,
    csCompetitive,
    psCompetitive,
    dwl,
    lernerIndex,
    qMinAtc,
    minAtc,
    noProduction: qMonopoly <= 1e-6,
  };
}

export function getMonopolyComparison(
  params: MonopolyParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const curr = computeMonopoly(params);
  // Compare Perfect Competition benchmark vs Monopoly outcome for current curves!
  return [
    {
      id: 'price',
      label: term('equilibriumPrice', lang, bilingual),
      symbol: 'Pc → Pm',
      baseline: curr.pCompetitive,
      current: curr.pMonopoly,
      delta: curr.pMonopoly - curr.pCompetitive,
      higherIsBetter: false,
    },
    {
      id: 'qty',
      label: term('equilibriumQty', lang, bilingual),
      symbol: 'Qc → Qm',
      baseline: curr.qCompetitive,
      current: curr.qMonopoly,
      delta: curr.qMonopoly - curr.qCompetitive,
      higherIsBetter: true,
    },
    {
      id: 'cs',
      label: term('consumerSurplus', lang, bilingual),
      symbol: 'CS',
      baseline: curr.csCompetitive,
      current: curr.csMonopoly,
      delta: curr.csMonopoly - curr.csCompetitive,
      higherIsBetter: true,
    },
    {
      id: 'ps',
      label: term('producerSurplus', lang, bilingual),
      symbol: 'PS',
      baseline: curr.psCompetitive,
      current: curr.psMonopoly,
      delta: curr.psMonopoly - curr.psCompetitive,
      higherIsBetter: true,
    },
    {
      id: 'profit',
      label: term('economicProfit', lang, bilingual),
      symbol: 'Π',
      baseline: 0,
      current: curr.profit,
      delta: curr.profit,
      higherIsBetter: true,
    },
    {
      id: 'dwl',
      label: term('deadweightLoss', lang, bilingual),
      symbol: 'DWL',
      baseline: 0,
      current: curr.dwl,
      delta: curr.dwl,
      higherIsBetter: false,
    },
    {
      id: 'lerner',
      label: term('lernerIndex', lang, bilingual),
      symbol: '(P−MC)/P',
      baseline: 0,
      current: curr.lernerIndex * 100,
      delta: curr.lernerIndex * 100,
      format: 'percent',
      higherIsBetter: null,
    },
  ];
}

const fmt = (n: number) => n.toFixed(1);

export function getMonopolyCommentary(
  params: MonopolyParams,
  lang: Language,
  bilingual: boolean
): string {
  const curr = computeMonopoly(params);
  const dwlLabel = term('deadweightLoss', lang, bilingual);
  const profitLabel = curr.profit >= 0 ? term('profit', lang, bilingual) : term('loss', lang, bilingual);

  if (curr.noProduction) {
    return lang === 'tr'
      ? `Talep keseni (a = ${fmt(params.a)}) başlangıç marjinal maliyetini (c = ${fmt(params.c)}) aşmadığı için tekelci üretim yapmamaktadır (Qm = 0). Üretim için talep eğrisini yukarı kaydırın veya marjinal maliyeti düşürün.`
      : `Because the demand intercept (a = ${fmt(params.a)}) does not exceed initial marginal cost (c = ${fmt(params.c)}), the monopolist produces zero output (Qm = 0). Shift demand upward or reduce marginal cost to initiate production.`;
  }

  const profitAbs = fmt(Math.abs(curr.profit));
  if (curr.profit >= 0) {
    return lang === 'tr'
      ? `Tekelci firma MR = MC koşuluyla üretimi tam rekabet düzeyinden (Qc = ${fmt(curr.qCompetitive)}) Qm = ${fmt(curr.qMonopoly)} birime kısarak fiyatı Pm = ${fmt(curr.pMonopoly)} düzeyinde belirlemiştir. Fiyat ortalama toplam maliyetin (ATC = ${fmt(curr.atcAtQm)}) üzerinde olduğundan ${profitAbs} birim ${profitLabel} elde edilirken toplumda ${fmt(curr.dwl)} birimlik ${dwlLabel} doğmuştur.`
      : `Setting MR = MC, the monopolist restricts output from the competitive level (Qc = ${fmt(curr.qCompetitive)}) down to Qm = ${fmt(curr.qMonopoly)} and charges Pm = ${fmt(curr.pMonopoly)}. Since price exceeds average total cost (ATC = ${fmt(curr.atcAtQm)}), the firm earns ${profitAbs} in ${profitLabel} while creating ${fmt(curr.dwl)} of ${dwlLabel}.`;
  }

  return lang === 'tr'
    ? `Tekelci MR = MC noktasında Qm = ${fmt(curr.qMonopoly)} ve Pm = ${fmt(curr.pMonopoly)} seçmesine karşın yüksek sabit maliyetler nedeniyle ATC (${fmt(curr.atcAtQm)}) fiyatın üzerinde kalmıştır. Bu durumda firma ${profitAbs} birim ${profitLabel} yazmakta, tam rekabetle kıyaslandığında ise ${fmt(curr.dwl)} birimlik ${dwlLabel} sürmektedir.`
    : `Although the monopolist chooses Qm = ${fmt(curr.qMonopoly)} and Pm = ${fmt(curr.pMonopoly)} via MR = MC, high fixed costs push ATC (${fmt(curr.atcAtQm)}) above price. The firm incurs a ${profitLabel} of ${profitAbs}, while allocative inefficiency still generates ${fmt(curr.dwl)} in ${dwlLabel}.`;
}
