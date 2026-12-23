import React, { useState } from 'react';
import type {
  ChartTheme,
  ChartType,
  DataRowPoint,
  DataSeriesDef,
  GraphOptions,
} from '../../types/econ';
import {
  PLOT_H,
  PLOT_PADDING,
  SVG_HEIGHT,
  SVG_WIDTH,
} from './ChartFrame';

interface Props {
  title: string;
  xLabel: string;
  yLabel: string;
  yRightLabel?: string;
  chartType: ChartType;
  series: DataSeriesDef[];
  rows: DataRowPoint[];
  theme: ChartTheme;
  options: GraphOptions;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

const BW_SERIES_SHADES = ['#171717', '#525252', '#8c8c8c'];
const BW_SERIES_SHADES_DARK = ['#f8fafc', '#cbd5e1', '#94a3b8'];

function computeNiceBounds(values: number[]) {
  if (values.length === 0) return { yMin: 0, yMax: 100, ticks: [0, 25, 50, 75, 100] };
  let rawMin = Math.min(...values);
  let rawMax = Math.max(...values);

  if (rawMin > 0) rawMin = 0;
  if (rawMax < 0) rawMax = 0;
  if (Math.abs(rawMax - rawMin) < 1e-6) {
    rawMax = rawMin + 10;
  }

  const span = rawMax - rawMin;
  const roughStep = span / 5;
  const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const norm = roughStep / mag;
  const niceStep =
    norm <= 1 ? mag : norm <= 2 ? 2 * mag : norm <= 5 ? 5 * mag : 10 * mag;

  const yMin = Math.floor(rawMin / niceStep) * niceStep;
  const yMax = Math.ceil((rawMax + span * 0.08) / niceStep) * niceStep;

  const ticks: number[] = [];
  for (let v = yMin; v <= yMax + niceStep * 0.01; v += niceStep) {
    ticks.push(Number(v.toFixed(4)));
  }
  return { yMin, yMax, ticks };
}

export const DataSeriesChart: React.FC<Props> = ({
  title,
  xLabel,
  yLabel,
  yRightLabel = '',
  chartType,
  series,
  rows,
  theme,
  options,
  svgRef,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const sw = options.strokeScale;

  const isCombo = chartType === 'combo';
  const leftSeries = isCombo
    ? series.filter((s) => (s.axis ?? 'left') === 'left')
    : series;
  const rightSeries = isCombo
    ? series.filter((s) => s.axis === 'right')
    : [];
  const hasRightAxis = isCombo && rightSeries.length > 0;
  const hasLeftAxis = leftSeries.length > 0;

  const rightPad = hasRightAxis ? 80 : PLOT_PADDING.right;
  const plotW = SVG_WIDTH - PLOT_PADDING.left - rightPad;

  const collectVals = (list: DataSeriesDef[]) => {
    const out: number[] = [];
    rows.forEach((r) => {
      list.forEach((s) => {
        const v = r.values[s.id];
        if (Number.isFinite(v)) out.push(v);
      });
    });
    return out;
  };

  const leftBounds = computeNiceBounds(collectVals(hasLeftAxis ? leftSeries : series));
  const rightBounds = hasRightAxis
    ? computeNiceBounds(collectVals(rightSeries))
    : leftBounds;

  const toY1 = (v: number) =>
    PLOT_PADDING.top +
    PLOT_H -
    ((v - leftBounds.yMin) / Math.max(1e-6, leftBounds.yMax - leftBounds.yMin)) * PLOT_H;

  const toY2 = (v: number) =>
    PLOT_PADDING.top +
    PLOT_H -
    ((v - rightBounds.yMin) / Math.max(1e-6, rightBounds.yMax - rightBounds.yMin)) * PLOT_H;

  const toYForSeries = (s: DataSeriesDef, v: number) =>
    isCombo && s.axis === 'right' ? toY2(v) : toY1(v);

  const zeroYForSeries = (s: DataSeriesDef) => {
    const b = isCombo && s.axis === 'right' ? rightBounds : leftBounds;
    const clampedZero = Math.max(b.yMin, Math.min(b.yMax, 0));
    return isCombo && s.axis === 'right' ? toY2(clampedZero) : toY1(clampedZero);
  };

  const n = Math.max(1, rows.length);
  const slotW = plotW / n;

  const comboHasBars =
    isCombo && series.some((s) => (s.seriesType ?? (s.axis === 'right' ? 'line' : 'bar')) === 'bar');

  const toXIndex = (idx: number) => {
    if (chartType === 'bar' || comboHasBars) {
      return PLOT_PADDING.left + (idx + 0.5) * slotW;
    }
    if (n === 1) return PLOT_PADDING.left + plotW / 2;
    const margin = Math.min(36, slotW * 0.4);
    return PLOT_PADDING.left + margin + (idx / (n - 1)) * (plotW - 2 * margin);
  };

  const parsedXs = rows.map((r) => Number(r.xLabel.replace(',', '.')));
  const allNumericX =
    chartType === 'scatter' &&
    rows.length >= 2 &&
    parsedXs.every((x) => Number.isFinite(x)) &&
    Math.max(...parsedXs) > Math.min(...parsedXs);

  const xNumMin = allNumericX ? Math.min(...parsedXs) : 0;
  const xNumMax = allNumericX ? Math.max(...parsedXs) : Math.max(1, n - 1);

  const toX = (idx: number) => {
    if (allNumericX) {
      const margin = 28;
      return (
        PLOT_PADDING.left +
        margin +
        ((parsedXs[idx] - xNumMin) / (xNumMax - xNumMin)) * (plotW - 2 * margin)
      );
    }
    return toXIndex(idx);
  };

  const resolveColor = (ser: DataSeriesDef, idx: number) => {
    if (theme.palette === 'bw') {
      return theme.isDark
        ? BW_SERIES_SHADES_DARK[idx % BW_SERIES_SHADES_DARK.length]
        : BW_SERIES_SHADES[idx % BW_SERIES_SHADES.length];
    }
    return ser.color;
  };

  const leftAxisColor =
    hasRightAxis && hasLeftAxis
      ? resolveColor(leftSeries[0], series.indexOf(leftSeries[0]))
      : theme.axis;
  const rightAxisColor =
    hasRightAxis
      ? resolveColor(rightSeries[0], series.indexOf(rightSeries[0]))
      : theme.axis;

  const activeTitle = options.customTitle.trim() || title;
  const activeXLabel = options.customXLabel.trim() || xLabel;
  const activeYLabel = options.customYLabel.trim() || yLabel;
  const activeYRightLabel = yRightLabel.trim() || 'Y2';
  const zeroY1 = toY1(Math.max(leftBounds.yMin, Math.min(leftBounds.yMax, 0)));

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (rows.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const py = ((e.clientY - rect.top) / rect.height) * SVG_HEIGHT;
    if (
      px < PLOT_PADDING.left ||
      px > PLOT_PADDING.left + plotW ||
      py < PLOT_PADDING.top ||
      py > PLOT_PADDING.top + PLOT_H
    ) {
      setHoverIdx(null);
      return;
    }
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < rows.length; i++) {
      const d = Math.abs(toX(i) - px);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    setHoverIdx(best);
  };

  // Combo mode split: render bars first, then lines on top
  const comboBarSeries = isCombo
    ? series.filter((s) => (s.seriesType ?? (s.axis === 'right' ? 'line' : 'bar')) === 'bar')
    : [];
  const comboLineSeries = isCombo
    ? series.filter((s) => (s.seriesType ?? (s.axis === 'right' ? 'line' : 'bar')) === 'line')
    : [];

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      className="w-full h-auto block select-none"
      role="img"
      aria-label={activeTitle}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverIdx(null)}
      style={{
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <defs>
        <clipPath id="ds-clip">
          <rect
            x={PLOT_PADDING.left}
            y={PLOT_PADDING.top}
            width={plotW}
            height={PLOT_H}
          />
        </clipPath>
        <marker
          id="ds-arrow-axis"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={theme.axis} />
        </marker>
      </defs>

      {/* Background */}
      <rect
        data-chart-bg="true"
        x={0}
        y={0}
        width={SVG_WIDTH}
        height={SVG_HEIGHT}
        fill={theme.bg}
        rx={12}
      />

      {/* Title */}
      <text
        x={PLOT_PADDING.left}
        y={24}
        fill={theme.labelText}
        fontSize="13.5"
        fontWeight="600"
      >
        {activeTitle}
      </text>

      {/* Gridlines */}
      {options.showGrid && (
        <g>
          {leftBounds.ticks.map((t) => (
            <line
              key={`gy-${t}`}
              x1={PLOT_PADDING.left}
              y1={toY1(t)}
              x2={PLOT_PADDING.left + plotW}
              y2={toY1(t)}
              stroke={theme.grid}
              strokeWidth={1}
            />
          ))}
          {rows.map((r, i) => (
            <line
              key={`gx-${r.id}`}
              x1={toX(i)}
              y1={PLOT_PADDING.top}
              x2={toX(i)}
              y2={PLOT_PADDING.top + PLOT_H}
              stroke={theme.grid}
              strokeWidth={0.8}
              strokeOpacity={0.65}
            />
          ))}
        </g>
      )}

      {/* Zero Baseline if negative values exist */}
      {leftBounds.yMin < 0 && leftBounds.yMax > 0 && (
        <line
          x1={PLOT_PADDING.left}
          y1={zeroY1}
          x2={PLOT_PADDING.left + plotW}
          y2={zeroY1}
          stroke={theme.axis}
          strokeWidth={1.3}
          strokeDasharray="4 3"
        />
      )}

      {/* Plot Series */}
      <g clipPath="url(#ds-clip)">
        {/* COMBO / DUAL-AXIS CHART */}
        {isCombo && (
          <>
            {/* 1. Bars First */}
            {comboBarSeries.length > 0 &&
              rows.map((r, i) => {
                const groupWidth = Math.min(slotW * 0.68, 72);
                const barGap = 4;
                const sCount = comboBarSeries.length;
                const barW = Math.max(8, (groupWidth - barGap * (sCount - 1)) / sCount);
                const groupStart = toX(i) - groupWidth / 2;

                return (
                  <g key={`cb-${r.id}`}>
                    {comboBarSeries.map((ser, bIdx) => {
                      const sIdx = series.indexOf(ser);
                      const color = resolveColor(ser, sIdx);
                      const val = r.values[ser.id] ?? 0;
                      const yVal = toYForSeries(ser, val);
                      const zY = zeroYForSeries(ser);
                      const topY = Math.min(yVal, zY);
                      const h = Math.max(1.5, Math.abs(yVal - zY));
                      const bx = groupStart + bIdx * (barW + barGap);
                      return (
                        <g key={ser.id}>
                          <rect
                            x={bx}
                            y={topY}
                            width={barW}
                            height={h}
                            rx={3}
                            fill={color}
                            fillOpacity={0.78}
                          />
                          {options.showCurveLabels && rows.length <= 10 && barW >= 18 && (
                            <text
                              x={bx + barW / 2}
                              y={val >= 0 ? topY - 4 : topY + h + 11}
                              textAnchor="middle"
                              fill={color}
                              stroke={theme.bg}
                              strokeWidth={2.5}
                              paintOrder="stroke"
                              fontSize="9"
                              fontWeight="600"
                              fontFamily="'JetBrains Mono', monospace"
                            >
                              {Number.isInteger(val) ? val : val.toFixed(1)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}

            {/* 2. Lines On Top */}
            {comboLineSeries.map((ser) => {
              const sIdx = series.indexOf(ser);
              const color = resolveColor(ser, sIdx);
              if (rows.length === 0) return null;
              const path = rows
                .map(
                  (r, i) =>
                    `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(2)} ${toYForSeries(ser, r.values[ser.id] ?? 0).toFixed(2)}`
                )
                .join(' ');
              return (
                <g key={`cl-${ser.id}`}>
                  <path
                    d={path}
                    fill="none"
                    stroke={color}
                    strokeWidth={3.0 * sw}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {rows.map((r, i) => {
                    const val = r.values[ser.id] ?? 0;
                    const cy = toYForSeries(ser, val);
                    return (
                      <g key={r.id}>
                        <circle
                          cx={toX(i)}
                          cy={cy}
                          r={4.8}
                          fill={color}
                          stroke={theme.bg}
                          strokeWidth={2}
                        />
                        {options.showCurveLabels && rows.length <= 10 && (
                          <text
                            x={toX(i)}
                            y={cy - 10}
                            textAnchor="middle"
                            fill={color}
                            stroke={theme.bg}
                            strokeWidth={3.5}
                            paintOrder="stroke"
                            fontSize="9.8"
                            fontWeight="700"
                            fontFamily="'JetBrains Mono', monospace"
                          >
                            {val.toFixed(1)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </>
        )}

        {/* AREA CHART */}
        {chartType === 'area' &&
          series.map((ser, sIdx) => {
            const color = resolveColor(ser, sIdx);
            if (rows.length < 2) return null;
            const topPath = rows
              .map((r, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(2)} ${toY1(r.values[ser.id] ?? 0).toFixed(2)}`)
              .join(' ');
            const areaPath =
              topPath +
              ` L ${toX(rows.length - 1).toFixed(2)} ${zeroY1.toFixed(2)} L ${toX(0).toFixed(2)} ${zeroY1.toFixed(2)} Z`;

            return (
              <g key={ser.id}>
                {options.showShadedAreas && (
                  <path d={areaPath} fill={color} fillOpacity={0.18} />
                )}
                <path
                  d={topPath}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.7 * sw}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {rows.map((r, i) => (
                  <circle
                    key={r.id}
                    cx={toX(i)}
                    cy={toY1(r.values[ser.id] ?? 0)}
                    r={3.8}
                    fill={color}
                    stroke={theme.bg}
                    strokeWidth={1.5}
                  />
                ))}
              </g>
            );
          })}

        {/* LINE CHART */}
        {chartType === 'line' &&
          series.map((ser, sIdx) => {
            const color = resolveColor(ser, sIdx);
            if (rows.length === 0) return null;
            const path = rows
              .map((r, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(2)} ${toY1(r.values[ser.id] ?? 0).toFixed(2)}`)
              .join(' ');
            return (
              <g key={ser.id}>
                <path
                  d={path}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.8 * sw}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {rows.map((r, i) => {
                  const val = r.values[ser.id] ?? 0;
                  return (
                    <g key={r.id}>
                      <circle
                        cx={toX(i)}
                        cy={toY1(val)}
                        r={4.5}
                        fill={color}
                        stroke={theme.bg}
                        strokeWidth={1.8}
                      />
                      {options.showCurveLabels && rows.length <= 10 && series.length <= 2 && (
                        <text
                          x={toX(i)}
                          y={toY1(val) - 9}
                          textAnchor="middle"
                          fill={color}
                          stroke={theme.bg}
                          strokeWidth={3}
                          paintOrder="stroke"
                          fontSize="9.8"
                          fontWeight="600"
                          fontFamily="'JetBrains Mono', monospace"
                        >
                          {val.toFixed(1)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

        {/* BAR / GROUPED BAR CHART */}
        {chartType === 'bar' &&
          rows.map((r, i) => {
            const groupWidth = Math.min(slotW * 0.72, 74);
            const barGap = 4;
            const sCount = Math.max(1, series.length);
            const barW = Math.max(6, (groupWidth - barGap * (sCount - 1)) / sCount);
            const groupStart = toX(i) - groupWidth / 2;

            return (
              <g key={r.id}>
                {series.map((ser, sIdx) => {
                  const color = resolveColor(ser, sIdx);
                  const val = r.values[ser.id] ?? 0;
                  const yVal = toY1(val);
                  const topY = Math.min(yVal, zeroY1);
                  const h = Math.max(1.5, Math.abs(yVal - zeroY1));
                  const bx = groupStart + sIdx * (barW + barGap);
                  return (
                    <g key={ser.id}>
                      <rect
                        x={bx}
                        y={topY}
                        width={barW}
                        height={h}
                        rx={3}
                        fill={color}
                        fillOpacity={0.86}
                      />
                      {options.showCurveLabels && rows.length <= 10 && barW >= 16 && (
                        <text
                          x={bx + barW / 2}
                          y={val >= 0 ? topY - 5 : topY + h + 12}
                          textAnchor="middle"
                          fill={theme.axisText}
                          fontSize="9.5"
                          fontWeight="600"
                          fontFamily="'JetBrains Mono', monospace"
                        >
                          {val.toFixed(1)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

        {/* SCATTER CHART */}
        {chartType === 'scatter' &&
          series.map((ser, sIdx) => {
            const color = resolveColor(ser, sIdx);
            return (
              <g key={ser.id}>
                {rows.map((r, i) => {
                  const val = r.values[ser.id] ?? 0;
                  return (
                    <g key={r.id}>
                      <circle
                        cx={toX(i)}
                        cy={toY1(val)}
                        r={6 * Math.min(1.2, sw)}
                        fill={color}
                        fillOpacity={0.88}
                        stroke={theme.bg}
                        strokeWidth={2}
                      />
                      {options.showCurveLabels && rows.length <= 10 && (
                        <text
                          x={toX(i) + 8}
                          y={toY1(val) - 7}
                          fill={color}
                          stroke={theme.bg}
                          strokeWidth={3}
                          paintOrder="stroke"
                          fontSize="9.5"
                          fontWeight="600"
                          fontFamily="'JetBrains Mono', monospace"
                        >
                          {val.toFixed(1)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

        {/* Custom Marker Point A */}
        {options.customPointEnabled && (
          <g>
            <circle
              cx={PLOT_PADDING.left + (Math.min(100, Math.max(0, options.customPointX)) / 100) * plotW}
              cy={toY1(Math.min(leftBounds.yMax, Math.max(leftBounds.yMin, options.customPointY)))}
              r={5.8}
              fill={theme.mr}
              stroke={theme.bg}
              strokeWidth={2}
            />
            <text
              x={PLOT_PADDING.left + (Math.min(100, Math.max(0, options.customPointX)) / 100) * plotW + 9}
              y={toY1(Math.min(leftBounds.yMax, Math.max(leftBounds.yMin, options.customPointY))) - 8}
              fill={theme.mr}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="11.5"
              fontWeight="700"
            >
              {options.customPointLabel.trim() || 'A'}
            </text>
          </g>
        )}
      </g>

      {/* Axes (Left Y1, X, and optional Right Y2) */}
      <g>
        {/* Left Y1 Axis */}
        <line
          x1={PLOT_PADDING.left}
          y1={PLOT_PADDING.top + PLOT_H}
          x2={PLOT_PADDING.left}
          y2={PLOT_PADDING.top - 10}
          stroke={leftAxisColor}
          strokeWidth={1.9}
          markerEnd={hasRightAxis ? undefined : 'url(#ds-arrow-axis)'}
        />

        {/* X Axis */}
        <line
          x1={PLOT_PADDING.left}
          y1={PLOT_PADDING.top + PLOT_H}
          x2={PLOT_PADDING.left + plotW + (hasRightAxis ? 0 : 12)}
          y2={PLOT_PADDING.top + PLOT_H}
          stroke={theme.axis}
          strokeWidth={1.8}
          markerEnd={hasRightAxis ? undefined : 'url(#ds-arrow-axis)'}
        />

        {/* Right Y2 Axis (Dual-Axis Combo Mode) */}
        {hasRightAxis && (
          <g>
            <line
              x1={PLOT_PADDING.left + plotW}
              y1={PLOT_PADDING.top + PLOT_H}
              x2={PLOT_PADDING.left + plotW}
              y2={PLOT_PADDING.top - 10}
              stroke={rightAxisColor}
              strokeWidth={1.9}
            />
            {rightBounds.ticks.map((t) => (
              <g key={`y2t-${t}`}>
                <line
                  x1={PLOT_PADDING.left + plotW}
                  y1={toY2(t)}
                  x2={PLOT_PADDING.left + plotW + 5}
                  y2={toY2(t)}
                  stroke={rightAxisColor}
                  strokeWidth={1.2}
                />
                <text
                  x={PLOT_PADDING.left + plotW + 10}
                  y={toY2(t) + 4}
                  textAnchor="start"
                  fill={rightAxisColor}
                  fontSize="10.8"
                  fontWeight="600"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  {Number.isInteger(t) ? t : t.toFixed(1)}
                </text>
              </g>
            ))}
            <text
              x={SVG_WIDTH - 16}
              y={PLOT_PADDING.top + PLOT_H / 2}
              textAnchor="middle"
              fill={rightAxisColor}
              fontSize="12"
              fontWeight="700"
              transform={`rotate(90 ${SVG_WIDTH - 16} ${PLOT_PADDING.top + PLOT_H / 2})`}
            >
              {activeYRightLabel}
            </text>
          </g>
        )}

        {/* X Axis Labels */}
        {rows.map((r, i) => {
          const skipEvery = rows.length > 12 ? 2 : 1;
          if (i % skipEvery !== 0 && i !== rows.length - 1) return null;
          return (
            <g key={`xt-${r.id}`}>
              <line
                x1={toX(i)}
                y1={PLOT_PADDING.top + PLOT_H}
                x2={toX(i)}
                y2={PLOT_PADDING.top + PLOT_H + 5}
                stroke={theme.axis}
                strokeWidth={1.2}
              />
              <text
                x={toX(i)}
                y={PLOT_PADDING.top + PLOT_H + 19}
                textAnchor="middle"
                fill={theme.axisText}
                fontSize="10.8"
                fontFamily="'JetBrains Mono', monospace"
              >
                {r.xLabel.length > 8 ? `${r.xLabel.slice(0, 7)}…` : r.xLabel}
              </text>
            </g>
          );
        })}

        {/* Left Y1 Ticks */}
        {leftBounds.ticks.map((t) => (
          <g key={`yt-${t}`}>
            <line
              x1={PLOT_PADDING.left - 5}
              y1={toY1(t)}
              x2={PLOT_PADDING.left}
              y2={toY1(t)}
              stroke={leftAxisColor}
              strokeWidth={1.2}
            />
            <text
              x={PLOT_PADDING.left - 10}
              y={toY1(t) + 4}
              textAnchor="end"
              fill={hasRightAxis ? leftAxisColor : theme.axisText}
              fontSize="10.8"
              fontWeight={hasRightAxis ? '600' : '400'}
              fontFamily="'JetBrains Mono', monospace"
            >
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Axis Titles */}
        <text
          x={PLOT_PADDING.left + plotW / 2}
          y={PLOT_PADDING.top + PLOT_H + 40}
          textAnchor="middle"
          fill={theme.labelText}
          fontSize="12.5"
          fontWeight="600"
        >
          {activeXLabel}
        </text>
        <text
          x={20}
          y={PLOT_PADDING.top + PLOT_H / 2}
          textAnchor="middle"
          fill={hasRightAxis ? leftAxisColor : theme.labelText}
          fontSize="12"
          fontWeight={hasRightAxis ? '700' : '600'}
          transform={`rotate(-90 20 ${PLOT_PADDING.top + PLOT_H / 2})`}
        >
          {activeYLabel}
        </text>
      </g>

      {/* Hover Tooltip */}
      {hoverIdx !== null && rows[hoverIdx] && (
        <g data-no-export="true" pointerEvents="none">
          <line
            x1={toX(hoverIdx)}
            y1={PLOT_PADDING.top}
            x2={toX(hoverIdx)}
            y2={PLOT_PADDING.top + PLOT_H}
            stroke={theme.axisText}
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={0.5}
          />
          <g
            transform={`translate(${Math.min(
              toX(hoverIdx) + 12,
              PLOT_PADDING.left + plotW - 180
            )}, ${PLOT_PADDING.top + 8})`}
          >
            <rect
              x={0}
              y={0}
              width={176}
              height={24 + series.length * 17}
              rx={7}
              fill={theme.labelBg}
              stroke={theme.grid}
              strokeWidth={1.2}
            />
            <text
              x={10}
              y={16}
              fill={theme.labelText}
              fontSize="11"
              fontWeight="700"
              fontFamily="'JetBrains Mono', monospace"
            >
              {rows[hoverIdx].xLabel}
            </text>
            {series.map((ser, sIdx) => {
              const axisTag = hasRightAxis ? (ser.axis === 'right' ? ' [Y2]' : ' [Y1]') : '';
              return (
                <g key={ser.id} transform={`translate(10, ${32 + sIdx * 17})`}>
                  <circle cx={4} cy={-3.5} r={3.5} fill={resolveColor(ser, sIdx)} />
                  <text x={13} y={0} fill={theme.axisText} fontSize="10.2">
                    {`${ser.name.slice(0, 11)}${axisTag}:`}
                  </text>
                  <text
                    x={156}
                    y={0}
                    textAnchor="end"
                    fill={theme.labelText}
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {(rows[hoverIdx].values[ser.id] ?? 0).toFixed(1)}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      )}

      {/* Legend */}
      <g transform={`translate(${PLOT_PADDING.left}, ${SVG_HEIGHT - 16})`}>
        {series.map((ser, idx) => {
          const isBarLegend =
            chartType === 'bar' ||
            chartType === 'area' ||
            (isCombo && (ser.seriesType ?? (ser.axis === 'right' ? 'line' : 'bar')) === 'bar');
          const axisLabel = hasRightAxis
            ? ser.axis === 'right'
              ? ' (Y2)'
              : ' (Y1)'
            : '';
          return (
            <g key={ser.id} transform={`translate(${idx * 195}, 0)`}>
              {isBarLegend ? (
                <rect
                  x={0}
                  y={-9}
                  width={12}
                  height={10}
                  rx={2}
                  fill={resolveColor(ser, idx)}
                />
              ) : (
                <line
                  x1={0}
                  y1={-4}
                  x2={14}
                  y2={-4}
                  stroke={resolveColor(ser, idx)}
                  strokeWidth={2.8}
                />
              )}
              <text x={19} y={-0.5} fill={theme.axisText} fontSize="10.5" fontWeight="500">
                {`${ser.name}${axisLabel}`}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
};
