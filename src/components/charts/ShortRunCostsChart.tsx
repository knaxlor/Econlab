import React from 'react';
import type { ChartTheme, GraphOptions, Language, ShortRunCostParams } from '../../types/econ';
import {
  computeShortRunCosts,
  costAFC,
  costATC,
  costAVC,
  costMC,
} from '../../math/shortRunCosts';
import { shortTerm } from '../../i18n/translations';
import {
  ChartFrame,
  createScales,
  PLOT_H,
  PLOT_PADDING,
  PLOT_W,
  pointsToSvgPath,
  type LegendItem,
} from './ChartFrame';

interface Props {
  params: ShortRunCostParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const ShortRunCostsChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const res = computeShortRunCosts(params);
  const xMax = 36;
  const yMax = 100;
  const { toX, toY } = createScales(xMax, yMax);
  const sw = options.strokeScale;

  const sample = (fn: (q: number) => number, qMin = 0.5) => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 180; i++) {
      const q = qMin + (i / 180) * (xMax - qMin);
      const y = fn(q);
      if (Number.isFinite(y) && y >= 0 && y <= yMax) {
        pts.push({ x: q, y });
      }
    }
    return pts;
  };

  const mcPts = sample((q) => costMC(q, res.ac, res.bc, res.cc), 0.2);
  const atcPts = sample((q) => costATC(q, res.F, res.ac, res.bc, res.cc), 1.5);
  const avcPts = sample((q) => costAVC(q, res.ac, res.bc, res.cc), 0.5);
  const afcPts = sample((q) => costAFC(q, res.F), 2.0);

  const isProfit = res.decision === 'profit';
  const isLoss = res.decision === 'operate-loss';

  const profitRect =
    options.showShadedAreas && res.qOpt > 0.5 && (isProfit || isLoss)
      ? [
          { x: 0, y: Math.min(yMax, Math.max(res.marketPrice, res.atcAtOpt)) },
          { x: Math.min(xMax, res.qOpt), y: Math.min(yMax, Math.max(res.marketPrice, res.atcAtOpt)) },
          { x: Math.min(xMax, res.qOpt), y: Math.min(res.marketPrice, res.atcAtOpt) },
          { x: 0, y: Math.min(res.marketPrice, res.atcAtOpt) },
        ]
      : [];

  const legend: LegendItem[] = [
    { label: 'MC', color: theme.supply },
    { label: 'ATC', color: theme.demand },
    { label: 'AVC', color: theme.atc },
    { label: 'AFC', color: theme.mutedCurve, dashed: true },
  ];

  const xLabel = `${lang === 'tr' ? 'Üretim Miktarı' : 'Output'}${bilingual ? (lang === 'tr' ? ' (Output)' : ' (Üretim)') : ''} (Q)`;
  const yLabel = `${lang === 'tr' ? 'Maliyet / Fiyat' : 'Cost / Price'}${bilingual ? (lang === 'tr' ? ' (Cost / Price)' : ' (Maliyet / Fiyat)') : ''} (P, C)`;
  const chartTitle =
    lang === 'tr'
      ? `Kısa Dönem Maliyet Eğrileri${bilingual ? ' / Short-Run Cost Curves' : ''}`
      : `Short-Run Cost Curves${bilingual ? ' / Kısa Dönem Maliyet Eğrileri' : ''}`;

  const last = <T,>(arr: T[]) => arr[arr.length - 1];

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="costs-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 6, 12, 18, 24, 30, 36],
        yTicks: [0, 20, 40, 60, 80, 100],
        xLabel,
        yLabel,
        title: chartTitle,
      }}
      overlays={
        options.showEquilibriumGuides ? (
          <>
            {res.qOpt > 0.2 && res.qOpt <= xMax && (
              <g transform={`translate(${toX(res.qOpt)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
                <rect x={-22} y={2} width={44} height={17} rx={4} fill={theme.demand} />
                <text
                  x={0}
                  y={14}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  {res.qOpt.toFixed(1)}
                </text>
              </g>
            )}
            <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(res.marketPrice)})`}>
              <rect x={-44} y={-9} width={42} height={18} rx={4} fill={theme.ceilingColor} />
              <text
                x={-23}
                y={3.5}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {res.marketPrice.toFixed(1)}
              </text>
            </g>
          </>
        ) : null
      }
    >
      {/* Profit / Loss Rectangle */}
      {profitRect.length > 0 && (
        <path
          d={pointsToSvgPath(profitRect, toX, toY)}
          fill={isProfit ? theme.profitFill : theme.lossFill}
          stroke={isProfit ? theme.profitStroke : theme.lossStroke}
          strokeOpacity={0.5}
          strokeWidth={1.2}
        />
      )}

      {/* AFC */}
      {afcPts.length > 2 && (
        <>
          <path
            d={pointsToSvgPath(afcPts, toX, toY, false)}
            fill="none"
            stroke={theme.mutedCurve}
            strokeWidth={1.8 * sw}
            strokeDasharray="5 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(last(afcPts).x) - 24}
              y={toY(last(afcPts).y) - 6}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11"
              fontWeight="700"
            >
              AFC
            </text>
          )}
        </>
      )}

      {/* AVC */}
      {avcPts.length > 2 && (
        <>
          <path
            d={pointsToSvgPath(avcPts, toX, toY, false)}
            fill="none"
            stroke={theme.atc}
            strokeWidth={2.5 * sw}
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(last(avcPts).x) - 24, PLOT_PADDING.left + PLOT_W - 28)}
              y={toY(last(avcPts).y) + 14}
              fill={theme.atc}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="12"
              fontWeight="700"
            >
              AVC
            </text>
          )}
        </>
      )}

      {/* ATC */}
      {atcPts.length > 2 && (
        <>
          <path
            d={pointsToSvgPath(atcPts, toX, toY, false)}
            fill="none"
            stroke={theme.demand}
            strokeWidth={2.7 * sw}
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(last(atcPts).x) - 24, PLOT_PADDING.left + PLOT_W - 28)}
              y={Math.max(toY(last(atcPts).y) - 8, PLOT_PADDING.top + 18)}
              fill={theme.demand}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="12"
              fontWeight="700"
            >
              ATC
            </text>
          )}
        </>
      )}

      {/* MC */}
      {mcPts.length > 2 && (
        <>
          <path
            d={pointsToSvgPath(mcPts, toX, toY, false)}
            fill="none"
            stroke={theme.supply}
            strokeWidth={2.9 * sw}
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(last(mcPts).x) - 22, PLOT_PADDING.left + PLOT_W - 26)}
              y={Math.max(toY(last(mcPts).y) + 16, PLOT_PADDING.top + 18)}
              fill={theme.supply}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="12.5"
              fontWeight="700"
            >
              MC
            </text>
          )}
        </>
      )}

      {/* Competitive Market Price Line P = MR */}
      <line
        x1={toX(0)}
        y1={toY(res.marketPrice)}
        x2={toX(xMax)}
        y2={toY(res.marketPrice)}
        stroke={theme.ceilingColor}
        strokeWidth={2.2 * sw}
        strokeDasharray="7 4"
      />
      {options.showCurveLabels && (
        <text
          x={PLOT_PADDING.left + PLOT_W - 6}
          y={toY(res.marketPrice) - 7}
          textAnchor="end"
          fill={theme.ceilingColor}
          stroke={theme.bg}
          strokeWidth={3}
          paintOrder="stroke"
          fontSize="11.5"
          fontWeight="700"
        >
          {`P = MR = ${res.marketPrice.toFixed(1)}`}
        </text>
      )}

      {/* Shutdown Point (min AVC) */}
      <circle
        cx={toX(res.qShutdown)}
        cy={toY(res.pShutdown)}
        r={5.2}
        fill={theme.atc}
        stroke={theme.bg}
        strokeWidth={2}
      />
      {options.showCurveLabels && (
        <g transform={`translate(${toX(res.qShutdown) - 6}, ${toY(res.pShutdown) + 18})`}>
          <rect
            x={-68}
            y={-12}
            width={136}
            height={19}
            rx={4}
            fill={theme.labelBg}
            stroke={theme.atc}
            strokeWidth={1.1}
          />
          <text
            x={0}
            y={1}
            textAnchor="middle"
            fill={theme.atc}
            fontSize="9.8"
            fontWeight="700"
          >
            {`${shortTerm('shutdownPoint', lang, false)} (${res.pShutdown.toFixed(1)})`}
          </text>
        </g>
      )}

      {/* Break-Even Point (min ATC) */}
      <circle
        cx={toX(res.qBreakEven)}
        cy={toY(res.pBreakEven)}
        r={5.2}
        fill={theme.demand}
        stroke={theme.bg}
        strokeWidth={2}
      />
      {options.showCurveLabels && (
        <g transform={`translate(${toX(res.qBreakEven) + 74}, ${toY(res.pBreakEven) - 10})`}>
          <rect
            x={-68}
            y={-12}
            width={136}
            height={19}
            rx={4}
            fill={theme.labelBg}
            stroke={theme.demand}
            strokeWidth={1.1}
          />
          <text
            x={0}
            y={1}
            textAnchor="middle"
            fill={theme.demand}
            fontSize="9.8"
            fontWeight="700"
          >
            {`${shortTerm('breakEvenPoint', lang, false)} (${res.pBreakEven.toFixed(1)})`}
          </text>
        </g>
      )}

      {/* Optimal Output Q* Guide */}
      {res.qOpt > 0.2 && res.qOpt <= xMax && (
        <>
          {options.showEquilibriumGuides && (
            <line
              x1={toX(res.qOpt)}
              y1={toY(Math.min(yMax, Math.max(res.marketPrice, res.atcAtOpt)))}
              x2={toX(res.qOpt)}
              y2={toY(0)}
              stroke={theme.axis}
              strokeWidth={1.4}
              strokeDasharray="4 3"
            />
          )}
          <circle
            cx={toX(res.qOpt)}
            cy={toY(res.marketPrice)}
            r={5.5}
            fill={theme.eqDot}
            stroke={theme.bg}
            strokeWidth={2}
          />
        </>
      )}
    </ChartFrame>
  );
};
