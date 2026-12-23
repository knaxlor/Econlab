import React from 'react';
import type { ChartTheme, ConsumerParams, GraphOptions, Language } from '../../types/econ';
import { computeConsumer, DEFAULT_CONSUMER, indifferenceY } from '../../math/consumer';
import { shortTerm, term } from '../../i18n/translations';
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
  params: ConsumerParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const ConsumerChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const base = computeConsumer(DEFAULT_CONSUMER);
  const curr = computeConsumer(params);

  const xMax = 100;
  const yMax = 100;
  const { toX, toY } = createScales(xMax, yMax);
  const sw = options.strokeScale;

  const budgetFn = (x: number) => (curr.income - curr.px * x) / curr.py;
  const baseBudgetFn = (x: number) => (base.income - base.px * x) / base.py;

  const budgetSeg = clipLineToBox(budgetFn, xMax, yMax);
  const baseBudgetSeg = clipLineToBox(baseBudgetFn, xMax, yMax);

  const changed =
    Math.abs(params.income - DEFAULT_CONSUMER.income) > 0.5 ||
    Math.abs(params.px - DEFAULT_CONSUMER.px) > 0.05 ||
    Math.abs(params.py - DEFAULT_CONSUMER.py) > 0.05 ||
    Math.abs(params.alpha - DEFAULT_CONSUMER.alpha) > 0.01;

  const sampleIC = (u: number, alpha: number) => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 1; i <= 200; i++) {
      const x = (i / 200) * xMax;
      const y = indifferenceY(x, u, alpha);
      if (y >= 0 && y <= yMax) pts.push({ x, y });
    }
    return pts;
  };

  const icOptPts = sampleIC(curr.utility, curr.alpha);
  const icLowPts = sampleIC(curr.utility * 0.72, curr.alpha);
  const icHighPts = sampleIC(curr.utility * 1.28, curr.alpha);

  const budgetAreaPts = budgetSeg
    ? [
        { x: 0, y: 0 },
        { x: 0, y: Math.min(yMax, curr.yInt) },
        ...(budgetSeg[0].x > 0.01 ? [budgetSeg[0]] : []),
        budgetSeg[1],
        { x: Math.min(xMax, curr.xInt), y: 0 },
      ]
    : [];

  const legend: LegendItem[] = [
    { label: shortTerm('budgetLine', lang, false), color: theme.demand },
    { label: `${shortTerm('indifferenceCurve', lang, false)} (U*)`, color: theme.mr },
    ...(changed && options.showBaseline
      ? [{ label: 'BL₀', color: theme.mutedCurve, dashed: true }]
      : []),
  ];

  const chartTitle =
    lang === 'tr'
      ? `Tüketici Dengesi (MRS = Px / Py)${bilingual ? ' / Consumer Equilibrium' : ''}`
      : `Consumer Equilibrium (MRS = Px / Py)${bilingual ? ' / Tüketici Dengesi' : ''}`;

  const icOptEnd = icOptPts[icOptPts.length - 1];

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="consumer-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 20, 40, 60, 80, 100],
        yTicks: [0, 20, 40, 60, 80, 100],
        xLabel: term('goodX', lang, bilingual),
        yLabel: term('goodY', lang, bilingual),
        title: chartTitle,
      }}
      overlays={
        options.showEquilibriumGuides ? (
          <>
            <g transform={`translate(${toX(Math.min(xMax, curr.xOpt))}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
              <rect x={-22} y={2} width={44} height={17} rx={4} fill={theme.mr} />
              <text
                x={0}
                y={14}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {curr.xOpt.toFixed(1)}
              </text>
            </g>
            <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(Math.min(yMax, curr.yOpt))})`}>
              <rect x={-44} y={-9} width={42} height={18} rx={4} fill={theme.mr} />
              <text
                x={-23}
                y={3.5}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {curr.yOpt.toFixed(1)}
              </text>
            </g>
          </>
        ) : null
      }
    >
      {/* Budget Set Shading */}
      {options.showShadedAreas && budgetAreaPts.length > 2 && (
        <path
          d={pointsToSvgPath(budgetAreaPts, toX, toY, true)}
          fill={theme.csFill}
        />
      )}

      {/* Contextual Lower & Higher Indifference Curves */}
      {icLowPts.length > 2 && (
        <path
          d={pointsToSvgPath(icLowPts, toX, toY, false)}
          fill="none"
          stroke={theme.mr}
          strokeOpacity={0.35}
          strokeWidth={1.6 * sw}
          strokeDasharray="4 3"
        />
      )}
      {icHighPts.length > 2 && (
        <path
          d={pointsToSvgPath(icHighPts, toX, toY, false)}
          fill="none"
          stroke={theme.mr}
          strokeOpacity={0.35}
          strokeWidth={1.6 * sw}
          strokeDasharray="4 3"
        />
      )}

      {/* Baseline Budget Line BL0 & E0 */}
      {changed && options.showBaseline && baseBudgetSeg && (
        <g opacity={0.75}>
          <line
            x1={toX(baseBudgetSeg[0].x)}
            y1={toY(baseBudgetSeg[0].y)}
            x2={toX(baseBudgetSeg[1].x)}
            y2={toY(baseBudgetSeg[1].y)}
            stroke={theme.mutedCurve}
            strokeWidth={1.7 * sw}
            strokeDasharray="6 4"
          />
          <circle
            cx={toX(base.xOpt)}
            cy={toY(base.yOpt)}
            r={4.2}
            fill={theme.bg}
            stroke={theme.eqRefDot}
            strokeWidth={1.8}
          />
          {options.showCurveLabels && (
            <text
              x={toX(base.xOpt) - 16}
              y={toY(base.yOpt) - 7}
              fill={theme.eqRefDot}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11"
              fontWeight="700"
            >
              E₀
            </text>
          )}
        </g>
      )}

      {/* Active Budget Line */}
      {budgetSeg && (
        <>
          <line
            x1={toX(budgetSeg[0].x)}
            y1={toY(budgetSeg[0].y)}
            x2={toX(budgetSeg[1].x)}
            y2={toY(budgetSeg[1].y)}
            stroke={theme.demand}
            strokeWidth={2.9 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(budgetSeg[1].x) - 24, PLOT_PADDING.left + PLOT_W - 28)}
              y={Math.max(toY(budgetSeg[1].y) - 10, PLOT_PADDING.top + 18)}
              fill={theme.demand}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12.5"
              fontWeight="700"
            >
              {changed ? 'BL₁' : 'BL'}
            </text>
          )}
        </>
      )}

      {/* Optimal Indifference Curve U* */}
      {icOptPts.length > 2 && (
        <>
          <path
            d={pointsToSvgPath(icOptPts, toX, toY, false)}
            fill="none"
            stroke={theme.mr}
            strokeWidth={2.8 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && icOptEnd && (
            <text
              x={Math.min(toX(icOptEnd.x) - 26, PLOT_PADDING.left + PLOT_W - 34)}
              y={Math.max(toY(icOptEnd.y) - 8, PLOT_PADDING.top + 18)}
              fill={theme.mr}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12"
              fontWeight="700"
            >
              {`U*=${curr.utility.toFixed(1)}`}
            </text>
          )}
        </>
      )}

      {/* Shift Arrow from E0 to E1 */}
      {changed && options.showShiftArrows && Math.hypot(curr.xOpt - base.xOpt, curr.yOpt - base.yOpt) > 5 && (
        <line
          x1={toX(base.xOpt)}
          y1={toY(base.yOpt)}
          x2={toX(curr.xOpt) - ((curr.xOpt - base.xOpt) / Math.hypot(curr.xOpt - base.xOpt, curr.yOpt - base.yOpt)) * 9}
          y2={toY(curr.yOpt) + ((curr.yOpt - base.yOpt) / Math.hypot(curr.xOpt - base.xOpt, curr.yOpt - base.yOpt)) * 9}
          stroke={theme.axisText}
          strokeWidth={1.7}
          markerEnd="url(#consumer-clip-arrow-shift)"
        />
      )}

      {/* Optimal Tangency Point E* */}
      {options.showEquilibriumGuides && (
        <>
          <line
            x1={toX(Math.min(xMax, curr.xOpt))}
            y1={toY(Math.min(yMax, curr.yOpt))}
            x2={toX(Math.min(xMax, curr.xOpt))}
            y2={toY(0)}
            stroke={theme.axis}
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
          <line
            x1={toX(0)}
            y1={toY(Math.min(yMax, curr.yOpt))}
            x2={toX(Math.min(xMax, curr.xOpt))}
            y2={toY(Math.min(yMax, curr.yOpt))}
            stroke={theme.axis}
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
        </>
      )}

      <circle
        cx={toX(Math.min(xMax, curr.xOpt))}
        cy={toY(Math.min(yMax, curr.yOpt))}
        r={5.8}
        fill={theme.eqDot}
        stroke={theme.bg}
        strokeWidth={2}
      />
      {options.showCurveLabels && (
        <text
          x={toX(Math.min(xMax, curr.xOpt)) + 10}
          y={toY(Math.min(yMax, curr.yOpt)) - 8}
          fill={theme.labelText}
          stroke={theme.bg}
          strokeWidth={3.5}
          paintOrder="stroke"
          fontSize="12"
          fontWeight="700"
        >
          {changed ? 'E₁ (MRS=Px/Py)' : 'E* (MRS=Px/Py)'}
        </text>
      )}
    </ChartFrame>
  );
};
