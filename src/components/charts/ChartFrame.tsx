import React, { useState } from 'react';
import type { ChartTheme, GraphOptions } from '../../types/econ';

export const SVG_WIDTH = 800;
export const SVG_HEIGHT = 530;

export const PLOT_PADDING = {
  top: 44,
  right: 46,
  bottom: 72,
  left: 74,
};

export const PLOT_W = SVG_WIDTH - PLOT_PADDING.left - PLOT_PADDING.right;
export const PLOT_H = SVG_HEIGHT - PLOT_PADDING.top - PLOT_PADDING.bottom;

export interface ScaleConfig {
  xMax: number;
  yMax: number;
  xTicks: number[];
  yTicks: number[];
  xLabel: string;
  yLabel: string;
  yFormat?: (v: number) => string;
  xFormat?: (v: number) => string;
  title?: string;
}

export function createScales(xMax: number, yMax: number) {
  const toX = (x: number) => PLOT_PADDING.left + (x / xMax) * PLOT_W;
  const toY = (y: number) => PLOT_PADDING.top + PLOT_H - (y / yMax) * PLOT_H;
  const fromX = (px: number) => ((px - PLOT_PADDING.left) / PLOT_W) * xMax;
  const fromY = (py: number) => ((PLOT_PADDING.top + PLOT_H - py) / PLOT_H) * yMax;
  return { toX, toY, fromX, fromY };
}

export function clipLineToBox(
  fn: (x: number) => number,
  xMax: number,
  yMax: number
): [{ x: number; y: number }, { x: number; y: number }] | null {
  const y0 = fn(0);
  const y1 = fn(xMax);
  const dx = xMax;
  const dy = y1 - y0;

  let tMin = 0;
  let tMax = 1;

  const clip = (p: number, q: number) => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > tMax) return false;
      if (r > tMin) tMin = r;
    } else {
      if (r < tMin) return false;
      if (r < tMax) tMax = r;
    }
    return true;
  };

  if (clip(-dx, 0) && clip(dx, xMax) && clip(-dy, y0) && clip(dy, yMax - y0)) {
    return [
      { x: tMin * dx, y: y0 + tMin * dy },
      { x: tMax * dx, y: y0 + tMax * dy },
    ];
  }
  return null;
}

export function pointsToSvgPath(
  pts: Array<{ x: number; y: number }>,
  toX: (x: number) => number,
  toY: (y: number) => number,
  close = true
): string {
  if (pts.length === 0) return '';
  const cmds = pts.map(
    (p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(2)} ${toY(p.y).toFixed(2)}`
  );
  if (close) cmds.push('Z');
  return cmds.join(' ');
}

export interface LegendItem {
  label: string;
  color: string;
  dashed?: boolean;
  swatch?: boolean;
}

interface ChartFrameProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  scale: ScaleConfig;
  theme: ChartTheme;
  options: GraphOptions;
  legend?: LegendItem[];
  clipId: string;
  children: React.ReactNode;
  overlays?: React.ReactNode;
}

export const ChartFrame: React.FC<ChartFrameProps> = ({
  svgRef,
  scale,
  theme,
  options,
  legend = [],
  clipId,
  children,
  overlays,
}) => {
  const { toX, toY, fromX, fromY } = createScales(scale.xMax, scale.yMax);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const py = ((e.clientY - rect.top) / rect.height) * SVG_HEIGHT;
    const x = fromX(px);
    const y = fromY(py);
    if (x >= 0 && x <= scale.xMax && y >= 0 && y <= scale.yMax) {
      setHoverPos({ x, y });
    } else {
      setHoverPos(null);
    }
  };

  const fmtX = scale.xFormat ?? ((v: number) => `${Math.round(v)}`);
  const fmtY = scale.yFormat ?? ((v: number) => `${Math.round(v)}`);

  const activeTitle = options.customTitle.trim() || scale.title;
  const activeXLabel = options.customXLabel.trim() || scale.xLabel;
  const activeYLabel = options.customYLabel.trim() || scale.yLabel;

  const customX = Math.min(scale.xMax, Math.max(0, options.customPointX));
  const customY = Math.min(scale.yMax, Math.max(0, options.customPointY));
  const customTag = options.customPointLabel.trim() || 'A';

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      className="w-full h-auto block select-none"
      role="img"
      aria-label={activeTitle ?? 'Economics interactive diagram'}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverPos(null)}
      style={{
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <defs>
        <clipPath id={clipId}>
          <rect
            x={PLOT_PADDING.left}
            y={PLOT_PADDING.top}
            width={PLOT_W}
            height={PLOT_H}
          />
        </clipPath>
        <marker
          id={`${clipId}-arrow-axis`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={theme.axis} />
        </marker>
        <marker
          id={`${clipId}-arrow-shift`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill={theme.axisText} />
        </marker>
        <marker
          id={`${clipId}-arrow-crowd`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill={theme.crowdStroke} />
        </marker>
      </defs>

      {/* Background rect (tagged so transparent PNG export can hide it cleanly) */}
      <rect
        data-chart-bg="true"
        x={0}
        y={0}
        width={SVG_WIDTH}
        height={SVG_HEIGHT}
        fill={theme.bg}
        rx={12}
      />

      {/* Chart Title */}
      {activeTitle && (
        <text
          x={PLOT_PADDING.left}
          y={24}
          fill={theme.labelText}
          fontSize="13.5"
          fontWeight="600"
          letterSpacing="-0.01em"
        >
          {activeTitle}
        </text>
      )}

      {/* Optional Gridlines */}
      {options.showGrid && (
        <g>
          {scale.xTicks.map((t) => {
            const px = toX(t);
            return (
              <line
                key={`gx-${t}`}
                x1={px}
                y1={PLOT_PADDING.top}
                x2={px}
                y2={PLOT_PADDING.top + PLOT_H}
                stroke={theme.grid}
                strokeWidth={1}
              />
            );
          })}
          {scale.yTicks.map((t) => {
            const py = toY(t);
            return (
              <line
                key={`gy-${t}`}
                x1={PLOT_PADDING.left}
                y1={py}
                x2={PLOT_PADDING.left + PLOT_W}
                y2={py}
                stroke={theme.grid}
                strokeWidth={1}
              />
            );
          })}
        </g>
      )}

      {/* Clipped Plot Area */}
      <g clipPath={`url(#${clipId})`}>
        {children}

        {/* Optional User-Defined Custom Point & Reference Lines */}
        {options.customPointEnabled && (
          <g>
            {options.customPointRefLines && (
              <>
                <line
                  x1={toX(customX)}
                  y1={toY(customY)}
                  x2={toX(customX)}
                  y2={toY(0)}
                  stroke={theme.mr}
                  strokeWidth={1.3}
                  strokeDasharray="4 3"
                />
                <line
                  x1={toX(0)}
                  y1={toY(customY)}
                  x2={toX(customX)}
                  y2={toY(customY)}
                  stroke={theme.mr}
                  strokeWidth={1.3}
                  strokeDasharray="4 3"
                />
              </>
            )}
            <circle
              cx={toX(customX)}
              cy={toY(customY)}
              r={5.8}
              fill={theme.mr}
              stroke={theme.bg}
              strokeWidth={2}
            />
            <text
              x={toX(customX) + 9}
              y={toY(customY) - 8}
              fill={theme.mr}
              stroke={theme.bg}
              strokeWidth={3.5}
              paintOrder="stroke"
              fontSize="12"
              fontWeight="700"
            >
              {`${customTag} (${customX.toFixed(1)}, ${customY.toFixed(1)})`}
            </text>
          </g>
        )}
      </g>

      {/* Axes */}
      <g>
        <line
          x1={PLOT_PADDING.left}
          y1={PLOT_PADDING.top + PLOT_H}
          x2={PLOT_PADDING.left}
          y2={PLOT_PADDING.top - 10}
          stroke={theme.axis}
          strokeWidth={1.8}
          markerEnd={`url(#${clipId}-arrow-axis)`}
        />
        <line
          x1={PLOT_PADDING.left}
          y1={PLOT_PADDING.top + PLOT_H}
          x2={PLOT_PADDING.left + PLOT_W + 12}
          y2={PLOT_PADDING.top + PLOT_H}
          stroke={theme.axis}
          strokeWidth={1.8}
          markerEnd={`url(#${clipId}-arrow-axis)`}
        />

        {scale.xTicks.map((t) => {
          const px = toX(t);
          return (
            <g key={`xt-${t}`}>
              <line
                x1={px}
                y1={PLOT_PADDING.top + PLOT_H}
                x2={px}
                y2={PLOT_PADDING.top + PLOT_H + 5}
                stroke={theme.axis}
                strokeWidth={1.2}
              />
              <text
                x={px}
                y={PLOT_PADDING.top + PLOT_H + 19}
                textAnchor="middle"
                fill={theme.axisText}
                fontSize="11"
                fontFamily="'JetBrains Mono', monospace"
              >
                {fmtX(t)}
              </text>
            </g>
          );
        })}

        {scale.yTicks.map((t) => {
          const py = toY(t);
          return (
            <g key={`yt-${t}`}>
              <line
                x1={PLOT_PADDING.left - 5}
                y1={py}
                x2={PLOT_PADDING.left}
                y2={py}
                stroke={theme.axis}
                strokeWidth={1.2}
              />
              <text
                x={PLOT_PADDING.left - 10}
                y={py + 4}
                textAnchor="end"
                fill={theme.axisText}
                fontSize="11"
                fontFamily="'JetBrains Mono', monospace"
              >
                {fmtY(t)}
              </text>
            </g>
          );
        })}

        <text
          x={PLOT_PADDING.left + PLOT_W / 2}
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
          fill={theme.labelText}
          fontSize="12.5"
          fontWeight="600"
          transform={`rotate(-90 20 ${PLOT_PADDING.top + PLOT_H / 2})`}
        >
          {activeYLabel}
        </text>
      </g>

      {/* Unclipped Overlays */}
      <g>{overlays}</g>

      {/* Interactive Hover Crosshair */}
      {hoverPos && (
        <g data-no-export="true" pointerEvents="none">
          <line
            x1={toX(hoverPos.x)}
            y1={PLOT_PADDING.top}
            x2={toX(hoverPos.x)}
            y2={PLOT_PADDING.top + PLOT_H}
            stroke={theme.axisText}
            strokeWidth={0.9}
            strokeDasharray="3 3"
            opacity={0.55}
          />
          <line
            x1={PLOT_PADDING.left}
            y1={toY(hoverPos.y)}
            x2={PLOT_PADDING.left + PLOT_W}
            y2={toY(hoverPos.y)}
            stroke={theme.axisText}
            strokeWidth={0.9}
            strokeDasharray="3 3"
            opacity={0.55}
          />
          <g
            transform={`translate(${Math.min(
              toX(hoverPos.x) + 10,
              SVG_WIDTH - 132
            )}, ${Math.max(toY(hoverPos.y) - 28, PLOT_PADDING.top + 4)})`}
          >
            <rect
              x={0}
              y={0}
              width={116}
              height={22}
              rx={5}
              fill={theme.labelBg}
              stroke={theme.grid}
              strokeWidth={1}
            />
            <text
              x={58}
              y={14.5}
              textAnchor="middle"
              fill={theme.labelText}
              fontSize="10.5"
              fontFamily="'JetBrains Mono', monospace"
              fontWeight="500"
            >
              ({hoverPos.x.toFixed(1)}, {hoverPos.y.toFixed(1)})
            </text>
          </g>
        </g>
      )}

      {/* Bottom Legend */}
      {legend.length > 0 && (
        <g transform={`translate(${PLOT_PADDING.left}, ${SVG_HEIGHT - 16})`}>
          {legend.map((item, idx) => {
            const xOffset = idx * 145;
            return (
              <g key={item.label} transform={`translate(${xOffset}, 0)`}>
                {item.swatch ? (
                  <rect
                    x={0}
                    y={-9}
                    width={12}
                    height={10}
                    rx={2}
                    fill={item.color}
                    stroke={theme.axisText}
                    strokeOpacity={0.3}
                    strokeWidth={0.8}
                  />
                ) : (
                  <line
                    x1={0}
                    y1={-4}
                    x2={14}
                    y2={-4}
                    stroke={item.color}
                    strokeWidth={2.5}
                    strokeDasharray={item.dashed ? '4 2.5' : undefined}
                  />
                )}
                <text
                  x={19}
                  y={-0.5}
                  fill={theme.axisText}
                  fontSize="10.5"
                  fontWeight="500"
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
};
