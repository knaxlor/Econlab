import React from 'react';
import type { ChartTheme, GraphOptions, Language, PhillipsParams } from '../../types/econ';
import { computePhillips, DEFAULT_PHILLIPS } from '../../math/phillips';
import { term } from '../../i18n/translations';
import {
  ChartFrame,
  clipLineToBox,
  createScales,
  PLOT_H,
  PLOT_PADDING,
  PLOT_W,
  type LegendItem,
} from './ChartFrame';

interface Props {
  params: PhillipsParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const PhillipsChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const base = computePhillips(DEFAULT_PHILLIPS);
  const curr = computePhillips(params);

  const xMax = 12;
  const yMax = 14;
  const { toX, toY } = createScales(xMax, yMax);
  const sw = options.strokeScale;

  const baseSrpcFn = (u: number) =>
    base.piE - base.slope * (u - base.un) + base.supplyShock;
  const currSrpcFn = (u: number) =>
    curr.piE - curr.slope * (u - curr.un) + curr.supplyShock;

  const srpcShifted =
    Math.abs(curr.piE - base.piE) > 0.1 ||
    Math.abs(curr.supplyShock - base.supplyShock) > 0.1 ||
    Math.abs(curr.slope - base.slope) > 0.05 ||
    Math.abs(curr.un - base.un) > 0.1;

  const baseSrpcSeg = clipLineToBox(baseSrpcFn, xMax, yMax);
  const currSrpcSeg = clipLineToBox(currSrpcFn, xMax, yMax);

  const legend: LegendItem[] = [
    { label: 'LRPC', color: theme.lras },
    { label: srpcShifted ? 'SRPC₁' : 'SRPC', color: theme.supply },
    ...(srpcShifted && options.showBaseline
      ? [{ label: 'SRPC₀', color: theme.mutedCurve, dashed: true }]
      : []),
  ];

  const chartTitle =
    lang === 'tr'
      ? `Phillips Eğrisi (SRPC & LRPC)${bilingual ? ' / Phillips Curve' : ''}`
      : `Phillips Curve (SRPC & LRPC)${bilingual ? ' / Phillips Eğrisi' : ''}`;

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="phillips-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 2, 4, 6, 8, 10, 12],
        yTicks: [0, 2, 4, 6, 8, 10, 12, 14],
        xFormat: (v) => `${v}%`,
        yFormat: (v) => `${v}%`,
        xLabel: `${term('unemploymentRate', lang, bilingual)} (u %)`,
        yLabel: `${term('inflationRate', lang, bilingual)} (π %)`,
        title: chartTitle,
      }}
      overlays={
        options.showEquilibriumGuides ? (
          <>
            <g transform={`translate(${toX(curr.u)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
              <rect x={-22} y={2} width={44} height={17} rx={4} fill={theme.supply} />
              <text
                x={0}
                y={14}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {curr.u.toFixed(1)}%
              </text>
            </g>
            <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(curr.piActual)})`}>
              <rect x={-45} y={-9} width={43} height={18} rx={4} fill={theme.eqDot} />
              <text
                x={-23.5}
                y={3.5}
                textAnchor="middle"
                fill={theme.bg}
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {curr.piActual.toFixed(1)}%
              </text>
            </g>
          </>
        ) : null
      }
    >
      {/* Shaded Unemployment Gap Band */}
      {options.showShadedAreas && Math.abs(curr.unemploymentGap) > 0.25 && (
        <rect
          x={toX(Math.min(curr.u, curr.un))}
          y={PLOT_PADDING.top}
          width={Math.abs(toX(curr.u) - toX(curr.un))}
          height={PLOT_H}
          fill={curr.unemploymentGap < 0 ? theme.inflationFill : theme.recessionFill}
        />
      )}

      {/* LRPC Vertical Line */}
      <line
        x1={toX(curr.un)}
        y1={PLOT_PADDING.top}
        x2={toX(curr.un)}
        y2={PLOT_PADDING.top + PLOT_H}
        stroke={theme.lras}
        strokeWidth={2.8 * sw}
      />
      {options.showCurveLabels && (
        <g transform={`translate(${toX(curr.un)}, ${PLOT_PADDING.top + 16})`}>
          <rect
            x={-34}
            y={-11}
            width={68}
            height={20}
            rx={4}
            fill={theme.labelBg}
            stroke={theme.lras}
            strokeWidth={1.2}
          />
          <text
            x={0}
            y={2.5}
            textAnchor="middle"
            fill={theme.lras}
            fontSize="10.5"
            fontWeight="700"
          >
            {`LRPC (${curr.un.toFixed(1)}%)`}
          </text>
        </g>
      )}

      {/* Baseline SRPC0 Ghost Curve */}
      {srpcShifted && options.showBaseline && baseSrpcSeg && (
        <>
          <line
            x1={toX(baseSrpcSeg[0].x)}
            y1={toY(baseSrpcSeg[0].y)}
            x2={toX(baseSrpcSeg[1].x)}
            y2={toY(baseSrpcSeg[1].y)}
            stroke={theme.mutedCurve}
            strokeWidth={1.7 * sw}
            strokeDasharray="6 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(baseSrpcSeg[1].x) - 36}
              y={toY(baseSrpcSeg[1].y) - 8}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11"
              fontWeight="600"
            >
              SRPC₀
            </text>
          )}
        </>
      )}

      {/* Active SRPC Curve */}
      {currSrpcSeg && (
        <>
          <line
            x1={toX(currSrpcSeg[0].x)}
            y1={toY(currSrpcSeg[0].y)}
            x2={toX(currSrpcSeg[1].x)}
            y2={toY(currSrpcSeg[1].y)}
            stroke={theme.supply}
            strokeWidth={2.9 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(currSrpcSeg[1].x) - 42, PLOT_PADDING.left + PLOT_W - 46)}
              y={Math.max(toY(currSrpcSeg[1].y) - 10, PLOT_PADDING.top + 20)}
              fill={theme.supply}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12.5"
              fontWeight="700"
            >
              {srpcShifted ? 'SRPC₁' : 'SRPC'}
            </text>
          )}
        </>
      )}

      {/* Shift Arrow when SRPC shifts vertically */}
      {srpcShifted && options.showShiftArrows && Math.abs(currSrpcFn(curr.un) - baseSrpcFn(curr.un)) >= 1.2 && (
        <line
          x1={toX(Math.min(9.5, curr.un + 2))}
          y1={toY(Math.max(0.5, Math.min(13, baseSrpcFn(Math.min(9.5, curr.un + 2)))))}
          x2={toX(Math.min(9.5, curr.un + 2))}
          y2={
            toY(Math.max(0.5, Math.min(13, currSrpcFn(Math.min(9.5, curr.un + 2))))) +
            (currSrpcFn(curr.un) > baseSrpcFn(curr.un) ? 6 : -6)
          }
          stroke={theme.supply}
          strokeWidth={1.9}
          markerEnd="url(#phillips-clip-arrow-shift)"
        />
      )}

      {/* Baseline E0 */}
      {(srpcShifted || Math.abs(curr.u - base.u) > 0.2) && options.showBaseline && (
        <g opacity={0.75}>
          <circle
            cx={toX(base.u)}
            cy={toY(base.piActual)}
            r={4.2}
            fill={theme.bg}
            stroke={theme.eqRefDot}
            strokeWidth={1.8}
          />
          {options.showCurveLabels && (
            <text
              x={toX(base.u) - 16}
              y={toY(base.piActual) - 7}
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

      {/* Current Point E1 */}
      {options.showEquilibriumGuides && (
        <>
          <line
            x1={toX(curr.u)}
            y1={toY(curr.piActual)}
            x2={toX(curr.u)}
            y2={toY(0)}
            stroke={theme.axis}
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
          <line
            x1={toX(0)}
            y1={toY(curr.piActual)}
            x2={toX(curr.u)}
            y2={toY(curr.piActual)}
            stroke={theme.axis}
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
        </>
      )}

      <circle
        cx={toX(curr.u)}
        cy={toY(curr.piActual)}
        r={5.8}
        fill={theme.eqDot}
        stroke={theme.bg}
        strokeWidth={2}
      />
      {options.showCurveLabels && (
        <text
          x={toX(curr.u) + 9}
          y={toY(curr.piActual) - 9}
          fill={theme.labelText}
          stroke={theme.bg}
          strokeWidth={3.5}
          paintOrder="stroke"
          fontSize="12"
          fontWeight="700"
        >
          {srpcShifted || Math.abs(curr.u - base.u) > 0.2 ? 'E₁' : 'E*'}
        </text>
      )}
    </ChartFrame>
  );
};
