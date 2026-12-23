import React from 'react';
import type { ChartTheme, GraphOptions, IsLmParams, Language } from '../../types/econ';
import {
  computeIsLm,
  DEFAULT_IS_LM,
  IS_LM_CONSTANTS,
} from '../../math/isLm';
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
  params: IsLmParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const IsLmChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const { bI, km, hm } = IS_LM_CONSTANTS;
  const base = computeIsLm(DEFAULT_IS_LM);
  const curr = computeIsLm(params);
  const sw = options.strokeScale;

  const xMax = 1400;
  const yMax = 14;
  const { toX, toY } = createScales(xMax, yMax);

  const baseIsFn = (y: number) => (base.A - (1 - DEFAULT_IS_LM.mpc) * y) / bI;
  const baseLmFn = (y: number) => (km * y - DEFAULT_IS_LM.MP) / hm;
  const currIsFn = (y: number) => (curr.A - (1 - params.mpc) * y) / bI;
  const currLmFn = (y: number) => (km * y - params.MP) / hm;

  const isChanged =
    Math.abs(params.G - DEFAULT_IS_LM.G) > 0.1 ||
    Math.abs(params.T - DEFAULT_IS_LM.T) > 0.1 ||
    Math.abs(params.mpc - DEFAULT_IS_LM.mpc) > 0.005;
  const lmChanged = Math.abs(params.MP - DEFAULT_IS_LM.MP) > 0.1;

  const baseIsSeg = clipLineToBox(baseIsFn, xMax, yMax);
  const baseLmSeg = clipLineToBox(baseLmFn, xMax, yMax);
  const currIsSeg = clipLineToBox(currIsFn, xMax, yMax);
  const currLmSeg = clipLineToBox(currLmFn, xMax, yMax);

  const hasCrowdingOut = curr.crowdingOutY > 3;
  const clampedNoCrowdY = Math.min(xMax - 10, curr.YNoCrowdingOut);

  const legend: LegendItem[] = [
    { label: isChanged ? 'IS₁' : 'IS', color: theme.is },
    { label: lmChanged ? 'LM₁' : 'LM', color: theme.lm },
    ...(isChanged || lmChanged
      ? [{ label: lang === 'tr' ? 'Başlangıç (IS₀/LM₀)' : 'Baseline (IS₀/LM₀)', color: theme.mutedCurve, dashed: true }]
      : []),
    ...(hasCrowdingOut
      ? [{ label: shortTerm('crowdingOut', lang, false), color: theme.crowdFill, swatch: true }]
      : []),
  ];

  const xAxisLabel = `${term('outputY', lang, bilingual)} (Y)`;
  const yAxisLabel = `${term('interestRate', lang, bilingual)} (r %)`;
  const chartTitle =
    lang === 'tr'
      ? `IS-LM Makroekonomik Denge${bilingual ? ' / IS-LM Macroeconomic Equilibrium' : ''}`
      : `IS-LM Macroeconomic Equilibrium${bilingual ? ' / IS-LM Makroekonomik Denge' : ''}`;

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="islm-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 200, 400, 600, 800, 1000, 1200, 1400],
        yTicks: [0, 2, 4, 6, 8, 10, 12, 14],
        xLabel: xAxisLabel,
        yLabel: yAxisLabel,
        yFormat: (v) => `${v}%`,
        title: chartTitle,
      }}
      overlays={
        options.showEquilibriumGuides ? (
          <>
          {/* Current Y1 pill */}
          <g transform={`translate(${toX(Math.min(xMax, curr.Y))}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
            <rect x={-24} y={2} width={48} height={17} rx={4} fill={theme.is} />
            <text
              x={0}
              y={14}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="10"
              fontWeight="600"
              fontFamily="'JetBrains Mono', monospace"
            >
              {curr.Y.toFixed(0)}
            </text>
          </g>

          {/* Current r1 pill */}
          <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(Math.min(yMax, curr.r))})`}>
            <rect x={-45} y={-9} width={43} height={18} rx={4} fill={theme.lm} />
            <text
              x={-23.5}
              y={3.5}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="10"
              fontWeight="600"
              fontFamily="'JetBrains Mono', monospace"
            >
              {curr.r.toFixed(1)}%
            </text>
          </g>
        </>
        ) : null
      }
    >
      {/* Crowding Out Shaded Band (callout rendered on top below) */}
      {hasCrowdingOut && options.showShadedAreas && (
        <g>
          <rect
            x={toX(curr.Y)}
            y={toY(curr.r)}
            width={Math.max(0, toX(clampedNoCrowdY) - toX(curr.Y))}
            height={toY(0) - toY(curr.r)}
            fill={theme.crowdFill}
          />
          {/* Horizontal guide at r0 out to new IS */}
          <line
            x1={toX(base.Y)}
            y1={toY(base.r)}
            x2={toX(clampedNoCrowdY)}
            y2={toY(base.r)}
            stroke={theme.crowdStroke}
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <line
            x1={toX(clampedNoCrowdY)}
            y1={toY(base.r)}
            x2={toX(clampedNoCrowdY)}
            y2={toY(0)}
            stroke={theme.crowdStroke}
            strokeWidth={1.3}
            strokeDasharray="4 3"
          />
          <circle
            cx={toX(clampedNoCrowdY)}
            cy={toY(base.r)}
            r={4}
            fill={theme.bg}
            stroke={theme.crowdStroke}
            strokeWidth={2}
          />
        </g>
      )}

      {/* Baseline Dashed IS0 & LM0 */}
      {options.showBaseline && isChanged && baseIsSeg && (
        <>
          <line
            x1={toX(baseIsSeg[0].x)}
            y1={toY(baseIsSeg[0].y)}
            x2={toX(baseIsSeg[1].x)}
            y2={toY(baseIsSeg[1].y)}
            stroke={theme.mutedCurve}
            strokeWidth={1.7 * sw}
            strokeDasharray="6 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(baseIsSeg[1].x) - 18}
              y={toY(baseIsSeg[1].y) - 8}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11.5"
              fontWeight="600"
            >
              IS₀
            </text>
          )}
        </>
      )}
      {options.showBaseline && lmChanged && baseLmSeg && (
        <>
          <line
            x1={toX(baseLmSeg[0].x)}
            y1={toY(baseLmSeg[0].y)}
            x2={toX(baseLmSeg[1].x)}
            y2={toY(baseLmSeg[1].y)}
            stroke={theme.mutedCurve}
            strokeWidth={1.7 * sw}
            strokeDasharray="6 4"
          />
          {options.showCurveLabels && (
            <text
              x={toX(baseLmSeg[1].x) - 24}
              y={toY(baseLmSeg[1].y) + 16}
              fill={theme.mutedCurve}
              stroke={theme.bg}
              strokeWidth={3}
              paintOrder="stroke"
              fontSize="11.5"
              fontWeight="600"
            >
              LM₀
            </text>
          )}
        </>
      )}

      {/* Baseline Equilibrium E0 */}
      {options.showBaseline && (isChanged || lmChanged) && (
        <g opacity={0.75}>
          <line
            x1={toX(base.Y)}
            y1={toY(base.r)}
            x2={toX(base.Y)}
            y2={toY(0)}
            stroke={theme.mutedCurve}
            strokeWidth={1.2}
            strokeDasharray="3 3"
          />
          <line
            x1={toX(0)}
            y1={toY(base.r)}
            x2={toX(base.Y)}
            y2={toY(base.r)}
            stroke={theme.mutedCurve}
            strokeWidth={1.2}
            strokeDasharray="3 3"
          />
          <circle
            cx={toX(base.Y)}
            cy={toY(base.r)}
            r={4.2}
            fill={theme.bg}
            stroke={theme.eqRefDot}
            strokeWidth={1.8}
          />
          <text
            x={toX(base.Y) - 16}
            y={toY(base.r) - 8}
            fill={theme.eqRefDot}
            fontSize="11"
            fontWeight="700"
          >
            E₀
          </text>
        </g>
      )}

      {/* Active IS Curve */}
      {currIsSeg && (
        <>
          <line
            x1={toX(currIsSeg[0].x)}
            y1={toY(currIsSeg[0].y)}
            x2={toX(currIsSeg[1].x)}
            y2={toY(currIsSeg[1].y)}
            stroke={theme.is}
            strokeWidth={2.9 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(currIsSeg[1].x) - 22, PLOT_PADDING.left + PLOT_W - 26)}
              y={Math.max(toY(currIsSeg[1].y) - 10, PLOT_PADDING.top + 18)}
              fill={theme.is}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="13.5"
              fontWeight="700"
            >
              {isChanged ? 'IS₁' : 'IS'}
            </text>
          )}
          {/* Shift arrow for IS */}
          {options.showShiftArrows && Math.abs(curr.A - base.A) >= 12 && (() => {
            const rGuide = 9.5;
            const yOld = (base.A - bI * rGuide) / (1 - DEFAULT_IS_LM.mpc);
            const yNew = (curr.A - bI * rGuide) / (1 - params.mpc);
            if (yOld > 40 && yNew > 40 && yOld < xMax - 40 && yNew < xMax - 40 && Math.abs(yNew - yOld) > 35) {
              return (
                <line
                  x1={toX(yOld)}
                  y1={toY(rGuide)}
                  x2={toX(yNew) + (yNew > yOld ? -6 : 6)}
                  y2={toY(rGuide)}
                  stroke={theme.is}
                  strokeWidth={1.8}
                  markerEnd="url(#islm-clip-arrow-shift)"
                />
              );
            }
            return null;
          })()}
        </>
      )}

      {/* Active LM Curve */}
      {currLmSeg && (
        <>
          <line
            x1={toX(currLmSeg[0].x)}
            y1={toY(currLmSeg[0].y)}
            x2={toX(currLmSeg[1].x)}
            y2={toY(currLmSeg[1].y)}
            stroke={theme.lm}
            strokeWidth={2.9 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(currLmSeg[1].x) - 28, PLOT_PADDING.left + PLOT_W - 32)}
              y={Math.max(toY(currLmSeg[1].y) + 18, PLOT_PADDING.top + 22)}
              fill={theme.lm}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="13.5"
              fontWeight="700"
            >
              {lmChanged ? 'LM₁' : 'LM'}
            </text>
          )}
          {/* Shift arrow for LM */}
          {options.showShiftArrows && Math.abs(params.MP - DEFAULT_IS_LM.MP) >= 20 && (() => {
            const rGuide = 9.5;
            const yOld = (DEFAULT_IS_LM.MP + hm * rGuide) / km;
            const yNew = (params.MP + hm * rGuide) / km;
            if (yOld > 40 && yNew > 40 && yOld < xMax - 40 && yNew < xMax - 40 && Math.abs(yNew - yOld) > 35) {
              return (
                <line
                  x1={toX(yOld)}
                  y1={toY(rGuide)}
                  x2={toX(yNew) + (yNew > yOld ? -6 : 6)}
                  y2={toY(rGuide)}
                  stroke={theme.lm}
                  strokeWidth={1.8}
                  markerEnd="url(#islm-clip-arrow-shift)"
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
              x1={toX(Math.min(xMax, curr.Y))}
              y1={toY(Math.min(yMax, curr.r))}
              x2={toX(Math.min(xMax, curr.Y))}
              y2={toY(0)}
              stroke={theme.axis}
              strokeWidth={1.4}
              strokeDasharray="4 3"
            />
            <line
              x1={toX(0)}
              y1={toY(Math.min(yMax, curr.r))}
              x2={toX(Math.min(xMax, curr.Y))}
              y2={toY(Math.min(yMax, curr.r))}
              stroke={theme.axis}
              strokeWidth={1.4}
              strokeDasharray="4 3"
            />
          </>
        )}
        <circle
          cx={toX(Math.min(xMax, curr.Y))}
          cy={toY(Math.min(yMax, curr.r))}
          r={5.8}
          fill={theme.eqDot}
          stroke={theme.bg}
          strokeWidth={2}
        />
        <text
          x={toX(Math.min(xMax, curr.Y)) + 9}
          y={toY(Math.min(yMax, curr.r)) - 9}
          fill={theme.labelText}
          stroke={theme.bg}
          strokeWidth={3.5}
          paintOrder="stroke"
          fontSize="12"
          fontWeight="700"
        >
          {isChanged || lmChanged ? 'E₁' : 'E₀'}
        </text>
      </g>

      {/* Crowding Out Arrow & Callout rendered cleanly on top of all lines */}
      {hasCrowdingOut && options.showShadedAreas && toX(clampedNoCrowdY) - toX(curr.Y) > 18 && (
        <g>
          <line
            x1={toX(clampedNoCrowdY) - 3}
            y1={toY(base.r) + 18}
            x2={toX(curr.Y) + 5}
            y2={toY(base.r) + 18}
            stroke={theme.crowdStroke}
            strokeWidth={2.2}
            markerEnd="url(#islm-clip-arrow-crowd)"
          />
          <rect
            x={Math.min(
              Math.max(
                toX((curr.Y + clampedNoCrowdY) / 2) - 74,
                PLOT_PADDING.left + 8
              ),
              PLOT_PADDING.left + PLOT_W - 154
            )}
            y={toY(base.r) + 25}
            width={148}
            height={34}
            rx={6}
            fill={theme.labelBg}
            stroke={theme.crowdStroke}
            strokeWidth={1.3}
          />
          <text
            x={Math.min(
              Math.max(
                toX((curr.Y + clampedNoCrowdY) / 2),
                PLOT_PADDING.left + 82
              ),
              PLOT_PADDING.left + PLOT_W - 80
            )}
            y={toY(base.r) + 40}
            textAnchor="middle"
            fill={theme.crowdStroke}
            fontSize="10"
            fontWeight="700"
          >
            {shortTerm('crowdingOut', lang, false)}
          </text>
          <text
            x={Math.min(
              Math.max(
                toX((curr.Y + clampedNoCrowdY) / 2),
                PLOT_PADDING.left + 82
              ),
              PLOT_PADDING.left + PLOT_W - 80
            )}
            y={toY(base.r) + 53}
            textAnchor="middle"
            fill={theme.crowdStroke}
            fontSize="10"
            fontFamily="'JetBrains Mono', monospace"
            fontWeight="600"
          >
            −{curr.crowdingOutY.toFixed(1)} Y
          </text>
        </g>
      )}
    </ChartFrame>
  );
};
