import React from 'react';
import type { ChartTheme, GraphOptions, Language, PpfParams } from '../../types/econ';
import { computePpf, DEFAULT_PPF, ppfYAtX } from '../../math/ppf';
import { shortTerm, term } from '../../i18n/translations';
import {
  ChartFrame,
  createScales,
  PLOT_H,
  PLOT_PADDING,
  pointsToSvgPath,
  type LegendItem,
} from './ChartFrame';

interface Props {
  params: PpfParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const PpfChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const curr = computePpf(params);
  const xMax = 160;
  const yMax = 160;
  const { toX, toY } = createScales(xMax, yMax);
  const sw = options.strokeScale;

  const samplePpf = (xm: number, ym: number, a: number) => {
    const pts: Array<{ x: number; y: number }> = [];
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * xm;
      pts.push({ x, y: ppfYAtX(x, xm, ym, a) });
    }
    return pts;
  };

  const currPts = samplePpf(curr.xMaxCap, curr.yMaxCap, curr.alpha);
  const basePts = samplePpf(DEFAULT_PPF.xMaxCap, DEFAULT_PPF.yMaxCap, DEFAULT_PPF.alpha);

  const frontierChanged =
    Math.abs(curr.xMaxCap - DEFAULT_PPF.xMaxCap) > 0.5 ||
    Math.abs(curr.yMaxCap - DEFAULT_PPF.yMaxCap) > 0.5 ||
    Math.abs(curr.alpha - DEFAULT_PPF.alpha) > 0.05;

  const feasibleAreaPts = [{ x: 0, y: 0 }, ...currPts, { x: curr.xMaxCap, y: 0 }];

  const pointColor =
    curr.status === 'efficient'
      ? theme.lras
      : curr.status === 'inefficient'
        ? theme.ceilingColor
        : theme.supply;

  const statusBadgeText =
    curr.status === 'efficient'
      ? shortTerm('efficientPoint', lang, false)
      : curr.status === 'inefficient'
        ? shortTerm('inefficientPoint', lang, false)
        : shortTerm('unattainablePoint', lang, false);

  // Reference textbook points (always clear visual anchors)
  const refIneff = { x: curr.xMaxCap * 0.35, y: curr.yMaxCap * 0.35 };
  const refUnatt = { x: Math.min(148, curr.xMaxCap * 0.92), y: Math.min(148, curr.yMaxCap * 0.92) };

  const legend: LegendItem[] = [
    { label: frontierChanged ? 'PPF₁' : 'PPF', color: theme.demand },
    ...(frontierChanged && options.showBaseline
      ? [{ label: 'PPF₀', color: theme.mutedCurve, dashed: true }]
      : []),
    { label: shortTerm('efficientPoint', lang, false), color: theme.lras },
    { label: shortTerm('unattainablePoint', lang, false), color: theme.supply },
  ];

  const chartTitle =
    lang === 'tr'
      ? `Üretim İmkanları Eğrisi (PPF / PPC)${bilingual ? ' / Production Possibilities Frontier' : ''}`
      : `Production Possibilities Frontier (PPF)${bilingual ? ' / Üretim İmkanları Eğrisi' : ''}`;

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="ppf-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 30, 60, 90, 120, 150],
        yTicks: [0, 30, 60, 90, 120, 150],
        xLabel: term('goodX', lang, bilingual),
        yLabel: term('goodY', lang, bilingual),
        title: chartTitle,
      }}
      overlays={
        options.showEquilibriumGuides ? (
          <>
            <g transform={`translate(${toX(curr.pointX)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
              <rect x={-22} y={2} width={44} height={17} rx={4} fill={pointColor} />
              <text
                x={0}
                y={14}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {curr.pointX.toFixed(0)}
              </text>
            </g>
            <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(curr.pointY)})`}>
              <rect x={-44} y={-9} width={42} height={18} rx={4} fill={pointColor} />
              <text
                x={-23}
                y={3.5}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {curr.pointY.toFixed(0)}
              </text>
            </g>
          </>
        ) : null
      }
    >
      {/* Shaded Feasible Production Region */}
      {options.showShadedAreas && (
        <path
          d={pointsToSvgPath(feasibleAreaPts, toX, toY, true)}
          fill={theme.csFill}
        />
      )}

      {/* Baseline PPF0 Ghost Curve */}
      {frontierChanged && options.showBaseline && (
        <>
          <path
            d={pointsToSvgPath(basePts, toX, toY, false)}
            fill="none"
            stroke={theme.mutedCurve}
            strokeWidth={1.8 * sw}
            strokeDasharray="6 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(DEFAULT_PPF.xMaxCap * 0.72)}
              y={toY(ppfYAtX(DEFAULT_PPF.xMaxCap * 0.72, DEFAULT_PPF.xMaxCap, DEFAULT_PPF.yMaxCap, DEFAULT_PPF.alpha)) + 15}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11.5"
              fontWeight="600"
            >
              PPF₀
            </text>
          )}
        </>
      )}

      {/* Active PPF Curve */}
      <path
        d={pointsToSvgPath(currPts, toX, toY, false)}
        fill="none"
        stroke={theme.demand}
        strokeWidth={3 * sw}
        strokeLinecap="round"
      />
      {options.showCurveLabels && (
        <text
          x={toX(curr.xMaxCap * 0.68) + 8}
          y={toY(ppfYAtX(curr.xMaxCap * 0.68, curr.xMaxCap, curr.yMaxCap, curr.alpha)) - 10}
          fill={theme.demand}
          stroke={theme.bg}
          strokeWidth={3.5}
          paintOrder="stroke"
          fontSize="13"
          fontWeight="700"
        >
          {frontierChanged ? 'PPF₁' : 'PPF'}
        </text>
      )}

      {/* Growth Shift Arrow */}
      {frontierChanged && options.showShiftArrows && (curr.xMaxCap > DEFAULT_PPF.xMaxCap + 5 || curr.yMaxCap > DEFAULT_PPF.yMaxCap + 5) && (
        <line
          x1={toX(DEFAULT_PPF.xMaxCap * 0.52)}
          y1={toY(ppfYAtX(DEFAULT_PPF.xMaxCap * 0.52, DEFAULT_PPF.xMaxCap, DEFAULT_PPF.yMaxCap, DEFAULT_PPF.alpha))}
          x2={toX(curr.xMaxCap * 0.52) - 4}
          y2={toY(ppfYAtX(curr.xMaxCap * 0.52, curr.xMaxCap, curr.yMaxCap, curr.alpha)) + 4}
          stroke={theme.demand}
          strokeWidth={2}
          markerEnd="url(#ppf-clip-arrow-shift)"
        />
      )}

      {/* Subtle reference labels for Inefficient & Unattainable zones */}
      {options.showCurveLabels && (
        <>
          <text
            x={toX(refIneff.x)}
            y={toY(refIneff.y)}
            textAnchor="middle"
            fill={theme.axisText}
            fontSize="10.5"
            fontWeight="600"
            opacity={0.7}
          >
            {lang === 'tr' ? 'Etkin Olmayan Bölge' : 'Inefficient Region'}
          </text>
          <text
            x={toX(refUnatt.x)}
            y={toY(refUnatt.y)}
            textAnchor="end"
            fill={theme.supply}
            fontSize="10.5"
            fontWeight="600"
            opacity={0.75}
          >
            {lang === 'tr' ? 'Ulaşılamaz Bölge' : 'Unattainable Region'}
          </text>
        </>
      )}

      {/* Interactive Test Point P(X,Y) */}
      {options.showEquilibriumGuides && (
        <>
          <line
            x1={toX(curr.pointX)}
            y1={toY(curr.pointY)}
            x2={toX(curr.pointX)}
            y2={toY(0)}
            stroke={pointColor}
            strokeWidth={1.3}
            strokeDasharray="4 3"
          />
          <line
            x1={toX(0)}
            y1={toY(curr.pointY)}
            x2={toX(curr.pointX)}
            y2={toY(curr.pointY)}
            stroke={pointColor}
            strokeWidth={1.3}
            strokeDasharray="4 3"
          />
        </>
      )}

      <circle
        cx={toX(curr.pointX)}
        cy={toY(curr.pointY)}
        r={6.2}
        fill={pointColor}
        stroke={theme.bg}
        strokeWidth={2.2}
      />

      {/* Status Pill next to Point P */}
      <g
        transform={`translate(${Math.min(toX(curr.pointX) + 12, PLOT_PADDING.left + 530)}, ${Math.max(
          toY(curr.pointY) - 24,
          PLOT_PADDING.top + 8
        )})`}
      >
        <rect
          x={0}
          y={0}
          width={142}
          height={24}
          rx={6}
          fill={theme.labelBg}
          stroke={pointColor}
          strokeWidth={1.3}
        />
        <text
          x={71}
          y={15.5}
          textAnchor="middle"
          fill={pointColor}
          fontSize="10.5"
          fontWeight="700"
        >
          {`P: ${statusBadgeText}`}
        </text>
      </g>
    </ChartFrame>
  );
};
