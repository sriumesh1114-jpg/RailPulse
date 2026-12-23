import React from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ShieldAlert, TrendingUp } from 'lucide-react'
import { formatHour } from '../data/constants'

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null
  const row = payload[0].payload
  const deltaPrev = row.delta_vs_prev
  const recoveryText =
    deltaPrev < -0.2
      ? `${Math.abs(deltaPrev).toFixed(1)} min recovered vs prev`
      : deltaPrev > 0.2
        ? `+${deltaPrev.toFixed(1)} min added vs prev`
        : 'Steady vs previous stop'

  return (
    <div className="rounded-xl border border-black bg-white p-3 shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
      <p className="text-xs font-bold text-black dark:text-white">{row.station}</p>
      <p className="mt-0.5 text-[11px] text-neutral-600 dark:text-slate-400">
        Est. passage ~{formatHour(row.estimated_hour)}
      </p>
      <div className="mt-2 space-y-1 border-t border-black/15 pt-2 text-xs dark:border-slate-700/80">
        <div className="flex items-center justify-between gap-4">
          <span className="text-neutral-700 dark:text-slate-400">Predicted delay</span>
          <span className="font-mono font-bold text-black tabular-nums dark:text-blue-300">
            {row.predicted_delay.toFixed(1)} min
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-neutral-700 dark:text-slate-400">Segment change</span>
          <span
            className={[
              'font-mono font-medium tabular-nums',
              deltaPrev < -0.2
                ? 'text-black dark:text-blue-300'
                : deltaPrev > 0.2
                  ? 'text-black dark:text-amber-300'
                  : 'text-neutral-700 dark:text-slate-300',
            ].join(' ')}
          >
            {recoveryText}
          </span>
        </div>
      </div>
    </div>
  )
}

export default function DelayChart({ prediction }) {
  const isDark = true
  const isSpecial = Boolean(prediction?.is_special_case)
  const data = prediction?.projections || []
  const currentDelay = Number(prediction?.current_delay ?? 0)

  const maxDelay = data.reduce(
    (max, item) => Math.max(max, Number(item.predicted_delay) || 0),
    currentDelay
  )
  const yDomainMax = Math.max(15, Math.ceil((maxDelay * 1.18) / 5) * 5)

  return (
    <div className="glass-panel flex h-full flex-col rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-black dark:text-blue-400" />
            <h3 className="text-base font-bold text-black dark:text-white">
              Projected Delay by Station
            </h3>
          </div>
          <p className="mt-1 text-xs text-neutral-700 dark:text-slate-400">
            Cumulative cascading forecast across all remaining stops on the route.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-black dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-neutral-400 dark:bg-blue-500" />
            Low / Recovering
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-neutral-700 dark:bg-indigo-500" />
            Moderate (&gt;15m)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-black dark:bg-amber-500" />
            Elevated (&gt;30m)
          </span>
        </div>
      </div>

      {isSpecial ? (
        <div className="mt-5 flex min-h-[260px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-black bg-neutral-50 px-6 text-center dark:border-amber-400/35 dark:bg-amber-500/5">
          <ShieldAlert className="h-10 w-10 text-black dark:text-amber-300/80" />
          <p className="mt-3 text-sm font-semibold text-black dark:text-amber-200">
            Forecast chart paused during Special Case disruption
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-neutral-700 dark:text-slate-400">
            Remaining stations ({data.map((d) => d.station).join(' → ')}) are under manual
            dispatch control until the disruption toggle is cleared.
          </p>
        </div>
      ) : (
        <div className="mt-5 h-[280px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              key={`${prediction?.route_id}-${prediction?.origin_station}`}
              data={data}
              margin={{ top: 14, right: 12, left: -12, bottom: 8 }}
              barCategoryGap="24%"
            >
              <defs>
                <linearGradient id="barLow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isDark ? '#60a5fa' : '#737373'} stopOpacity={1} />
                  <stop offset="100%" stopColor={isDark ? '#1d4ed8' : '#525252'} stopOpacity={0.9} />
                </linearGradient>
                <linearGradient id="barMid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isDark ? '#818cf8' : '#404040'} stopOpacity={1} />
                  <stop offset="100%" stopColor={isDark ? '#4338ca' : '#262626'} stopOpacity={0.92} />
                </linearGradient>
                <linearGradient id="barHigh" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isDark ? '#fbbf24' : '#000000'} stopOpacity={1} />
                  <stop offset="100%" stopColor={isDark ? '#b45309' : '#000000'} stopOpacity={0.95} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(0, 0, 0, 0.15)'}
              />
              <XAxis
                dataKey="station"
                axisLine={{ stroke: isDark ? 'transparent' : '#000000' }}
                tickLine={false}
                tick={{ fill: isDark ? '#cbd5e1' : '#000000', fontSize: 11, fontWeight: isDark ? 400 : 500 }}
                interval={0}
                angle={data.length > 5 ? -20 : 0}
                textAnchor={data.length > 5 ? 'end' : 'middle'}
                height={data.length > 5 ? 48 : 30}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                domain={[0, yDomainMax]}
                tick={{ fill: isDark ? '#94a3b8' : '#000000', fontSize: 11 }}
                unit="m"
              />
              <Tooltip
                cursor={{
                  fill: isDark ? 'rgba(96, 165, 250, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                }}
                content={<CustomTooltip />}
              />
              <ReferenceLine
                y={currentDelay}
                stroke={isDark ? 'rgba(147, 197, 253, 0.55)' : '#000000'}
                strokeDasharray="4 4"
                label={{
                  value: `Now ${Math.round(currentDelay)}m`,
                  position: 'insideTopRight',
                  fill: isDark ? '#93c5fd' : '#000000',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
              <Bar dataKey="predicted_delay" radius={[8, 8, 2, 2]} maxBarSize={54}>
                {data.map((entry) => {
                  const val = entry.predicted_delay ?? 0
                  const fill =
                    val > 30 ? 'url(#barHigh)' : val > 15 ? 'url(#barMid)' : 'url(#barLow)'
                  return <Cell key={entry.station} fill={fill} />
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
