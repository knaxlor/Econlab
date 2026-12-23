import React from 'react';
import type { ChartTheme, GraphOptions, Language, MonopolyParams } from '../../types/econ';
import { computeMonopoly } from '../../math/monopoly';
import { shortTerm } from '../../i18n/translations';
import {
  ChartFrame,
  clipLineToBox,
  createScales,
  PLOT_H,
  PLOT_PADDING,
  PLOT_W,
  pointsToSvgPath,
  type LegendItem,
} from './ChartFrame';

interface Props {
  params: MonopolyParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const MonopolyChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const res = computeMonopoly(params);
  const sw = options.strokeScale;

  const xMax = 100;
  const yMax = 160;
  const { toX, toY } = createScales(xMax, yMax);

  const demandFn = (q: number) => params.a - params.b * q;
  const mrFn = (q: number) => params.a - 2 * params.b * q;
  const mcFn = (q: number) => params.c + params.d * q;
  const atcFn = (q: number) => params.F / q + params.c + 0.5 * params.d * q;

  const demandSeg = clipLineToBox(demandFn, xMax, yMax);
  const mrSeg = clipLineToBox(mrFn, xMax, yMax);
  const mcSeg = clipLineToBox(mcFn, xMax, yMax);

  // Sample smooth U-shaped ATC curve inside [0, xMax] x [0, yMax]
  const atcPoints: Array<{ x: number; y: number }> = [];
  for (let i = 1; i <= 200; i++) {
    const q = (i / 200) * xMax;
    const val = atcFn(q);
    if (val >= 0 && val <= yMax) {
      atcPoints.push({ x: q, y: val });
    }
  }
  const atcPath =
    atcPoints.length > 1
      ? pointsToSvgPath(atcPoints, toX, toY, false)
      : '';

  const isProfit = res.profit >= 0;

  // Profit / Loss rectangle between Pm and ATC(Qm)
  const profitRect =
    !res.noProduction && Math.abs(res.pMonopoly - res.atcAtQm) > 0.2
      ? [
          { x: 0, y: Math.min(yMax, Math.max(res.pMonopoly, res.atcAtQm)) },
          { x: res.qMonopoly, y: Math.min(yMax, Math.max(res.pMonopoly, res.atcAtQm)) },
          { x: res.qMonopoly, y: Math.min(res.pMonopoly, res.atcAtQm) },
          { x: 0, y: Math.min(res.pMonopoly, res.atcAtQm) },
        ]
      : [];

  // Consumer Surplus triangle above Pm
  const csPolygon =
    !res.noProduction && res.csMonopoly > 1
      ? [
          { x: 0, y: Math.min(yMax, params.a) },
          { x: res.qMonopoly, y: res.pMonopoly },
          { x: 0, y: res.pMonopoly },
        ]
      : [];

  // Deadweight Loss triangle between Qm and Qc
  const dwlPolygon =
    !res.noProduction && res.dwl > 1 && res.qCompetitive > res.qMonopoly + 0.2
      ? [
          { x: res.qMonopoly, y: res.pMonopoly },
          { x: res.qCompetitive, y: res.pCompetitive },
          { x: res.qMonopoly, y: res.mcAtQm },
        ]
      : [];

  const dwlCenterX = (2 * res.qMonopoly + res.qCompetitive) / 3;
  const dwlCenterY = (res.pMonopoly + res.mcAtQm + res.pCompetitive) / 3;

  const legend: LegendItem[] = [
    {
      label: isProfit
        ? `Π > 0 (${shortTerm('profit', lang, false)})`
        : `Π < 0 (${shortTerm('loss', lang, false)})`,
      color: isProfit ? theme.profitFill : theme.lossFill,
      swatch: true,
    },
    { label: `DWL (${shortTerm('deadweightLoss', lang, false)})`, color: theme.dwlFill, swatch: true },
    { label: `CS (${shortTerm('consumerSurplus', lang, false)})`, color: theme.csFill, swatch: true },
    { label: 'ATC', color: theme.atc },
  ];

  const xAxisLabel = `${lang === 'tr' ? 'Miktar' : 'Quantity'}${bilingual ? (lang === 'tr' ? ' (Quantity)' : ' (Miktar)') : ''} (Q)`;
  const yAxisLabel = `${lang === 'tr' ? 'Fiyat / Maliyet' : 'Price / Cost'}${bilingual ? (lang === 'tr' ? ' (Price / Cost)' : ' (Fiyat / Maliyet)') : ''} (P)`;
  const chartTitle =
    lang === 'tr'
      ? `Tekel Dengesi vs. Tam Rekabet${bilingual ? ' / Monopoly vs. Perfect Competition' : ''}`
      : `Monopoly vs. Perfect Competition${bilingual ? ' / Tekel vs. Tam Rekabet' : ''}`;

  const atcLabelPt = atcPoints[atcPoints.length - 1];

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="mono-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 20, 40, 60, 80, 100],
        yTicks: [0, 40, 80, 120, 160],
        xLabel: xAxisLabel,
        yLabel: yAxisLabel,
        title: chartTitle,
      }}
      overlays={
        !res.noProduction && options.showEquilibriumGuides ? (
          <>
            {/* Qm pill */}
            <g transform={`translate(${toX(res.qMonopoly)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
              <rect x={-23} y={2} width={46} height={17} rx={4} fill={theme.demand} />
              <text
                x={0}
                y={14}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {res.qMonopoly.toFixed(1)}
              </text>
            </g>

            {/* Qc pill (if distinct from Qm) */}
            {Math.abs(toX(res.qCompetitive) - toX(res.qMonopoly)) > 48 && (
              <g transform={`translate(${toX(res.qCompetitive)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
                <rect x={-23} y={2} width={46} height={17} rx={4} fill={theme.eqRefDot} />
                <text
                  x={0}
                  y={14}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  {res.qCompetitive.toFixed(1)}
                </text>
              </g>
            )}

            {/* Pm pill on Y axis */}
            <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(res.pMonopoly)})`}>
              <rect x={-44} y={-9} width={42} height={18} rx={4} fill={theme.demand} />
              <text
                x={-23}
                y={3.5}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {res.pMonopoly.toFixed(1)}
              </text>
            </g>

            {/* ATC(Qm) pill on Y axis if within bounds and distinct from Pm */}
            {res.atcAtQm <= yMax &&
              Math.abs(toY(res.atcAtQm) - toY(res.pMonopoly)) > 20 && (
                <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(res.atcAtQm)})`}>
                  <rect x={-44} y={-9} width={42} height={18} rx={4} fill={theme.atc} />
                  <text
                    x={-23}
                    y={3.5}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {res.atcAtQm.toFixed(1)}
                  </text>
                </g>
              )}
          </>
        ) : null
      }
    >
      {/* CS Triangle */}
      {options.showShadedAreas && csPolygon.length > 0 && (
        <path
          d={pointsToSvgPath(csPolygon, toX, toY)}
          fill={theme.csFill}
          stroke={theme.csStroke}
          strokeOpacity={0.3}
          strokeWidth={1}
        />
      )}

      {/* Profit / Loss Rectangle */}
      {options.showShadedAreas && profitRect.length > 0 && (
        <path
          d={pointsToSvgPath(profitRect, toX, toY)}
          fill={isProfit ? theme.profitFill : theme.lossFill}
          stroke={isProfit ? theme.profitStroke : theme.lossStroke}
          strokeOpacity={0.55}
          strokeWidth={1.2}
        />
      )}

      {/* DWL Triangle */}
      {options.showShadedAreas && dwlPolygon.length > 0 && (
        <path
          d={pointsToSvgPath(dwlPolygon, toX, toY)}
          fill={theme.dwlFill}
          stroke={theme.dwlStroke}
          strokeOpacity={0.6}
          strokeWidth={1.2}
        />
      )}

      {/* Shaded Region Labels */}
      {options.showShadedAreas && options.showCurveLabels && !res.noProduction && res.csMonopoly > 50 && res.qMonopoly > 8 && (
        <text
          x={toX(res.qMonopoly * (isProfit ? 0.32 : 0.22))}
          y={toY(
            isProfit
              ? (Math.min(yMax, params.a) + 2 * res.pMonopoly) / 3
              : Math.min(yMax - 4, Math.max(res.atcAtQm + 4, (Math.min(yMax, params.a) + res.pMonopoly) / 2))
          )}
          textAnchor="middle"
          fill={theme.csStroke}
          stroke={theme.bg}
          strokeWidth={3}
          paintOrder="stroke"
          fontSize="11.5"
          fontWeight="700"
        >
          CS
        </text>
      )}
      {options.showShadedAreas && options.showCurveLabels && !res.noProduction &&
        Math.abs(res.pMonopoly - res.atcAtQm) > 7 &&
        res.qMonopoly > 10 &&
        res.atcAtQm <= yMax && (
          <text
            x={toX(res.qMonopoly * (isProfit ? 0.5 : 0.56))}
            y={toY((res.pMonopoly + Math.min(yMax, res.atcAtQm)) / 2) + 4}
            textAnchor="middle"
            fill={isProfit ? theme.profitStroke : theme.lossStroke}
            stroke={theme.bg}
            strokeWidth={3}
            paintOrder="stroke"
            fontSize="11.5"
            fontWeight="700"
          >
            {isProfit
              ? lang === 'tr'
                ? 'Kâr (Π > 0)'
                : 'Profit (Π > 0)'
              : lang === 'tr'
                ? 'Zarar (Π < 0)'
                : 'Loss (Π < 0)'}
          </text>
        )}
      {options.showShadedAreas && options.showCurveLabels && !res.noProduction && res.dwl > 20 && res.qCompetitive - res.qMonopoly > 5 && (
        <text
          x={toX(dwlCenterX)}
          y={toY(dwlCenterY) + 4}
          textAnchor="middle"
          fill={theme.dwlStroke}
          fontSize="11"
          fontWeight="700"
        >
          DWL
        </text>
      )}

      {/* Demand Curve */}
      {demandSeg && (
        <>
          <line
            x1={toX(demandSeg[0].x)}
            y1={toY(demandSeg[0].y)}
            x2={toX(demandSeg[1].x)}
            y2={toY(demandSeg[1].y)}
            stroke={theme.demand}
            strokeWidth={2.7 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(demandSeg[1].x) - 16, PLOT_PADDING.left + PLOT_W - 22)}
              y={Math.max(toY(demandSeg[1].y) - 10, PLOT_PADDING.top + 18)}
              fill={theme.demand}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="13"
              fontWeight="700"
            >
              D
            </text>
          )}
        </>
      )}

      {/* Marginal Revenue (MR) */}
      {mrSeg && (
        <>
          <line
            x1={toX(mrSeg[0].x)}
            y1={toY(mrSeg[0].y)}
            x2={toX(mrSeg[1].x)}
            y2={toY(mrSeg[1].y)}
            stroke={theme.mr}
            strokeWidth={2.2 * sw}
            strokeDasharray="6 4"
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={toX(mrSeg[1].x) + 6}
              y={Math.min(toY(mrSeg[1].y) - 8, PLOT_PADDING.top + PLOT_H - 10)}
              fill={theme.mr}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12.5"
              fontWeight="700"
            >
              MR
            </text>
          )}
        </>
      )}

      {/* Marginal Cost (MC) */}
      {mcSeg && (
        <>
          <line
            x1={toX(mcSeg[0].x)}
            y1={toY(mcSeg[0].y)}
            x2={toX(mcSeg[1].x)}
            y2={toY(mcSeg[1].y)}
            stroke={theme.supply}
            strokeWidth={2.7 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(mcSeg[1].x) - 24, PLOT_PADDING.left + PLOT_W - 28)}
              y={Math.max(toY(mcSeg[1].y) - 8, PLOT_PADDING.top + 18)}
              fill={theme.supply}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="13"
              fontWeight="700"
            >
              MC
            </text>
          )}
        </>
      )}

      {/* Average Total Cost (ATC) */}
      {atcPath && (
        <>
          <path
            d={atcPath}
            fill="none"
            stroke={theme.atc}
            strokeWidth={2.4 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && atcLabelPt && (
            <text
              x={Math.min(toX(atcLabelPt.x) - 26, PLOT_PADDING.left + PLOT_W - 30)}
              y={Math.max(toY(atcLabelPt.y) - 8, PLOT_PADDING.top + 20)}
              fill={theme.atc}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12.5"
              fontWeight="700"
            >
              ATC
            </text>
          )}
        </>
      )}

      {/* Dashed Guides & Key Points */}
      {!res.noProduction && (
        <g>
          {options.showEquilibriumGuides && (
            <>
              <line
                x1={toX(res.qMonopoly)}
                y1={toY(Math.min(yMax, Math.max(res.pMonopoly, res.atcAtQm)))}
                x2={toX(res.qMonopoly)}
                y2={toY(0)}
                stroke={theme.axis}
                strokeWidth={1.4}
                strokeDasharray="4 3"
              />
              <line
                x1={toX(0)}
                y1={toY(res.pMonopoly)}
                x2={toX(res.qMonopoly)}
                y2={toY(res.pMonopoly)}
                stroke={theme.demand}
                strokeWidth={1.3}
                strokeDasharray="4 3"
              />
              {res.atcAtQm <= yMax && (
                <line
                  x1={toX(0)}
                  y1={toY(res.atcAtQm)}
                  x2={toX(res.qMonopoly)}
                  y2={toY(res.atcAtQm)}
                  stroke={theme.atc}
                  strokeWidth={1.3}
                  strokeDasharray="4 3"
                />
              )}
              {options.showBaseline && (
                <>
                  <line
                    x1={toX(res.qCompetitive)}
                    y1={toY(res.pCompetitive)}
                    x2={toX(res.qCompetitive)}
                    y2={toY(0)}
                    stroke={theme.mutedCurve}
                    strokeWidth={1.2}
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={toX(0)}
                    y1={toY(res.pCompetitive)}
                    x2={toX(res.qCompetitive)}
                    y2={toY(res.pCompetitive)}
                    stroke={theme.mutedCurve}
                    strokeWidth={1.2}
                    strokeDasharray="3 3"
                  />
                </>
              )}
            </>
          )}

          {/* MR = MC Dot */}
          <circle
            cx={toX(res.qMonopoly)}
            cy={toY(res.mcAtQm)}
            r={4.2}
            fill={theme.mr}
            stroke={theme.bg}
            strokeWidth={1.6}
          />
          <text
            x={toX(res.qMonopoly) - 8}
            y={toY(res.mcAtQm) + 14}
            textAnchor="end"
            fill={theme.mr}
            fontSize="10"
            fontWeight="700"
          >
            MR=MC
          </text>

          {/* Monopoly Equilibrium Point (Qm, Pm) */}
          <circle
            cx={toX(res.qMonopoly)}
            cy={toY(res.pMonopoly)}
            r={5.5}
            fill={theme.demand}
            stroke={theme.bg}
            strokeWidth={2}
          />
          <text
            x={toX(res.qMonopoly) + 8}
            y={toY(res.pMonopoly) - 8}
            fill={theme.demand}
            fontSize="11.5"
            fontWeight="700"
          >
            Em (Pm)
          </text>

          {/* Competitive Equilibrium Point (Qc, Pc) */}
          <circle
            cx={toX(res.qCompetitive)}
            cy={toY(res.pCompetitive)}
            r={4.5}
            fill={theme.bg}
            stroke={theme.eqRefDot}
            strokeWidth={2}
          />
          <text
            x={toX(res.qCompetitive) + 8}
            y={toY(res.pCompetitive) - 7}
            fill={theme.eqRefDot}
            fontSize="11"
            fontWeight="600"
          >
            Ec (Pc)
          </text>
        </g>
      )}
    </ChartFrame>
  );
};
