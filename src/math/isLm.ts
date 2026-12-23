import type { ComparisonRow, IsLmParams, Language, Preset } from '../types/econ';
import { term } from '../i18n/translations';

// Fixed structural constants of the linear IS-LM economy:
// C = C0 + mpc*(Y - T), I = I0 - bI*r, M/P = km*Y - hm*r
export const IS_LM_CONSTANTS = {
  C0: 100,
  I0: 150,
  bI: 20, // Investment sensitivity to interest rate
  km: 0.5, // Money demand income sensitivity
  hm: 20, // Money demand interest sensitivity
};

export const DEFAULT_IS_LM: IsLmParams = {
  G: 100,
  T: 100,
  MP: 250,
  mpc: 0.75,
};

export const IS_LM_PRESETS: Preset<IsLmParams>[] = [
  {
    id: 'expansionary-fiscal',
    name: { tr: 'Genişletici Maliye Politikası', en: 'Expansionary Fiscal Policy' },
    description: {
      tr: 'Kamu harcamalarındaki (G) artış IS eğrisini sağa kaydırır; faiz artışı kısmi dışlama etkisi yaratır.',
      en: 'Higher government spending (G) shifts IS right; rising interest rates cause partial crowding out.',
    },
    params: {
      G: 165,
      T: 100,
      MP: 250,
      mpc: 0.75,
    },
  },
  {
    id: 'expansionary-monetary',
    name: { tr: 'Genişletici Para Politikası', en: 'Expansionary Monetary Policy' },
    description: {
      tr: 'Reel para arzındaki (M/P) artış LM eğrisini sağa kaydırarak faizleri düşürür ve yatırımları canlandırır.',
      en: 'Higher real money supply (M/P) shifts LM right, lowering interest rates and boosting investment.',
    },
    params: {
      G: 100,
      T: 100,
      MP: 340,
      mpc: 0.75,
    },
  },
  {
    id: 'policy-mix',
    name: { tr: 'Uyumlu Politika Karması', en: 'Accommodative Policy Mix' },
    description: {
      tr: 'Genişletici maliye ve para politikası birlikte uygulanarak dışlama etkisi olmadan hasıla artırılır.',
      en: 'Combining fiscal and monetary expansion raises output strongly while neutralizing crowding out.',
    },
    params: {
      G: 155,
      T: 100,
      MP: 335,
      mpc: 0.75,
    },
  },
];

export interface IsLmResult {
  A: number; // Autonomous spending
  Y: number;
  r: number;
  C: number;
  I: number;
  YNoCrowdingOut: number; // Output on new IS at baseline interest rate r0
  crowdingOutY: number; // Output lost due to rising interest rate
  crowdingOutI: number; // Private investment lost due to rising interest rate
  zlbHit: boolean;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function computeIsLmCore(raw: IsLmParams) {
  const { C0, I0, bI, km, hm } = IS_LM_CONSTANTS;
  const G = clamp(raw.G, 20, 260);
  const T = clamp(raw.T, 20, 260);
  const MP = clamp(raw.MP, 80, 480);
  const mpc = clamp(raw.mpc, 0.45, 0.85);

  const A = C0 + I0 + G - mpc * T;
  const denom = hm * (1 - mpc) + bI * km;
  let Y = Math.max(0, (hm * A + bI * MP) / denom);
  let r = (km * Y - MP) / hm;
  let zlbHit = false;

  // Enforce Zero Lower Bound (r >= 0)
  if (r < 0) {
    r = 0;
    zlbHit = true;
    Y = Math.max(0, A / (1 - mpc));
  }

  // Ensure r doesn't exceed vertical axis or yield negative investment wildly
  const C = Math.max(0, C0 + mpc * (Y - T));
  const I = Math.max(0, I0 - bI * r);

  return { A, Y, r, C, I, zlbHit, mpc, G, T, MP };
}

export function computeIsLm(raw: IsLmParams): IsLmResult {
  const { bI } = IS_LM_CONSTANTS;
  const base = computeIsLmCore(DEFAULT_IS_LM);
  const curr = computeIsLmCore(raw);

  // Hypothetical output on new IS curve if interest rate had stayed at r0
  const YNoCrowdingOut = Math.max(0, (curr.A - bI * base.r) / (1 - curr.mpc));
  const isShiftedRight = YNoCrowdingOut > base.Y + 0.5;
  const crowdingOutY =
    isShiftedRight && curr.r > base.r + 0.02 ? Math.max(0, YNoCrowdingOut - curr.Y) : 0;
  const crowdingOutI =
    isShiftedRight && curr.r > base.r + 0.02 ? Math.max(0, bI * (curr.r - base.r)) : 0;

  return {
    A: curr.A,
    Y: curr.Y,
    r: curr.r,
    C: curr.C,
    I: curr.I,
    YNoCrowdingOut,
    crowdingOutY,
    crowdingOutI,
    zlbHit: curr.zlbHit,
  };
}

export function getIsLmComparison(
  params: IsLmParams,
  lang: Language,
  bilingual: boolean
): ComparisonRow[] {
  const base = computeIsLm(DEFAULT_IS_LM);
  const curr = computeIsLm(params);

  return [
    {
      id: 'Y',
      label: term('outputY', lang, bilingual),
      symbol: 'Y*',
      baseline: base.Y,
      current: curr.Y,
      delta: curr.Y - base.Y,
      higherIsBetter: true,
    },
    {
      id: 'r',
      label: term('interestRate', lang, bilingual),
      symbol: 'r*',
      baseline: base.r,
      current: curr.r,
      delta: curr.r - base.r,
      format: 'percent',
      higherIsBetter: null,
    },
    {
      id: 'C',
      label: term('consumption', lang, bilingual),
      symbol: 'C',
      baseline: base.C,
      current: curr.C,
      delta: curr.C - base.C,
      higherIsBetter: true,
    },
    {
      id: 'I',
      label: term('investment', lang, bilingual),
      symbol: 'I',
      baseline: base.I,
      current: curr.I,
      delta: curr.I - base.I,
      higherIsBetter: true,
    },
    {
      id: 'crowdingOut',
      label: term('crowdingOut', lang, bilingual),
      symbol: 'ΔY_co',
      baseline: 0,
      current: curr.crowdingOutY,
      delta: curr.crowdingOutY,
      higherIsBetter: false,
    },
  ];
}

const fmt = (n: number) => n.toFixed(1);
const fmt2 = (n: number) => n.toFixed(2);

export function getIsLmCommentary(
  params: IsLmParams,
  lang: Language,
  bilingual: boolean
): string {
  const base = computeIsLm(DEFAULT_IS_LM);
  const curr = computeIsLm(params);
  const crowdLabel = term('crowdingOut', lang, bilingual);

  const dY = curr.Y - base.Y;
  const dR = curr.r - base.r;

  if (Math.abs(dY) < 0.5 && Math.abs(dR) < 0.05) {
    return lang === 'tr'
      ? `Ekonomi başlangıç IS-LM dengesinde (Y₀ = ${fmt(base.Y)}, r₀ = %${fmt2(base.r)}) bulunmaktadır. Maliye politikası (G, T) veya reel para arzı (M/P) kaydırıcılarını oynatarak faiz ve hasıla üzerindeki eşanlı etkileri gözlemleyebilirsiniz.`
      : `The economy is at its baseline IS-LM equilibrium (Y₀ = ${fmt(base.Y)}, r₀ = ${fmt2(base.r)}%). Adjust fiscal tools (G, T) or real money supply (M/P) to inspect simultaneous shifts in output and interest rates.`;
  }

  if (curr.crowdingOutY > 1) {
    return lang === 'tr'
      ? `Genişletici maliye politikası IS eğrisini sağa kaydırarak hasılayı ${fmt(curr.Y)} düzeyine yükseltirken denge faiz oranını %${fmt2(curr.r)} seviyesine çıkardı. Faiz artışı özel yatırımları ${fmt(curr.crowdingOutI)} birim azaltarak toplam ${fmt(curr.crowdingOutY)} birimlik ${crowdLabel} oluşturdu.`
      : `Expansionary fiscal policy shifts the IS curve right, lifting output to ${fmt(curr.Y)} while pushing the equilibrium interest rate up to ${fmt2(curr.r)}%. Higher interest rates reduce private investment by ${fmt(curr.crowdingOutI)}, generating ${fmt(curr.crowdingOutY)} in ${crowdLabel}.`;
  }

  if (curr.zlbHit) {
    return lang === 'tr'
      ? `Yüksek para arzı veya daraltıcı maliye koşulları faiz oranını sıfır alt sınırına (r* = %0.00) indirmiştir. Bu likidite tuzağı bölgesinde denge hasılası Y* = ${fmt(curr.Y)} olup maliye politikası dışlama etkisi olmadan tam çarpanla çalışır.`
      : `Monetary expansion or fiscal contraction has pushed the interest rate to the zero lower bound (r* = 0.00%). At Y* = ${fmt(curr.Y)}, fiscal policy operates with full multiplier power and zero crowding out.`;
  }

  const yDirTr = dY >= 0 ? 'yükselerek' : 'gerileyerek';
  const rDirTr = dR > 0.05 ? 'arttı' : dR < -0.05 ? 'düştü' : 'neredeyse sabit kaldı';
  const yDirEn = dY >= 0 ? 'expanded' : 'contracted';
  const rDirEn = dR > 0.05 ? 'rose' : dR < -0.05 ? 'fell' : 'remained nearly steady';

  return lang === 'tr'
    ? `Politika değişikliği sonucunda reel hasıla ${yDirTr} Y₁ = ${fmt(curr.Y)} olurken denge faiz oranı %${fmt2(curr.r)} düzeyine ${rDirTr}. Yeni dengede özel yatırımlar ${fmt(curr.I)} ve tüketim harcamaları ${fmt(curr.C)} birim olarak gerçekleşmiştir.`
    : `Following the policy change, real output ${yDirEn} to Y₁ = ${fmt(curr.Y)} while the equilibrium interest rate ${rDirEn} to ${fmt2(curr.r)}%. At the new equilibrium, private investment stands at ${fmt(curr.I)} and consumption at ${fmt(curr.C)}.`;
}
