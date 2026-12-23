import React from 'react';
import type { AdAsParams, ChartTheme, GraphOptions, Language } from '../../types/econ';
import {
  AD_AS_CONSTANTS,
  computeAdAs,
  DEFAULT_AD_AS,
} from '../../math/adAs';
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
  params: AdAsParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const AdAsChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const { adInterceptBase, adSlope, srasInterceptBase } = AD_AS_CONSTANTS;
  const base = computeAdAs(DEFAULT_AD_AS);
  const curr = computeAdAs(params);
  const sw = options.strokeScale;

  const xMax = 200;
  const yMax = 200;
  const { toX, toY } = createScales(xMax, yMax);

  const baseAdFn = (y: number) => adInterceptBase - adSlope * y;
  const baseSrasFn = (y: number) => srasInterceptBase + DEFAULT_AD_AS.srasSlope * y;
  const currAdFn = (y: number) => curr.adIntercept - adSlope * y;
  const currSrasFn = (y: number) => curr.srasIntercept + params.srasSlope * y;

  const adChanged = Math.abs(params.adShock) > 0.2;
  const srasChanged =
    Math.abs(params.srasShock) > 0.2 ||
    Math.abs(params.srasSlope - DEFAULT_AD_AS.srasSlope) > 0.01;
  const lrasChanged = Math.abs(params.Yp - DEFAULT_AD_AS.Yp) > 0.2;

  const baseAdSeg = clipLineToBox(baseAdFn, xMax, yMax);
  const baseSrasSeg = clipLineToBox(baseSrasFn, xMax, yMax);
  const currAdSeg = clipLineToBox(currAdFn, xMax, yMax);
  const currSrasSeg = clipLineToBox(currSrasFn, xMax, yMax);

  const isInflationary = curr.gapStatus === 'inflationary';
  const isRecessionary = curr.gapStatus === 'recessionary';
  const gapLeft = Math.min(curr.Y, curr.Yp);
  const gapRight = Math.max(curr.Y, curr.Yp);

  const legend: LegendItem[] = [
    { label: 'LRAS', color: theme.lras },
    { label: srasChanged ? 'SRAS₁' : 'SRAS', color: theme.supply },
    { label: adChanged ? 'AD₁' : 'AD', color: theme.demand },
    ...(isInflationary
      ? [{ label: shortTerm('inflationaryGap', lang, false), color: theme.inflationFill, swatch: true }]
      : []),
    ...(isRecessionary
      ? [{ label: shortTerm('recessionaryGap', lang, false), color: theme.recessionFill, swatch: true }]
      : []),
  ];

  const xAxisLabel = `${term('outputY', lang, bilingual)} (Y)`;
  const yAxisLabel = `${term('priceLevel', lang, bilingual)} (P)`;
  const chartTitle =
    lang === 'tr'
      ? `Toplam Talep & Toplam Arz (AD-AS)${bilingual ? ' / Aggregate Demand & Supply' : ''}`
      : `Aggregate Demand & Supply (AD-AS)${bilingual ? ' / Toplam Talep & Arz' : ''}`;

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="adas-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 40, 80, 120, 160, 200],
        yTicks: [0, 40, 80, 120, 160, 200],
        xLabel: xAxisLabel,
        yLabel: yAxisLabel,
        title: chartTitle,
      }}
      overlays={
        options.showEquilibriumGuides ? (
        <>
          {/* Y* pill */}
          <g transform={`translate(${toX(curr.Y)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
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
              {curr.Y.toFixed(1)}
            </text>
          </g>

          {/* Yp pill if distinct from Y* */}
          {Math.abs(toX(curr.Yp) - toX(curr.Y)) > 48 && (
            <g transform={`translate(${toX(curr.Yp)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
              <rect x={-23} y={2} width={46} height={17} rx={4} fill={theme.lras} />
              <text
                x={0}
                y={14}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                Yp={curr.Yp.toFixed(0)}
              </text>
            </g>
          )}

          {/* P* pill */}
          <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(curr.P)})`}>
            <rect x={-44} y={-9} width={42} height={18} rx={4} fill={theme.eqDot} />
            <text
              x={-23}
              y={3.5}
              textAnchor="middle"
              fill={theme.bg}
              fontSize="10"
              fontWeight="600"
              fontFamily="'JetBrains Mono', monospace"
            >
              {curr.P.toFixed(1)}
            </text>
          </g>
        </>
        ) : null
      }
    >
      {/* Output Gap Shaded Band (background only; banner rendered on top below) */}
      {options.showShadedAreas && (isInflationary || isRecessionary) && (
        <rect
          x={toX(gapLeft)}
          y={PLOT_PADDING.top}
          width={Math.max(2, toX(gapRight) - toX(gapLeft))}
          height={PLOT_H}
          fill={isInflationary ? theme.inflationFill : theme.recessionFill}
        />
      )}

      {/* Baseline Dashed Curves */}
      {options.showBaseline && adChanged && baseAdSeg && (
        <>
          <line
            x1={toX(baseAdSeg[0].x)}
            y1={toY(baseAdSeg[0].y)}
            x2={toX(baseAdSeg[1].x)}
            y2={toY(baseAdSeg[1].y)}
            stroke={theme.mutedCurve}
            strokeWidth={1.6 * sw}
            strokeDasharray="6 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(baseAdSeg[1].x) - 24}
              y={toY(baseAdSeg[1].y) - 8}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11"
              fontWeight="600"
            >
              AD₀
            </text>
          )}
        </>
      )}
      {options.showBaseline && srasChanged && baseSrasSeg && (
        <>
          <line
            x1={toX(baseSrasSeg[0].x)}
            y1={toY(baseSrasSeg[0].y)}
            x2={toX(baseSrasSeg[1].x)}
            y2={toY(baseSrasSeg[1].y)}
            stroke={theme.mutedCurve}
            strokeWidth={1.6 * sw}
            strokeDasharray="6 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(baseSrasSeg[1].x) - 38}
              y={toY(baseSrasSeg[1].y) + 16}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11"
              fontWeight="600"
            >
              SRAS₀
            </text>
          )}
        </>
      )}

      {/* LRAS Vertical Line */}
      <line
        x1={toX(curr.Yp)}
        y1={PLOT_PADDING.top}
        x2={toX(curr.Yp)}
        y2={PLOT_PADDING.top + PLOT_H}
        stroke={theme.lras}
        strokeWidth={2.8 * sw}
      />
      {options.showCurveLabels && (
        <>
          <rect
            x={toX(curr.Yp) - 24}
            y={PLOT_PADDING.top + 6}
            width={48}
            height={20}
            rx={4}
            fill={theme.labelBg}
            stroke={theme.lras}
            strokeWidth={1.2}
          />
          <text
            x={toX(curr.Yp)}
            y={PLOT_PADDING.top + 19.5}
            textAnchor="middle"
            fill={theme.lras}
            fontSize="11.5"
            fontWeight="700"
          >
            LRAS
          </text>
        </>
      )}

      {/* Baseline E0 */}
      {options.showBaseline && (adChanged || srasChanged || lrasChanged) && (
        <g opacity={0.75}>
          <circle
            cx={toX(base.Y)}
            cy={toY(base.P)}
            r={4.2}
            fill={theme.bg}
            stroke={theme.eqRefDot}
            strokeWidth={1.8}
          />
          <text
            x={toX(base.Y) - 16}
            y={toY(base.P) - 8}
            fill={theme.eqRefDot}
            fontSize="11"
            fontWeight="700"
          >
            E₀
          </text>
        </g>
      )}

      {/* Active AD Curve */}
      {currAdSeg && (
        <>
          <line
            x1={toX(currAdSeg[0].x)}
            y1={toY(currAdSeg[0].y)}
            x2={toX(currAdSeg[1].x)}
            y2={toY(currAdSeg[1].y)}
            stroke={theme.demand}
            strokeWidth={2.9 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(currAdSeg[1].x) - 26, PLOT_PADDING.left + PLOT_W - 30)}
              y={Math.max(toY(currAdSeg[1].y) - 10, PLOT_PADDING.top + 18)}
              fill={theme.demand}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="13"
              fontWeight="700"
            >
              {adChanged ? 'AD₁' : 'AD'}
            </text>
          )}
          {options.showShiftArrows && Math.abs(params.adShock) >= 10 && (() => {
            const pGuide = 148;
            const yOld = (adInterceptBase - pGuide) / adSlope;
            const yNew = (curr.adIntercept - pGuide) / adSlope;
            if (yOld > 10 && yNew > 10 && yOld < xMax - 10 && yNew < xMax - 10) {
              return (
                <line
                  x1={toX(yOld)}
                  y1={toY(pGuide)}
                  x2={toX(yNew) + (yNew > yOld ? -6 : 6)}
                  y2={toY(pGuide)}
                  stroke={theme.demand}
                  strokeWidth={1.8}
                  markerEnd="url(#adas-clip-arrow-shift)"
                />
              );
            }
            return null;
          })()}
        </>
      )}

      {/* Active SRAS Curve */}
      {currSrasSeg && (
        <>
          <line
            x1={toX(currSrasSeg[0].x)}
            y1={toY(currSrasSeg[0].y)}
            x2={toX(currSrasSeg[1].x)}
            y2={toY(currSrasSeg[1].y)}
            stroke={theme.supply}
            strokeWidth={2.9 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(currSrasSeg[1].x) - 44, PLOT_PADDING.left + PLOT_W - 48)}
              y={Math.max(toY(currSrasSeg[1].y) - 8, PLOT_PADDING.top + 20)}
              fill={theme.supply}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="13"
              fontWeight="700"
            >
              {srasChanged ? 'SRAS₁' : 'SRAS'}
            </text>
          )}
          {options.showShiftArrows && Math.abs(params.srasShock) >= 10 && (() => {
            const yGuide = 145;
            const pOld = baseSrasFn(yGuide);
            const pNew = currSrasFn(yGuide);
            if (pOld > 15 && pNew > 15 && pOld < yMax - 15 && pNew < yMax - 15) {
              return (
                <line
                  x1={toX(yGuide)}
                  y1={toY(pOld)}
                  x2={toX(yGuide)}
                  y2={toY(pNew) + (pNew > pOld ? 6 : -6)}
                  stroke={theme.supply}
                  strokeWidth={1.8}
                  markerEnd="url(#adas-clip-arrow-shift)"
                />
              );
            }
            return null;
          })()}
        </>
      )}

      {/* Current Equilibrium E1 */}
      <g>
        {options.showEquilibriumGuides && (
          <>
            <line
              x1={toX(curr.Y)}
              y1={toY(curr.P)}
              x2={toX(curr.Y)}
              y2={toY(0)}
              stroke={theme.axis}
              strokeWidth={1.4}
              strokeDasharray="4 3"
            />
            <line
              x1={toX(0)}
              y1={toY(curr.P)}
              x2={toX(curr.Y)}
              y2={toY(curr.P)}
              stroke={theme.axis}
              strokeWidth={1.4}
              strokeDasharray="4 3"
            />
          </>
        )}
        <circle
          cx={toX(curr.Y)}
          cy={toY(curr.P)}
          r={5.8}
          fill={theme.eqDot}
          stroke={theme.bg}
          strokeWidth={2}
        />
        <text
          x={toX(curr.Y) + 9}
          y={toY(curr.P) - 9}
          fill={theme.labelText}
          stroke={theme.bg}
          strokeWidth={3.5}
          paintOrder="stroke"
          fontSize="12"
          fontWeight="700"
        >
          {adChanged || srasChanged ? 'E₁' : 'E*'}
        </text>
      </g>

      {/* Gap Banner Box rendered cleanly on top of all lines */}
      {options.showShadedAreas && (isInflationary || isRecessionary) && (
        <g
          transform={`translate(${Math.min(
            Math.max(toX((gapLeft + gapRight) / 2), PLOT_PADDING.left + 84),
            PLOT_PADDING.left + PLOT_W - 84
          )}, ${PLOT_PADDING.top + PLOT_H - 46})`}
        >
          <rect
            x={-78}
            y={0}
            width={156}
            height={34}
            rx={6}
            fill={theme.labelBg}
            stroke={isInflationary ? theme.dwlStroke : theme.demand}
            strokeWidth={1.3}
          />
          <text
            x={0}
            y={14}
            textAnchor="middle"
            fill={isInflationary ? theme.dwlStroke : theme.demand}
            fontSize="10.5"
            fontWeight="700"
          >
            {isInflationary
              ? shortTerm('inflationaryGap', lang, false)
              : shortTerm('recessionaryGap', lang, false)}
          </text>
          <text
            x={0}
            y={28}
            textAnchor="middle"
            fill={theme.axisText}
            fontSize="10"
            fontFamily="'JetBrains Mono', monospace"
            fontWeight="600"
          >
            {`Y − Yp = ${curr.gap > 0 ? '+' : ''}${curr.gap.toFixed(1)}`}
          </text>
        </g>
      )}
    </ChartFrame>
  );
};
