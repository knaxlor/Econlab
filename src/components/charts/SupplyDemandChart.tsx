import React from 'react';
import type { ChartTheme, GraphOptions, Language, SupplyDemandParams } from '../../types/econ';
import {
  computeSupplyDemand,
  DEFAULT_SUPPLY_DEMAND,
} from '../../math/supplyDemand';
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
  params: SupplyDemandParams;
  lang: Language;
  bilingual: boolean;
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const SupplyDemandChart: React.FC<Props> = ({
  params,
  lang,
  bilingual,
  theme,
  options,
  svgRef,
}) => {
  const base = computeSupplyDemand(DEFAULT_SUPPLY_DEMAND);
  const curr = computeSupplyDemand(params);
  const sw = options.strokeScale;

  const xMax = 100;
  const yMax = 150;
  const { toX, toY } = createScales(xMax, yMax);

  const demandFn = (q: number) => params.a - params.b * q;
  const supplyFn = (q: number) => params.c + params.d * q;
  const supplyTaxFn = (q: number) => params.c + curr.effTax + params.d * q;
  const baseDemandFn = (q: number) =>
    DEFAULT_SUPPLY_DEMAND.a - DEFAULT_SUPPLY_DEMAND.b * q;
  const baseSupplyFn = (q: number) =>
    DEFAULT_SUPPLY_DEMAND.c + DEFAULT_SUPPLY_DEMAND.d * q;

  const demandShifted =
    Math.abs(params.a - DEFAULT_SUPPLY_DEMAND.a) > 0.1 ||
    Math.abs(params.b - DEFAULT_SUPPLY_DEMAND.b) > 0.01;
  const supplyShifted =
    Math.abs(params.c - DEFAULT_SUPPLY_DEMAND.c) > 0.1 ||
    Math.abs(params.d - DEFAULT_SUPPLY_DEMAND.d) > 0.01;

  const demandSeg = clipLineToBox(demandFn, xMax, yMax);
  const supplySeg = clipLineToBox(supplyFn, xMax, yMax);
  const supplyTaxSeg =
    curr.effTax > 0 ? clipLineToBox(supplyTaxFn, xMax, yMax) : null;
  const baseDemandSeg = demandShifted
    ? clipLineToBox(baseDemandFn, xMax, yMax)
    : null;
  const baseSupplySeg = supplyShifted
    ? clipLineToBox(baseSupplyFn, xMax, yMax)
    : null;

  // Shaded welfare polygons (clipped cleanly to Q >= 0, P >= 0)
  const qA = curr.qActual;
  const csPolygon =
    !curr.noTrade && curr.cs > 0.1
      ? [
          { x: 0, y: Math.min(yMax, params.a) },
          { x: qA, y: curr.pDemandAtQ },
          { x: qA, y: curr.pBuyer },
          { x: 0, y: curr.pBuyer },
        ]
      : [];

  const psPolygon =
    !curr.noTrade && curr.ps > 0.1
      ? [
          { x: 0, y: curr.pSeller },
          { x: qA, y: curr.pSeller },
          { x: qA, y: curr.pSupplyAtQ },
          { x: 0, y: Math.max(0, params.c) },
        ]
      : [];

  const taxPolygon =
    !curr.noTrade && curr.taxRevenue > 0.1
      ? [
          { x: 0, y: curr.pBuyer },
          { x: qA, y: curr.pBuyer },
          { x: qA, y: curr.pSeller },
          { x: 0, y: curr.pSeller },
        ]
      : [];

  const dwlPolygon =
    curr.dwl > 0.5 && curr.qFree > qA + 0.2
      ? [
          { x: qA, y: curr.pDemandAtQ },
          { x: curr.qFree, y: curr.pFree },
          { x: qA, y: curr.pSupplyAtQ },
        ]
      : [];

  // Centroids for clean area labels
  const csLabelY = (Math.min(yMax, params.a) + curr.pBuyer + curr.pDemandAtQ) / 3;
  const psLabelY = (Math.max(0, params.c) + curr.pSeller + curr.pSupplyAtQ) / 3;
  const dwlCenterX = (2 * qA + curr.qFree) / 3;
  const dwlCenterY = (curr.pDemandAtQ + curr.pSupplyAtQ + curr.pFree) / 3;

  const legend: LegendItem[] = [
    { label: `CS (${shortTerm('consumerSurplus', lang, false)})`, color: theme.csFill, swatch: true },
    { label: `PS (${shortTerm('producerSurplus', lang, false)})`, color: theme.psFill, swatch: true },
    ...(curr.effTax > 0
      ? [{ label: `TR (${shortTerm('taxRevenue', lang, false)})`, color: theme.taxFill, swatch: true }]
      : []),
    ...(curr.dwl > 0.5
      ? [{ label: `DWL (${shortTerm('deadweightLoss', lang, false)})`, color: theme.dwlFill, swatch: true }]
      : []),
  ];

  const xAxisLabel = `${term('equilibriumQty', lang, bilingual)} (Q)`;
  const yAxisLabel = `${lang === 'tr' ? 'Fiyat' : 'Price'}${bilingual ? (lang === 'tr' ? ' (Price)' : ' (Fiyat)') : ''} (P)`;
  const chartTitle =
    lang === 'tr'
      ? `Arz-Talep Piyasa Dengesi${bilingual ? ' / Supply & Demand Equilibrium' : ''}`
      : `Supply & Demand Equilibrium${bilingual ? ' / Arz-Talep Piyasa Dengesi' : ''}`;

  return (
    <ChartFrame
      svgRef={svgRef}
      clipId="sd-clip"
      theme={theme}
      options={options}
      legend={legend}
      scale={{
        xMax,
        yMax,
        xTicks: [0, 20, 40, 60, 80, 100],
        yTicks: [0, 30, 60, 90, 120, 150],
        xLabel: xAxisLabel,
        yLabel: yAxisLabel,
        title: chartTitle,
      }}
      overlays={
        <>
          {/* Axis equilibrium value pills */}
          {!curr.noTrade && options.showEquilibriumGuides && (
            <>
              {/* Q* badge on X axis */}
              <g transform={`translate(${toX(qA)}, ${PLOT_PADDING.top + PLOT_H + 3})`}>
                <rect
                  x={-22}
                  y={2}
                  width={44}
                  height={17}
                  rx={4}
                  fill={theme.demand}
                />
                <text
                  x={0}
                  y={14}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  {qA.toFixed(1)}
                </text>
              </g>

              {/* Pb / P* badge on Y axis */}
              <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(curr.pBuyer)})`}>
                <rect
                  x={-44}
                  y={-9}
                  width={42}
                  height={18}
                  rx={4}
                  fill={curr.effTax > 0 ? theme.demand : theme.eqDot}
                />
                <text
                  x={-23}
                  y={3.5}
                  textAnchor="middle"
                  fill={curr.effTax > 0 ? '#ffffff' : theme.bg}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  {curr.pBuyer.toFixed(1)}
                </text>
              </g>

              {/* Ps badge if tax creates gap */}
              {curr.effTax > 0 && Math.abs(toY(curr.pSeller) - toY(curr.pBuyer)) > 18 && (
                <g transform={`translate(${PLOT_PADDING.left - 4}, ${toY(curr.pSeller)})`}>
                  <rect
                    x={-44}
                    y={-9}
                    width={42}
                    height={18}
                    rx={4}
                    fill={theme.supply}
                  />
                  <text
                    x={-23}
                    y={3.5}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {curr.pSeller.toFixed(1)}
                  </text>
                </g>
              )}
            </>
          )}
        </>
      }
    >
      {/* Shaded Areas */}
      {options.showShadedAreas && csPolygon.length > 0 && (
        <path
          d={pointsToSvgPath(csPolygon, toX, toY)}
          fill={theme.csFill}
          stroke={theme.csStroke}
          strokeOpacity={0.35}
          strokeWidth={1}
        />
      )}
      {options.showShadedAreas && psPolygon.length > 0 && (
        <path
          d={pointsToSvgPath(psPolygon, toX, toY)}
          fill={theme.psFill}
          stroke={theme.psStroke}
          strokeOpacity={0.35}
          strokeWidth={1}
        />
      )}
      {options.showShadedAreas && taxPolygon.length > 0 && (
        <path
          d={pointsToSvgPath(taxPolygon, toX, toY)}
          fill={theme.taxFill}
          stroke={theme.taxStroke}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
      )}
      {options.showShadedAreas && dwlPolygon.length > 0 && (
        <path
          d={pointsToSvgPath(dwlPolygon, toX, toY)}
          fill={theme.dwlFill}
          stroke={theme.dwlStroke}
          strokeOpacity={0.6}
          strokeWidth={1.2}
        />
      )}

      {/* Area Labels */}
      {options.showShadedAreas && options.showCurveLabels && !curr.noTrade && curr.cs > 40 && qA > 8 && (
        <text
          x={toX(qA * 0.34)}
          y={toY(csLabelY)}
          textAnchor="middle"
          fill={theme.csStroke}
          fontSize="12"
          fontWeight="700"
        >
          CS
        </text>
      )}
      {options.showShadedAreas && options.showCurveLabels && !curr.noTrade && curr.ps > 40 && qA > 8 && (
        <text
          x={toX(qA * 0.34)}
          y={toY(psLabelY)}
          textAnchor="middle"
          fill={theme.psStroke}
          fontSize="12"
          fontWeight="700"
        >
          PS
        </text>
      )}
      {options.showShadedAreas && options.showCurveLabels && !curr.noTrade && curr.taxRevenue > 25 && qA > 8 && curr.pBuyer - curr.pSeller > 6 && (
        <text
          x={toX(qA * 0.5)}
          y={toY((curr.pBuyer + curr.pSeller) / 2) + 4}
          textAnchor="middle"
          fill={theme.taxStroke}
          fontSize="11.5"
          fontWeight="700"
        >
          {lang === 'tr' ? 'Vergi (TR)' : 'Tax (TR)'}
        </text>
      )}
      {options.showShadedAreas && options.showCurveLabels && curr.dwl > 12 && curr.qFree - qA > 4 && (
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

      {/* Baseline (old) dashed curves if shifted */}
      {options.showBaseline && baseDemandSeg && (
        <line
          x1={toX(baseDemandSeg[0].x)}
          y1={toY(baseDemandSeg[0].y)}
          x2={toX(baseDemandSeg[1].x)}
          y2={toY(baseDemandSeg[1].y)}
          stroke={theme.mutedCurve}
          strokeWidth={1.6 * sw}
          strokeDasharray="6 4"
        />
      )}
      {options.showBaseline && baseSupplySeg && (
        <line
          x1={toX(baseSupplySeg[0].x)}
          y1={toY(baseSupplySeg[0].y)}
          x2={toX(baseSupplySeg[1].x)}
          y2={toY(baseSupplySeg[1].y)}
          stroke={theme.mutedCurve}
          strokeWidth={1.6 * sw}
          strokeDasharray="6 4"
        />
      )}

      {/* Baseline Equilibrium reference point E0 if moved */}
      {options.showBaseline && (demandShifted || supplyShifted || curr.effTax > 0 || curr.isCeilingBinding || curr.isFloorBinding) && (
        <g opacity={0.7}>
          <line
            x1={toX(base.qActual)}
            y1={toY(base.pBuyer)}
            x2={toX(base.qActual)}
            y2={toY(0)}
            stroke={theme.mutedCurve}
            strokeWidth={1.1}
            strokeDasharray="3 3"
          />
          <line
            x1={toX(0)}
            y1={toY(base.pBuyer)}
            x2={toX(base.qActual)}
            y2={toY(base.pBuyer)}
            stroke={theme.mutedCurve}
            strokeWidth={1.1}
            strokeDasharray="3 3"
          />
          <circle
            cx={toX(base.qActual)}
            cy={toY(base.pBuyer)}
            r={4}
            fill={theme.bg}
            stroke={theme.eqRefDot}
            strokeWidth={1.8}
          />
          <text
            x={toX(base.qActual) + 7}
            y={toY(base.pBuyer) - 7}
            fill={theme.eqRefDot}
            fontSize="11"
            fontWeight="600"
          >
            E₀
          </text>
        </g>
      )}

      {/* Active Demand Curve */}
      {demandSeg && (
        <>
          <line
            x1={toX(demandSeg[0].x)}
            y1={toY(demandSeg[0].y)}
            x2={toX(demandSeg[1].x)}
            y2={toY(demandSeg[1].y)}
            stroke={theme.demand}
            strokeWidth={2.8 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(demandSeg[1].x) - 10, PLOT_PADDING.left + PLOT_W - 22)}
              y={Math.max(toY(demandSeg[1].y) - 10, PLOT_PADDING.top + 18)}
              fill={theme.demand}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="13.5"
              fontWeight="700"
            >
              {demandShifted ? 'D₁' : 'D'}
            </text>
          )}
        </>
      )}

      {/* Active Supply Curve (Original S) */}
      {supplySeg && (
        <>
          <line
            x1={toX(supplySeg[0].x)}
            y1={toY(supplySeg[0].y)}
            x2={toX(supplySeg[1].x)}
            y2={toY(supplySeg[1].y)}
            stroke={theme.supply}
            strokeWidth={(curr.effTax > 0 ? 2 : 2.8) * sw}
            strokeDasharray={curr.effTax > 0 ? '6 4' : undefined}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(supplySeg[1].x) - 18, PLOT_PADDING.left + PLOT_W - 26)}
              y={Math.max(toY(supplySeg[1].y) + 18, PLOT_PADDING.top + 20)}
              fill={theme.supply}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="13.5"
              fontWeight="700"
            >
              S
            </text>
          )}
        </>
      )}

      {/* Tax-Shifted Supply Curve S + t */}
      {supplyTaxSeg && (
        <>
          <line
            x1={toX(supplyTaxSeg[0].x)}
            y1={toY(supplyTaxSeg[0].y)}
            x2={toX(supplyTaxSeg[1].x)}
            y2={toY(supplyTaxSeg[1].y)}
            stroke={theme.taxStroke}
            strokeWidth={2.8 * sw}
            strokeLinecap="round"
          />
          {options.showCurveLabels && (
            <text
              x={Math.min(toX(supplyTaxSeg[1].x) - 34, PLOT_PADDING.left + PLOT_W - 40)}
              y={Math.max(toY(supplyTaxSeg[1].y) - 8, PLOT_PADDING.top + 18)}
              fill={theme.taxStroke}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12.5"
              fontWeight="700"
            >
              S + t
            </text>
          )}
          {/* Upward tax shift arrow */}
          {options.showShiftArrows && curr.effTax >= 6 && (
            <line
              x1={toX(Math.min(72, Math.max(15, curr.qFree + 14)))}
              y1={toY(supplyFn(Math.min(72, Math.max(15, curr.qFree + 14)))) - 3}
              x2={toX(Math.min(72, Math.max(15, curr.qFree + 14)))}
              y2={toY(supplyTaxFn(Math.min(72, Math.max(15, curr.qFree + 14)))) + 6}
              stroke={theme.taxStroke}
              strokeWidth={1.8}
              markerEnd="url(#sd-clip-arrow-shift)"
            />
          )}
        </>
      )}

      {/* Demand Shift Arrow when a shifts significantly */}
      {options.showShiftArrows && Math.abs(params.a - DEFAULT_SUPPLY_DEMAND.a) >= 8 && (
        <line
          x1={toX((DEFAULT_SUPPLY_DEMAND.a - 75) / DEFAULT_SUPPLY_DEMAND.b)}
          y1={toY(75)}
          x2={toX((params.a - 75) / params.b) + (params.a > DEFAULT_SUPPLY_DEMAND.a ? -6 : 6)}
          y2={toY(75)}
          stroke={theme.demand}
          strokeWidth={1.8}
          markerEnd="url(#sd-clip-arrow-shift)"
        />
      )}

      {/* Price Ceiling Line */}
      {params.ceilingEnabled && (
        <g>
          <line
            x1={toX(0)}
            y1={toY(params.priceCeiling)}
            x2={toX(xMax)}
            y2={toY(params.priceCeiling)}
            stroke={theme.ceilingColor}
            strokeWidth={2.2}
            strokeDasharray="7 4"
          />
          <rect
            x={PLOT_PADDING.left + PLOT_W - 186}
            y={toY(params.priceCeiling) - 23}
            width={180}
            height={19}
            rx={4}
            fill={theme.labelBg}
            stroke={theme.ceilingColor}
            strokeWidth={1}
          />
          <text
            x={PLOT_PADDING.left + PLOT_W - 96}
            y={toY(params.priceCeiling) - 10}
            textAnchor="middle"
            fill={theme.ceilingColor}
            fontSize="10.5"
            fontWeight="700"
          >
            {`${shortTerm('priceCeiling', lang, false)} = ${params.priceCeiling.toFixed(0)} (${
              curr.isCeilingBinding
                ? shortTerm('binding', lang, false)
                : shortTerm('nonBinding', lang, false)
            })`}
          </text>

          {/* Shortage visual bracket */}
          {curr.isCeilingBinding && curr.shortage > 2 && (
            <g>
              <line
                x1={toX(curr.qSuppliedAtControl)}
                y1={toY(params.priceCeiling) + 8}
                x2={toX(Math.min(xMax, curr.qDemandedAtControl))}
                y2={toY(params.priceCeiling) + 8}
                stroke={theme.ceilingColor}
                strokeWidth={2}
              />
              <circle
                cx={toX(curr.qSuppliedAtControl)}
                cy={toY(params.priceCeiling)}
                r={4}
                fill={theme.ceilingColor}
              />
              <circle
                cx={toX(Math.min(xMax, curr.qDemandedAtControl))}
                cy={toY(params.priceCeiling)}
                r={4}
                fill={theme.ceilingColor}
              />
              <text
                x={toX((curr.qSuppliedAtControl + Math.min(xMax, curr.qDemandedAtControl)) / 2)}
                y={toY(params.priceCeiling) + 22}
                textAnchor="middle"
                fill={theme.ceilingColor}
                fontSize="10.5"
                fontWeight="700"
              >
                {lang === 'tr'
                  ? `Kıtlık: ${curr.shortage.toFixed(1)}`
                  : `Shortage: ${curr.shortage.toFixed(1)}`}
              </text>
            </g>
          )}
        </g>
      )}

      {/* Price Floor Line */}
      {params.floorEnabled && !params.ceilingEnabled && (
        <g>
          <line
            x1={toX(0)}
            y1={toY(params.priceFloor)}
            x2={toX(xMax)}
            y2={toY(params.priceFloor)}
            stroke={theme.floorColor}
            strokeWidth={2.2}
            strokeDasharray="7 4"
          />
          <rect
            x={PLOT_PADDING.left + PLOT_W - 186}
            y={toY(params.priceFloor) - 23}
            width={180}
            height={19}
            rx={4}
            fill={theme.labelBg}
            stroke={theme.floorColor}
            strokeWidth={1}
          />
          <text
            x={PLOT_PADDING.left + PLOT_W - 96}
            y={toY(params.priceFloor) - 10}
            textAnchor="middle"
            fill={theme.floorColor}
            fontSize="10.5"
            fontWeight="700"
          >
            {`${shortTerm('priceFloor', lang, false)} = ${params.priceFloor.toFixed(0)} (${
              curr.isFloorBinding
                ? shortTerm('binding', lang, false)
                : shortTerm('nonBinding', lang, false)
            })`}
          </text>

          {/* Surplus visual bracket */}
          {curr.isFloorBinding && curr.surplusMarket > 2 && (
            <g>
              <line
                x1={toX(curr.qDemandedAtControl)}
                y1={toY(params.priceFloor) - 8}
                x2={toX(Math.min(xMax, curr.qSuppliedAtControl))}
                y2={toY(params.priceFloor) - 8}
                stroke={theme.floorColor}
                strokeWidth={2}
              />
              <circle
                cx={toX(curr.qDemandedAtControl)}
                cy={toY(params.priceFloor)}
                r={4}
                fill={theme.floorColor}
              />
              <circle
                cx={toX(Math.min(xMax, curr.qSuppliedAtControl))}
                cy={toY(params.priceFloor)}
                r={4}
                fill={theme.floorColor}
              />
              <text
                x={toX((curr.qDemandedAtControl + Math.min(xMax, curr.qSuppliedAtControl)) / 2)}
                y={toY(params.priceFloor) - 14}
                textAnchor="middle"
                fill={theme.floorColor}
                fontSize="10.5"
                fontWeight="700"
              >
                {lang === 'tr'
                  ? `Arz Fazlası: ${curr.surplusMarket.toFixed(1)}`
                  : `Surplus: ${curr.surplusMarket.toFixed(1)}`}
              </text>
            </g>
          )}
        </g>
      )}

      {/* Current Equilibrium Dashed Guides & Markers */}
      {!curr.noTrade && (
        <g>
          {options.showEquilibriumGuides && (
            <>
              <line
                x1={toX(qA)}
                y1={toY(Math.max(curr.pBuyer, curr.pDemandAtQ))}
                x2={toX(qA)}
                y2={toY(0)}
                stroke={theme.axis}
                strokeWidth={1.3}
                strokeDasharray="4 3"
              />
              <line
                x1={toX(0)}
                y1={toY(curr.pBuyer)}
                x2={toX(qA)}
                y2={toY(curr.pBuyer)}
                stroke={theme.axis}
                strokeWidth={1.3}
                strokeDasharray="4 3"
              />
              {curr.effTax > 0 && (
                <line
                  x1={toX(0)}
                  y1={toY(curr.pSeller)}
                  x2={toX(qA)}
                  y2={toY(curr.pSeller)}
                  stroke={theme.supply}
                  strokeWidth={1.3}
                  strokeDasharray="4 3"
                />
              )}
            </>
          )}
          <circle
            cx={toX(qA)}
            cy={toY(curr.pBuyer)}
            r={5.5}
            fill={theme.eqDot}
            stroke={theme.bg}
            strokeWidth={2}
          />
          {curr.effTax > 0 && (
            <circle
              cx={toX(qA)}
              cy={toY(curr.pSeller)}
              r={4.5}
              fill={theme.supply}
              stroke={theme.bg}
              strokeWidth={1.8}
            />
          )}
          {options.showCurveLabels && (
            <text
              x={toX(qA) + 8}
              y={toY(curr.pBuyer) - 8}
              fill={theme.labelText}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="11.5"
              fontWeight="700"
            >
              {curr.effTax > 0 ? 'E₁ (Pb)' : 'E*'}
            </text>
          )}
        </g>
      )}
    </ChartFrame>
  );
};
