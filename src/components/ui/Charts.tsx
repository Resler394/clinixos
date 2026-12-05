import React, { useState } from 'react';
import { formatCurrencyDA } from '../../utils/clinicalLogic';

interface BarSeriesPoint {
  label: string;
  value: number;
  date: string;
}

export const RevenueBarChart: React.FC<{
  data: BarSeriesPoint[];
  height?: number;
  barColor?: string;
  isCurrency?: boolean;
}> = ({ data, height = 180, barColor = '#0D9488', isCurrency = true }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="relative w-full select-none">
      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="pointer-events-none absolute right-2 top-0 z-10 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
          <span className="text-slate-500 dark:text-slate-400">{data[hoveredIdx].label} : </span>
          <span className="font-mono-tabular font-semibold">
            {isCurrency ? formatCurrencyDA(data[hoveredIdx].value) : data[hoveredIdx].value}
          </span>
        </div>
      )}

      <div className="flex items-end gap-1 pt-5" style={{ height }}>
        {/* Y-Axis reference */}
        <div className="flex h-full flex-col justify-between pb-5 pr-2 text-[10px] font-mono-tabular text-slate-400">
          <span>{isCurrency ? Math.round(maxVal).toLocaleString('fr-FR') : maxVal}</span>
          <span>{isCurrency ? Math.round(maxVal / 2).toLocaleString('fr-FR') : Math.round(maxVal / 2)}</span>
          <span>0</span>
        </div>

        {/* Bars */}
        <div className="relative flex flex-1 h-full items-end gap-1 border-b border-l border-slate-100 pb-5 pl-2 dark:border-slate-800">
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-5 flex flex-col justify-between">
            <div className="border-t border-dashed border-slate-100 dark:border-slate-800/80" />
            <div className="border-t border-dashed border-slate-100 dark:border-slate-800/80" />
            <div />
          </div>

          {data.map((point, idx) => {
            const pct = Math.max(point.value > 0 ? 6 : 0, (point.value / maxVal) * 100);
            const showLabel =
              data.length <= 12 || idx === 0 || idx === data.length - 1 || idx % Math.ceil(data.length / 6) === 0;
            return (
              <div
                key={point.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="group relative flex h-full flex-1 flex-col items-center justify-end"
              >
                <div
                  className="w-full max-w-[14px] rounded-t transition-opacity group-hover:opacity-80"
                  style={{
                    height: `${pct}%`,
                    backgroundColor: point.value > 0 ? barColor : 'transparent',
                    minHeight: point.value > 0 ? '4px' : '0px',
                  }}
                />
                {showLabel && (
                  <span className="absolute -bottom-5 whitespace-nowrap text-[10px] font-mono-tabular text-slate-400">
                    {point.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const AreaLineChart: React.FC<{
  data: BarSeriesPoint[];
  height?: number;
  strokeColor?: string;
}> = ({ data, height = 180, strokeColor = '#2563EB' }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(1000, ...data.map((d) => d.value));
  const width = 460;
  const chartHeight = height - 24;

  const points = data.map((d, idx) => {
    const x = data.length <= 1 ? width / 2 : (idx / (data.length - 1)) * (width - 20) + 10;
    const y = chartHeight - 10 - (d.value / maxVal) * (chartHeight - 24);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${chartHeight - 10} L ${points[0].x.toFixed(1)} ${chartHeight - 10} Z`
      : '';

  return (
    <div className="relative w-full select-none">
      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="pointer-events-none absolute right-2 top-0 z-10 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
          <span className="text-slate-500 dark:text-slate-400">{points[hoveredIdx].label} : </span>
          <span className="font-mono-tabular font-semibold">
            {formatCurrencyDA(points[hoveredIdx].value)}
          </span>
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible" style={{ height }}>
        <defs>
          <linearGradient id="clinixosAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <line
          x1="10"
          y1={chartHeight - 10}
          x2={width - 10}
          y2={chartHeight - 10}
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
        />
        <line
          x1="10"
          y1={(chartHeight - 10) / 2}
          x2={width - 10}
          y2={(chartHeight - 10) / 2}
          stroke="currentColor"
          strokeDasharray="4 4"
          className="text-slate-100 dark:text-slate-800"
        />
        {areaPath && <path d={areaPath} fill="url(#clinixosAreaGrad)" />}
        {linePath && (
          <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />
        )}
        {points.map((p, idx) => (
          <g key={p.date}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 4.5 : 2.5}
              fill={strokeColor}
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
            {(data.length <= 12 || idx === 0 || idx === data.length - 1 || idx % Math.ceil(data.length / 6) === 0) && (
              <text
                x={p.x}
                y={height - 2}
                textAnchor="middle"
                className="fill-slate-400 text-[9px] font-mono-tabular"
              >
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};

export const GenderDonutChart: React.FC<{ menCount: number; womenCount: number }> = ({
  menCount,
  womenCount,
}) => {
  const total = menCount + womenCount;
  const menPct = total > 0 ? Math.round((menCount / total) * 100) : 0;
  const womenPct = total > 0 ? 100 - menPct : 0;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const menLen = total > 0 ? (menCount / total) * circumference : circumference / 2;
  const womenLen = total > 0 ? (womenCount / total) * circumference : circumference / 2;

  return (
    <div className="flex flex-wrap items-center justify-center gap-8 py-2">
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#0D9488"
            strokeWidth="22"
            strokeDasharray={`${womenLen} ${circumference}`}
            strokeDashoffset={0}
          />
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#2563EB"
            strokeWidth="22"
            strokeDasharray={`${menLen} ${circumference}`}
            strokeDashoffset={-womenLen}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
            {total}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">total</span>
        </div>
      </div>

      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-sm bg-[#2563EB]" />
          <span className="text-slate-600 dark:text-slate-300">Hommes</span>
          <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {menCount} ({menPct} %)
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-sm bg-[#0D9488]" />
          <span className="text-slate-600 dark:text-slate-300">Femmes</span>
          <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
            {womenCount} ({womenPct} %)
          </span>
        </div>
      </div>
    </div>
  );
};
