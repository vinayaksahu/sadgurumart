'use client';

import React, { useState } from 'react';
import { formatInrCompact, formatInrExact } from '@/lib/analytics/timeRange';

export interface ChartDataPoint {
  key: string;
  label: string;
  fullLabel: string;
  value: number;
  count?: number;
}

export interface DonutSegment {
  key: string;
  label: string;
  hindi?: string;
  value: number;
  color: string;
}

/**
 * Clean, responsive interactive SVG Bar / Area chart.
 * Zero external dependencies, crisp Retina rendering, React 19 compatible.
 */
export function TrendChart({
  data,
  mode = 'bar',
  color = '#144732',
  valueFormatter = formatInrExact,
  axisFormatter = formatInrCompact,
  height = 240,
  emptyLabel = 'No activity recorded in this period',
  unitLabel = 'entries',
}: {
  data: ChartDataPoint[];
  mode?: 'bar' | 'area';
  color?: string;
  valueFormatter?: (v: number) => string;
  axisFormatter?: (v: number) => string;
  height?: number;
  emptyLabel?: string;
  unitLabel?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const padLeft = 52;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(...data.map((d) => d.value), 0);
  const niceMax = maxVal <= 0 ? 100 : (() => {
    const exp = Math.pow(10, Math.floor(Math.log10(maxVal)));
    const frac = maxVal / exp;
    const niceFrac = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
    return niceFrac * exp;
  })();

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => niceMax * t);
  const n = Math.max(data.length, 1);
  const stepX = plotW / n;
  const barW = Math.min(34, Math.max(6, stepX * 0.58));

  const points = data.map((d, i) => {
    const x = padLeft + stepX * i + stepX / 2;
    const y = padTop + plotH - (d.value / niceMax) * plotH;
    return { x, y, d, i };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;
  const gradId = `sgmArea_${color.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block overflow-visible"
        role="img"
        aria-label="Income and activity trend chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines & Y ticks */}
        {ticks.map((tick, idx) => {
          const y = padTop + plotH - (tick / niceMax) * plotH;
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={idx === 0 ? '#cbd5e1' : '#ece8de'}
                strokeWidth={idx === 0 ? 1 : 1}
                strokeDasharray={idx === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="#64748b"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {axisFormatter(tick)}
              </text>
            </g>
          );
        })}

        {/* Bars or Area */}
        {mode === 'area' ? (
          <>
            {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {activePoint && (
              <line
                x1={activePoint.x}
                y1={padTop}
                x2={activePoint.x}
                y2={padTop + plotH}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}
            {points.map((p) => (
              <circle
                key={p.d.key}
                cx={p.x}
                cy={p.y}
                r={hoverIdx === p.i ? 5 : data.length <= 12 ? 3.5 : 2}
                fill={hoverIdx === p.i ? '#ffffff' : color}
                stroke={color}
                strokeWidth={hoverIdx === p.i ? 2.5 : 1}
              />
            ))}
          </>
        ) : (
          points.map((p) => {
            const barH = Math.max(p.d.value > 0 ? 3 : 0, padTop + plotH - p.y);
            const isActive = hoverIdx === p.i;
            return (
              <rect
                key={p.d.key}
                x={p.x - barW / 2}
                y={p.d.value > 0 ? padTop + plotH - barH : padTop + plotH}
                width={barW}
                height={barH}
                rx={Math.min(4, barW / 2)}
                fill={color}
                fillOpacity={hoverIdx === null ? 0.88 : isActive ? 1 : 0.35}
                className="transition-all duration-150"
              />
            );
          })
        )}

        {/* X axis labels */}
        {points.map((p) => (
          <text
            key={`lbl_${p.d.key}`}
            x={p.x}
            y={height - 10}
            textAnchor="middle"
            fontSize="10"
            fill={hoverIdx === p.i ? '#0f3a29' : '#64748b'}
            fontWeight={hoverIdx === p.i ? 700 : 500}
          >
            {p.d.label}
          </text>
        ))}

        {/* Invisible hover hit zones */}
        {points.map((p) => (
          <rect
            key={`hit_${p.d.key}`}
            x={padLeft + stepX * p.i}
            y={padTop}
            width={stepX}
            height={plotH + padBottom}
            fill="transparent"
            className="cursor-pointer"
            onMouseEnter={() => setHoverIdx(p.i)}
            onTouchStart={() => setHoverIdx(p.i)}
          />
        ))}
      </svg>

      {maxVal <= 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-5">
          <span className="px-3 py-1 rounded-lg bg-[#f6f4ee] border border-[#e4dfd3] text-[11px] font-medium text-slate-500">
            {emptyLabel}
          </span>
        </div>
      )}

      {activePoint && (
        <div
          className="pointer-events-none absolute top-1 z-20 px-3 py-2 rounded-xl bg-[#0f3a29] text-white shadow-lg border border-white/15 text-[11px] whitespace-nowrap"
          style={{
            left: `${Math.min(82, Math.max(18, (activePoint.x / width) * 100))}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <div className="text-slate-300 font-medium">{activePoint.d.fullLabel}</div>
          <div className="font-bold text-sm text-[#fef08a] tabular-nums mt-0.5">
            {valueFormatter(activePoint.d.value)}
          </div>
          {activePoint.d.count !== undefined && (
            <div className="text-[10px] text-slate-300 tabular-nums">
              {activePoint.d.count} {unitLabel}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Clean SVG Donut chart for category-wise share breakdown.
 */
export function CategoryDonutChart({
  segments,
  totalValue,
  centerLabel = 'Total',
}: {
  segments: DonutSegment[];
  totalValue: number;
  centerLabel?: string;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const size = 180;
  const strokeW = 24;
  const radius = (size - strokeW) / 2;
  const circumference = 2 * Math.PI * radius;

  const nonZero = segments.filter((s) => s.value > 0);
  const sum = nonZero.reduce((acc, s) => acc + s.value, 0);

  let cumulative = 0;
  const arcs = nonZero.map((s) => {
    const frac = sum > 0 ? s.value / sum : 0;
    const dashLen = frac * circumference;
    const offset = -cumulative * circumference;
    cumulative += frac;
    return { ...s, frac, dashLen, offset };
  });

  const activeSeg = activeKey ? arcs.find((a) => a.key === activeKey) : null;

  return (
    <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5">
      <div className="relative w-40 h-40 shrink-0">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#ece8de"
            strokeWidth={strokeW}
          />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={activeKey === arc.key ? strokeW + 3 : strokeW}
              strokeDasharray={`${Math.max(0, arc.dashLen - 1.5)} ${circumference}`}
              strokeDashoffset={arc.offset}
              className="transition-all duration-200 cursor-pointer"
              opacity={activeKey === null || activeKey === arc.key ? 1 : 0.35}
              onMouseEnter={() => setActiveKey(arc.key)}
              onMouseLeave={() => setActiveKey(null)}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 truncate max-w-full">
            {activeSeg ? activeSeg.label : centerLabel}
          </span>
          <span className="text-base font-bold text-[#0f3a29] tabular-nums leading-tight mt-0.5">
            {formatInrCompact(activeSeg ? activeSeg.value : totalValue)}
          </span>
          {activeSeg && (
            <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
              {(activeSeg.frac * 100).toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg) => {
          const pct = sum > 0 ? (seg.value / sum) * 100 : 0;
          const isHighlighted = activeKey === seg.key;
          return (
            <div
              key={seg.key}
              onMouseEnter={() => seg.value > 0 && setActiveKey(seg.key)}
              onMouseLeave={() => setActiveKey(null)}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                isHighlighted ? 'bg-[#f6f4ee]' : 'hover:bg-[#faf9f5]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.value > 0 ? seg.color : '#cbd5e1' }}
                />
                <span className="font-semibold text-slate-700 truncate">{seg.label}</span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                <span className="text-[10px] text-slate-400 font-medium w-10 text-right">
                  {pct.toFixed(0)}%
                </span>
                <span className="font-bold text-slate-900 min-w-[60px] text-right">
                  {formatInrExact(seg.value)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
