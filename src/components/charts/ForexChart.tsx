import React from 'react';
import type { ChartTheme, ForexParams, GraphOptions, Language } from '../../types/econ';
import { computeForex, DEFAULT_FOREX, FOREX_CONSTANTS } from '../../math/forex';
import { shortTerm, term } from '../../i18n/translations';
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
  params: ForexParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const ForexChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const { a0, b0, c0, d0 } = FOREX_CONSTANTS;
  const base = computeForex(DEFAULT_FOREX);
  const curr = computeForex(params);

  const xMax = 120;
  const yMax = 60;
  const { toX, toY } = createScales(xMax, yMax);
  const sw = options.strokeScale;

  const baseDFn = (q: number) => a0 - b0 * q;
  const baseSFn = (q: number) => c0 + d0 * q;
  const currDFn = (q: number) => curr.aCurr - b0 * q;
  const currSFn = (q: number) => curr.cCurr + d0 * q;

  const dChanged = Math.abs(curr.dShiftQ) > 0.3;
  const sChanged = Math.abs(curr.sShiftQ) > 0.3;

  const baseDSeg = clipLineToBox(baseDFn, xMax, yMax);
  const baseSSeg = clipLineToBox(baseSFn, xMax, yMax);
  const currDSeg = clipLineToBox(currDFn, xMax, yMax);
  const currSSeg = clipLineToBox(currSFn, xMax, yMax);

  const dirColor =
    curr.direction === 'appreciation'
      ? theme.lras
      : curr.direction === 'depreciation'
        ? theme.supply
        : theme.axisText;

  const dirBadge =
    curr.direction === 'appreciation'
      ? `${shortTerm('appreciation', lang, false)} (${curr.pctChange.toFixed(1)}%)`
      : curr.direction === 'depreciation'
        ? `${shortTerm('depreciation', lang, false)} (+${curr.pctChange.toFixed(1)}%)`
        : shortTerm('stableFx', lang, false);

  const legend: LegendItem[] = [
    { label: dChanged ? 'D_FX₁' : 'D_FX', color: theme.demand },
    { label: sChanged ? 'S_FX₁' : 'S_FX', color: theme.supply },
    ...((dChanged || sChanged) && options.showBaseline
      ? [{ label: 'D₀ / S₀', color: theme.mutedCurve, dashed: true }]
      : []),
  ];

  const chartTitle =
    lang === 'tr'
      ? `Döviz Kuru Piyasası (TL / USD)${bilingual ? ' / Foreign Exchange Market' : ''}`
      : `Foreign Exchange Market (TRY / USD)${bilingual ? ' / Döviz Kuru Piyasası' : ''}`;

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="fx-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 20, 40, 60, 80, 100, 120],
        yTicks: [0, 10, 20, 30, 40, 50, 60],
        xLabel: term('fxQuantity', lang, bilingual),
        yLabel: term('exchangeRate', lang, bilingual),
        title: chartTitle,
      }}
      overlays={
        options.showEquilibriumGuides ? (
          <>
            <g transform={`translate(${toX(curr.qEq)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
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
                {curr.qEq.toFixed(1)}
              </text>
            </g>
            <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(curr.eEq)})`}>
              <rect x={-44} y={-9} width={42} height={18} rx={4} fill={dirColor} />
              <text
                x={-23}
                y={3.5}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {curr.eEq.toFixed(1)}
              </text>
            </g>
          </>
        ) : null
      }
    >
      {/* Shaded Exchange Rate Movement Band */}
      {options.showShadedAreas && curr.direction !== 'stable' && (
        <rect
          x={PLOT_PADDING.left}
          y={toY(Math.max(curr.eBase, curr.eEq))}
          width={Math.max(0, toX(curr.qEq) - PLOT_PADDING.left)}
          height={Math.abs(toY(curr.eBase) - toY(curr.eEq))}
          fill={curr.direction === 'appreciation' ? theme.psFill : theme.dwlFill}
        />
      )}

      {/* Baseline Ghost Curves */}
      {options.showBaseline && dChanged && baseDSeg && (
        <>
          <line
            x1={toX(baseDSeg[0].x)}
            y1={toY(baseDSeg[0].y)}
            x2={toX(baseDSeg[1].x)}
            y2={toY(baseDSeg[1].y)}
            stroke={theme.mutedCurve}
            strokeWidth={1.6 * sw}
            strokeDasharray="6 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(baseDSeg[1].x) - 24}
              y={toY(baseDSeg[1].y) - 8}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11"
              fontWeight="600"
            >
              D₀
            </text>
          )}
        </>
      )}
      {options.showBaseline && sChanged && baseSSeg && (
        <>
          <line
            x1={toX(baseSSeg[0].x)}
            y1={toY(baseSSeg[0].y)}
            x2={toX(baseSSeg[1].x)}
            y2={toY(baseSSeg[1].y)}
            stroke={theme.mutedCurve}
            strokeWidth={1.6 * sw}
            strokeDasharray="6 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(baseSSeg[1].x) - 24}
              y={toY(baseSSeg[1].y) + 16}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11"
              fontWeight="600"
            >
              S₀
            </text>
          )}
        </>
      )}

      {/* Baseline Equilibrium E0 */}
      {options.showBaseline && (dChanged || sChanged) && (
        <g opacity={0.75}>
          <line
            x1={toX(0)}
            y1={toY(base.eEq)}
            x2={toX(base.qEq)}
            y2={toY(base.eEq)}
            stroke={theme.mutedCurve}
            strokeWidth={1.1}
            strokeDasharray="3 3"
          />
          <circle
            cx={toX(base.qEq)}
            cy={toY(base.eEq)}
            r={4.2}
            fill={theme.bg}
            stroke={theme.eqRefDot}
            strokeWidth={1.8}
          />
          {options.showCurveLabels && (
            <text
              x={toX(base.qEq) - 16}
              y={toY(base.eEq) - 7}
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

      {/* Active D_FX */}
      {currDSeg && (
        <>
          <line
            x1={toX(currDSeg[0].x)}
            y1={toY(currDSeg[0].y)}
            x2={toX(currDSeg[1].x)}
            y2={toY(currDSeg[1].y)}
            stroke={theme.demand}
            strokeWidth={2.9 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(currDSeg[1].x) - 34, PLOT_PADDING.left + PLOT_W - 40)}
              y={Math.max(toY(currDSeg[1].y) - 10, PLOT_PADDING.top + 18)}
              fill={theme.demand}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12.5"
              fontWeight="700"
            >
              {dChanged ? 'D_FX₁' : 'D_FX'}
            </text>
          )}
          {options.showShiftArrows && Math.abs(curr.dShiftQ) >= 4 && (
            <line
              x1={toX((a0 - 44) / b0)}
              y1={toY(44)}
              x2={toX((curr.aCurr - 44) / b0) + (curr.dShiftQ > 0 ? -6 : 6)}
              y2={toY(44)}
              stroke={theme.demand}
              strokeWidth={1.8}
              markerEnd="url(#fx-clip-arrow-shift)"
            />
          )}
        </>
      )}

      {/* Active S_FX */}
      {currSSeg && (
        <>
          <line
            x1={toX(currSSeg[0].x)}
            y1={toY(currSSeg[0].y)}
            x2={toX(currSSeg[1].x)}
            y2={toY(currSSeg[1].y)}
            stroke={theme.supply}
            strokeWidth={2.9 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(currSSeg[1].x) - 36, PLOT_PADDING.left + PLOT_W - 42)}
              y={Math.max(toY(currSSeg[1].y) + 18, PLOT_PADDING.top + 22)}
              fill={theme.supply}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12.5"
              fontWeight="700"
            >
              {sChanged ? 'S_FX₁' : 'S_FX'}
            </text>
          )}
          {options.showShiftArrows && Math.abs(curr.sShiftQ) >= 4 && (
            <line
              x1={toX((44 - c0) / d0)}
              y1={toY(44)}
              x2={toX((44 - curr.cCurr) / d0) + (curr.sShiftQ > 0 ? -6 : 6)}
              y2={toY(44)}
              stroke={theme.supply}
              strokeWidth={1.8}
              markerEnd="url(#fx-clip-arrow-shift)"
            />
          )}
        </>
      )}

      {/* Equilibrium Guides & Marker E1 */}
      {options.showEquilibriumGuides && (
        <>
          <line
            x1={toX(curr.qEq)}
            y1={toY(curr.eEq)}
            x2={toX(curr.qEq)}
            y2={toY(0)}
            stroke={theme.axis}
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
          <line
            x1={toX(0)}
            y1={toY(curr.eEq)}
            x2={toX(curr.qEq)}
            y2={toY(curr.eEq)}
            stroke={theme.axis}
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
        </>
      )}

      <circle
        cx={toX(curr.qEq)}
        cy={toY(curr.eEq)}
        r={5.8}
        fill={theme.eqDot}
        stroke={theme.bg}
        strokeWidth={2}
      />
      {options.showCurveLabels && (
        <text
          x={toX(curr.qEq) + 9}
          y={toY(curr.eEq) - 9}
          fill={theme.labelText}
          stroke={theme.bg}
          strokeWidth={3.5}
          paintOrder="stroke"
          fontSize="12"
          fontWeight="700"
        >
          {dChanged || sChanged ? 'E₁' : 'E*'}
        </text>
      )}

      {/* Appreciation / Depreciation Direction Pill on top-right */}
      {curr.direction !== 'stable' && (
        <g transform={`translate(${PLOT_PADDING.left + PLOT_W - 224}, ${PLOT_PADDING.top + 8})`}>
          <rect
            x={0}
            y={0}
            width={216}
            height={28}
            rx={7}
            fill={theme.labelBg}
            stroke={dirColor}
            strokeWidth={1.4}
          />
          <text
            x={108}
            y={18}
            textAnchor="middle"
            fill={dirColor}
            fontSize="11"
            fontWeight="700"
          >
            {dirBadge}
          </text>
        </g>
      )}
    </ChartFrame>
  );
};
